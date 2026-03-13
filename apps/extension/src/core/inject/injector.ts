import { resolveActiveInput } from './active-input';
import { classifyInjectionError } from './error-handling';
import { preserveRetryState, restoreRetryState, shouldAutoRetry } from './retry-state';
import type {
  ActiveInputHandle,
  InjectionMode,
  InjectionResult,
  InjectionTrigger,
  InjectionUiState
} from './types';

export interface InjectPromptInput {
  prompt: string;
  contextState: InjectionUiState;
  doc?: Document;
  trigger?: InjectionTrigger;
  attempt?: number;
}

interface ApplyPromptResult {
  mode: InjectionMode;
}

function replaceOrInsert(handle: ActiveInputHandle, prompt: string): ApplyPromptResult {
  const original = handle.getText();
  const selection = handle.getSelection();
  const before = original.slice(0, selection.start);
  const after = original.slice(selection.end);
  const nextText = `${before}${prompt}${after}`;
  const nextCaret = selection.start + prompt.length;
  const mode: InjectionMode = selection.start === selection.end ? 'insert-at-caret' : 'replace-selection';

  handle.applyText(nextText, nextCaret);
  handle.focus();

  return { mode };
}

export function injectPrompt(input: InjectPromptInput): InjectionResult {
  const {
    prompt,
    contextState,
    doc = document,
    trigger = 'initial',
    attempt = 1
  } = input;
  const stateSnapshot = preserveRetryState(contextState);

  try {
    const activeInput = resolveActiveInput(doc);
    if (!activeInput) {
      const noFocusError = classifyInjectionError({ code: 'NO_FOCUSED_INPUT' });
      return {
        ok: false,
        attempts: attempt,
        autoRetried: attempt > 1,
        shouldAutoRetry: false,
        canManualRetry: true,
        didAutoSend: false,
        error: noFocusError,
        contextState: restoreRetryState(stateSnapshot)
      };
    }

    const applied = replaceOrInsert(activeInput, prompt);
    return {
      ok: true,
      mode: applied.mode,
      attempts: attempt,
      autoRetried: attempt > 1,
      didAutoSend: false,
      contextState: restoreRetryState(stateSnapshot)
    };
  } catch (rawError) {
    const typedError = classifyInjectionError({ error: rawError });
    const retryableByTrigger = trigger === 'initial' && typedError.retryable;
    const retryDecision = shouldAutoRetry(attempt, retryableByTrigger);

    if (retryDecision.shouldAutoRetry) {
      return injectPrompt({
        prompt,
        contextState: restoreRetryState(stateSnapshot),
        doc,
        trigger,
        attempt: retryDecision.nextAttempt
      });
    }

    return {
      ok: false,
      attempts: attempt,
      autoRetried: attempt > 1,
      shouldAutoRetry: false,
      canManualRetry: true,
      didAutoSend: false,
      error: typedError,
      contextState: restoreRetryState(stateSnapshot)
    };
  }
}
