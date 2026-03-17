import { get } from 'svelte/store';
import { mount } from 'svelte';
import type { PromptAsset } from '@mr-cue/shared';

import { detectAdapterInputState, resolveAdapter } from '../core/adapters/registry';
import { injectPrompt } from '../core/inject/injector';
import type { InjectionResult, InjectionTrigger, InjectionUiState } from '../core/inject/types';
import { shouldOpen } from '../core/launch/trigger-detector';
import { OFFICIAL_PROMPT_CATALOG } from '../features/prompt-assets/official-catalog';
import { personalPromptAssets, promptLaunchVersionPrefs, ownershipNoticeState } from '../features/prompt-assets/storage';
import { resolveLaunchRecord, resolvePreferredVersion, resolvePromptIdentity } from '../features/prompt-assets/versioning';
import Launcher from '../ui/launcher/Launcher.svelte';
import { launcherStore } from '../ui/launcher/store';
import { createRequestId, exportEventsAsJson, logEvent } from '../testing/observability/logger';
import { startMswWorker } from '../testing/observability/msw-worker';
import { initSentry, captureError } from '../testing/observability/sentry';

interface PromptSeed {
  id: string;
  identity: string;
  title: string;
  sourceLabel?: string;
}

interface ActiveTextContext {
  text: string;
  cursor: number;
  focused: boolean;
}

export interface FlowOutcome {
  closeLauncher: boolean;
  keepFocus: boolean;
  kind: 'success' | 'error';
  canManualRetry: boolean;
  contextState: InjectionUiState;
}

const DEFAULT_TRIGGER = '/cue';
const BASE_MATCHES = ['*://chatgpt.com/*', '*://chat.openai.com/*', '*://gemini.google.com/*', '*://claude.ai/*'];
const E2E_MATCHES = ['http://127.0.0.1:4173/*', 'http://localhost:4173/*'];
const CONTENT_MATCHES = import.meta.env.WXT_PUBLIC_E2E ? [...BASE_MATCHES, ...E2E_MATCHES] : BASE_MATCHES;
function createLauncherPromptList(
  officialAssets: readonly PromptAsset[],
  personalAssets: readonly PromptAsset[],
): PromptSeed[] {
  return officialAssets.map((official) => {
    const identity = resolvePromptIdentity(official);
    const myCopyExists = personalAssets.some((asset) => resolvePromptIdentity(asset) === identity);

    return {
      id: official.id,
      identity,
      title: official.title,
      sourceLabel: myCopyExists ? 'Official / My Copy' : 'Official',
    };
  });
}

function isShortcutPressed(event: KeyboardEvent): boolean {
  const ctrlOrMeta = event.ctrlKey || event.metaKey;
  return ctrlOrMeta && event.shiftKey && event.key.toLowerCase() === 'k';
}

function resolveContentEditableCursor(element: HTMLElement): number {
  const selection = element.ownerDocument.defaultView?.getSelection();
  if (!selection || selection.rangeCount === 0) {
    return element.textContent?.length ?? 0;
  }

  const range = selection.getRangeAt(0);
  if (!element.contains(range.startContainer)) {
    return element.textContent?.length ?? 0;
  }

  const beforeRange = range.cloneRange();
  beforeRange.selectNodeContents(element);
  beforeRange.setEnd(range.startContainer, range.startOffset);
  return beforeRange.toString().length;
}

function resolveActiveTextContext(doc: Document): ActiveTextContext {
  const activeElement = doc.activeElement;
  if (activeElement instanceof HTMLTextAreaElement || activeElement instanceof HTMLInputElement) {
    const cursor = activeElement.selectionStart ?? activeElement.value.length;
    return {
      text: activeElement.value,
      cursor,
      focused: true
    };
  }

  if (activeElement instanceof HTMLElement && activeElement.isContentEditable) {
    return {
      text: activeElement.textContent ?? '',
      cursor: resolveContentEditableCursor(activeElement),
      focused: true
    };
  }

  return {
    text: '',
    cursor: 0,
    focused: false
  };
}

function resolveContextState(): InjectionUiState {
  const current = get(launcherStore);
  return {
    selectedPromptId: current.selectedPromptId,
    searchQuery: current.searchQuery,
    listScrollOffset: current.listScrollOffset
  };
}

export function resolveFlowOutcome(result: InjectionResult): FlowOutcome {
  if (result.ok) {
    return {
      closeLauncher: true,
      keepFocus: true,
      kind: 'success',
      canManualRetry: false,
      contextState: result.contextState
    };
  }

  return {
    closeLauncher: false,
    keepFocus: true,
    kind: 'error',
    canManualRetry: result.canManualRetry,
    contextState: result.contextState
  };
}

export default defineContentScript({
  matches: CONTENT_MATCHES,
  main() {
    initSentry('content');
    void startMswWorker();

    const adapter = resolveAdapter(window.location.href);
    if (!adapter) {
      logEvent({
        entrypoint: 'content',
        action: 'resolve-adapter',
        step: 'failed',
        level: 'warn',
        requestId: createRequestId('adapter'),
        payloadSummary: window.location.href
      });
      return;
    }

    logEvent({
      entrypoint: 'content',
      action: 'resolve-adapter',
      step: 'succeeded',
      level: 'info',
      requestId: createRequestId('adapter'),
      payloadSummary: window.location.hostname
    });

    let lastFocusedEditable: HTMLElement | null = null;
    let toastTimer: number | null = null;

    const host = document.createElement('div');
    host.id = 'mr-cue-launcher-host';
    document.body.appendChild(host);

    mount(Launcher, {
      target: host,
      props: {
        prompts,
        onInject: async (prompt: PromptSeed, trigger?: InjectionTrigger) => {
          if (lastFocusedEditable) {
            lastFocusedEditable.focus();
          }

          const [latestPersonalAssets, latestPrefs, notices] = await Promise.all([
            personalPromptAssets.getValue(),
            promptLaunchVersionPrefs.getValue(),
            ownershipNoticeState.getValue(),
          ]);

          const preferredVersion = resolvePreferredVersion(prompt.identity, latestPrefs);
          const officialRecord = OFFICIAL_PROMPT_CATALOG.find((asset) => resolvePromptIdentity(asset) === prompt.identity) ?? null;
          const myCopyRecord = latestPersonalAssets.find((asset) => resolvePromptIdentity(asset) === prompt.identity) ?? null;

          const resolved = resolveLaunchRecord({
            identity: prompt.identity,
            preferredVersion,
            officialRecord,
            myCopyRecord,
          });

          if (!resolved.record) {
            launcherStore.setInlineError('未找到可注入的 Prompt 版本，请先在 options 中检查该 Prompt。', true);
            return;
          }

          if (resolved.correction) {
            await promptLaunchVersionPrefs.setValue({
              ...latestPrefs,
              [prompt.identity]: resolved.resolvedVersion,
            });

            const existingNotices = notices[prompt.identity] ?? {};
            if (!existingNotices[resolved.correction.noticeType]) {
              await ownershipNoticeState.setValue({
                ...notices,
                [prompt.identity]: {
                  ...existingNotices,
                  [resolved.correction.noticeType]: new Date().toISOString(),
                },
              });
              launcherStore.addNotice({
                key: `${prompt.identity}:${resolved.correction.noticeType}`,
                message: '默认版本已修正为 Official（该 Prompt 的 My Copy 不存在）。',
              });
            }
          }

          const result = injectPrompt({
            prompt: resolved.record.body,
            contextState: resolveContextState(),
            doc: document,
            trigger: trigger ?? 'initial'
          });

          const outcome = resolveFlowOutcome(result);
          launcherStore.applyPersistentState(outcome.contextState);

          if (result.ok) {
            launcherStore.applyInjectionSuccess(result);
          } else {
            launcherStore.applyInjectionFailure(result);
          }

          if (outcome.keepFocus && lastFocusedEditable) {
            lastFocusedEditable.focus();
          }

          if (toastTimer !== null) {
            window.clearTimeout(toastTimer);
          }
          toastTimer = window.setTimeout(() => {
            launcherStore.hideToast();
          }, 2200);
        },
        onRequestClose: () => {
          launcherStore.close();
          if (lastFocusedEditable) {
            lastFocusedEditable.focus();
          }
        }
      }
    });

    const onFocusIn = (event: FocusEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && adapter.isEditable(target) && adapter.isVisible(target)) {
        lastFocusedEditable = target;
      }
    };

    const openLauncherBy = (source: 'shortcut' | 'trigger') => {
      const requestId = createRequestId(`open-${source}`);
      logEvent({
        entrypoint: 'content',
        action: 'open-launcher',
        step: 'started',
        level: 'info',
        requestId,
        payloadSummary: source
      });

      const inputState = detectAdapterInputState(window.location.href, document);
      if (inputState.status === 'unsupported') {
        launcherStore.showToast('error', inputState.reason);
        logEvent({
          entrypoint: 'content',
          action: 'open-launcher',
          step: 'failed',
          level: 'warn',
          requestId,
          payloadSummary: inputState.reason
        });
        return;
      }

      launcherStore.open();
      if (source === 'shortcut') {
        launcherStore.showToast('info', '已打开启动器，选择 Prompt 后可一键注入。');
      }

      if (inputState.status === 'supported-unfocused') {
        launcherStore.setInlineError(inputState.focusHint, false);
        launcherStore.showToast('error', inputState.focusHint);
        logEvent({
          entrypoint: 'content',
          action: 'open-launcher',
          step: 'waiting',
          level: 'info',
          requestId,
          payloadSummary: inputState.focusHint
        });
        return;
      }

      lastFocusedEditable = inputState.element as HTMLElement;
      launcherStore.clearInlineError();
      logEvent({
        entrypoint: 'content',
        action: 'open-launcher',
        step: 'succeeded',
        level: 'info',
        requestId,
        payloadSummary: source
      });
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'l') {
        const dump = exportEventsAsJson();
        console.log('[mr-cue][event-dump]', dump);
      }

      if (event.key === 'Escape' && get(launcherStore).isOpen) {
        launcherStore.close();
        if (lastFocusedEditable) {
          lastFocusedEditable.focus();
        }
        event.preventDefault();
        return;
      }

      const shortcutPressed = isShortcutPressed(event);
      const currentText = resolveActiveTextContext(document);
      const decision = shouldOpen({
        shortcut: {
          shortcutEnabled: true,
          shortcutPressed
        },
        trigger: {
          text: currentText.text,
          cursor: currentText.cursor,
          trigger: DEFAULT_TRIGGER,
          focused: currentText.focused
        }
      });

      if (decision.shouldOpen && decision.source === 'shortcut') {
        event.preventDefault();
        openLauncherBy('shortcut');
      }
    };

    const onInput = () => {
      if (get(launcherStore).isOpen) {
        return;
      }

      const currentText = resolveActiveTextContext(document);
      const decision = shouldOpen({
        shortcut: {
          shortcutEnabled: true,
          shortcutPressed: false
        },
        trigger: {
          text: currentText.text,
          cursor: currentText.cursor,
          trigger: DEFAULT_TRIGGER,
          focused: currentText.focused
        }
      });

      if (decision.shouldOpen && decision.source === 'trigger') {
        openLauncherBy('trigger');
      }
    };

    window.addEventListener('error', (event) => {
      captureError(event.error ?? event.message, { source: 'window.onerror' });
    });

    window.addEventListener('unhandledrejection', (event) => {
      captureError(event.reason, { source: 'window.unhandledrejection' });
    });

    document.addEventListener('focusin', onFocusIn, true);
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('input', onInput, true);
  }
});
    const prompts = createLauncherPromptList(OFFICIAL_PROMPT_CATALOG, []);
