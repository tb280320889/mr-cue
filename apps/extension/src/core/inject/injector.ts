import { resolveActiveInput } from './active-input';
import type {
  ActiveInputHandle,
  InjectionMode,
  InjectionResult,
  InjectionUiState
} from './types';

export interface InjectPromptInput {
  prompt: string;
  contextState: InjectionUiState;
  doc?: Document;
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
  const { prompt, contextState, doc = document } = input;

  try {
    const activeInput = resolveActiveInput(doc);
    if (!activeInput) {
      return {
        ok: false,
        attempts: 1,
        autoRetried: false,
        shouldAutoRetry: false,
        canManualRetry: true,
        didAutoSend: false,
        error: {
          code: 'NO_FOCUSED_INPUT',
          message: '未检测到可编辑输入区，请先聚焦输入框后重试。',
          suggestedAction: 'FOCUS_INPUT',
          retryable: false
        },
        contextState
      };
    }

    const applied = replaceOrInsert(activeInput, prompt);
    return {
      ok: true,
      mode: applied.mode,
      attempts: 1,
      autoRetried: false,
      didAutoSend: false,
      contextState
    };
  } catch (rawError) {
    return {
      ok: false,
      attempts: 1,
      autoRetried: false,
      shouldAutoRetry: false,
      canManualRetry: true,
      didAutoSend: false,
      error: {
        code: 'INJECTION_FAILED',
        message: rawError instanceof Error ? rawError.message : '注入失败，请稍后重试。',
        suggestedAction: 'RETRY_NOW',
        retryable: true,
        cause: rawError
      },
      contextState
    };
  }
}
