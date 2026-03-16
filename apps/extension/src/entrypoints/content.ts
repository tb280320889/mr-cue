import { get } from 'svelte/store';
import { mount } from 'svelte';

import { detectAdapterInputState, resolveAdapter } from '../core/adapters/registry';
import { injectPrompt } from '../core/inject/injector';
import type { InjectionResult, InjectionTrigger, InjectionUiState } from '../core/inject/types';
import { shouldOpen } from '../core/launch/trigger-detector';
import Launcher from '../ui/launcher/Launcher.svelte';
import { launcherStore } from '../ui/launcher/store';
import { createRequestId, exportEventsAsJson, logEvent } from '../testing/observability/logger';
import { startMswWorker } from '../testing/observability/msw-worker';
import { initSentry, captureError } from '../testing/observability/sentry';

interface PromptSeed {
  id: string;
  title: string;
  body: string;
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
const PROMPTS: PromptSeed[] = [
  {
    id: 'p1-lite-brief',
    title: 'Lite：快速澄清问题',
    body: '请先复述我的问题，再给出三步可执行方案。'
  },
  {
    id: 'p1-debug',
    title: 'Lite：定位故障根因',
    body: '请按“现象/可能原因/验证步骤/修复建议”四段输出。'
  },
  {
    id: 'p1-rewrite',
    title: 'Lite：改写润色',
    body: '请保持原意，输出更清晰、简洁、专业的版本。'
  }
];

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
        prompts: PROMPTS,
        onInject: (prompt: PromptSeed, trigger?: InjectionTrigger) => {
          if (lastFocusedEditable) {
            lastFocusedEditable.focus();
          }

          const result = injectPrompt({
            prompt: prompt.body,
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
