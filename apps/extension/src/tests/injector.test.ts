import { beforeEach, describe, expect, it, vi } from 'vitest';

import { injectPrompt } from '../core/inject/injector';
import type { ActiveInputHandle, InjectionUiState, TextSelectionRange } from '../core/inject/types';

const resolveActiveInputMock = vi.hoisted(() => vi.fn());

vi.mock('../core/inject/active-input', () => ({
  resolveActiveInput: resolveActiveInputMock
}));

interface FakeHandleOptions {
  text: string;
  selection: TextSelectionRange;
  throwsOnApply?: boolean;
}

function createFakeHandle(options: FakeHandleOptions): ActiveInputHandle {
  let currentText = options.text;
  let currentSelection = options.selection;

  return {
    model: 'textarea',
    getText() {
      return currentText;
    },
    getSelection() {
      return currentSelection;
    },
    applyText(nextText, nextCaret) {
      if (options.throwsOnApply) {
        throw new Error('injection failed');
      }
      currentText = nextText;
      currentSelection = { start: nextCaret, end: nextCaret };
    },
    focus() {
      return;
    }
  };
}

describe('injectPrompt', () => {
  const baseState: InjectionUiState = {
    selectedPromptId: 'prompt-lite-1',
    searchQuery: 'debug',
    listScrollOffset: 132
  };

  beforeEach(() => {
    resolveActiveInputMock.mockReset();
  });

  it('在有选中文本时执行替换注入并保持格式', () => {
    const handle = createFakeHandle({
      text: '前缀[待替换]\n后缀',
      selection: { start: 2, end: 8 }
    });
    resolveActiveInputMock.mockReturnValue(handle);

    const result = injectPrompt({
      prompt: '第一行\n第二行',
      contextState: baseState,
      doc: {} as Document
    });

    expect(result).toMatchObject({
      ok: true,
      mode: 'replace-selection',
      didAutoSend: false,
      contextState: baseState
    });
    expect(handle.getText()).toBe('前缀第一行\n第二行后缀');
  });

  it('在无选中时按光标插入', () => {
    const handle = createFakeHandle({
      text: 'hello world',
      selection: { start: 5, end: 5 }
    });
    resolveActiveInputMock.mockReturnValue(handle);

    const result = injectPrompt({
      prompt: '\nPROMPT\n',
      contextState: baseState,
      doc: {} as Document
    });

    expect(result).toMatchObject({ ok: true, mode: 'insert-at-caret', didAutoSend: false });
    expect(handle.getText()).toBe('hello\nPROMPT\n world');
  });

  it('无焦点输入区时返回类型化错误', () => {
    resolveActiveInputMock.mockReturnValue(null);

    const result = injectPrompt({
      prompt: 'test',
      contextState: baseState,
      doc: {} as Document
    });

    expect(result.ok).toBe(false);
    if (result.ok) {
      throw new Error('expected injection failure');
    }
    expect(result.error.code).toBe('NO_FOCUSED_INPUT');
    expect(result.error.suggestedAction).toBe('FOCUS_INPUT');
    expect(result.canManualRetry).toBe(true);
    expect(result.didAutoSend).toBe(false);
    expect(result.contextState).toEqual(baseState);
  });

  it('注入异常时返回失败并保留手动重试入口与上下文状态', () => {
    resolveActiveInputMock.mockImplementation(() => {
      throw new Error('still failing');
    });

    const result = injectPrompt({
      prompt: 'retry me',
      contextState: baseState,
      doc: {} as Document
    });

    expect(result.ok).toBe(false);
    if (result.ok) {
      throw new Error('expected injection failure');
    }

    expect(result.attempts).toBe(1);
    expect(result.autoRetried).toBe(false);
    expect(result.canManualRetry).toBe(true);
    expect(result.shouldAutoRetry).toBe(false);
    expect(result.error.code).toBe('INJECTION_FAILED');
    expect(result.contextState).toEqual(baseState);
    expect(result.didAutoSend).toBe(false);
  });
});
