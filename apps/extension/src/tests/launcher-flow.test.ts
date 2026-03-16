import { describe, expect, it, vi } from 'vitest';

import { injectPrompt } from '../core/inject/injector';
import { shouldOpen } from '../core/launch/trigger-detector';
import type { ActiveInputHandle, InjectionUiState } from '../core/inject/types';
import { shouldSyncScrollPosition } from '../ui/launcher/scroll-guard';

const resolveActiveInputMock = vi.hoisted(() => vi.fn());

vi.mock('../core/inject/active-input', () => ({
  resolveActiveInput: resolveActiveInputMock
}));

type TestHandle = ActiveInputHandle & { __focusCount: number };

function createHandle(initialText: string): TestHandle {
  let text = initialText;
  let caret = initialText.length;
  let focusCount = 0;

  return {
    model: 'textarea',
    getText() {
      return text;
    },
    getSelection() {
      return { start: caret, end: caret };
    },
    applyText(nextText, nextCaret) {
      text = nextText;
      caret = nextCaret;
    },
    focus() {
      focusCount += 1;
    },
    get __focusCount() {
      return focusCount;
    }
  } as TestHandle;
}

describe('launcher flow', () => {
  const contextState: InjectionUiState = {
    selectedPromptId: 'p1-lite-brief',
    searchQuery: 'lite',
    listScrollOffset: 88
  };

  it('快捷键优先触发打开启动器，且触发词仅在完整 token 命中时生效', () => {
    const shortcutDecision = shouldOpen({
      shortcut: { shortcutEnabled: true, shortcutPressed: true },
      trigger: { text: '/cue', cursor: 4, trigger: '/cue', focused: true }
    });
    expect(shortcutDecision).toEqual({ shouldOpen: true, source: 'shortcut' });

    const tokenMissDecision = shouldOpen({
      shortcut: { shortcutEnabled: true, shortcutPressed: false },
      trigger: { text: '/cueing', cursor: 4, trigger: '/cue', focused: true }
    });
    expect(tokenMissDecision).toEqual({ shouldOpen: false, reason: 'token-not-matched' });
  });

  it('注入成功后满足关闭 launcher 与保持焦点语义所需信号', () => {
    resolveActiveInputMock.mockReset();
    const handle = createHandle('hello ');
    resolveActiveInputMock.mockReturnValue(handle);

    const result = injectPrompt({
      prompt: 'world',
      contextState,
      doc: {} as Document,
      trigger: 'initial'
    });
    expect(result.ok).toBe(true);

    if (!result.ok) {
      throw new Error('expected success result');
    }

    expect(result.didAutoSend).toBe(false);
    expect(result.contextState).toEqual(contextState);
    expect(result.mode).toBe('insert-at-caret');
    expect(handle.__focusCount).toBeGreaterThan(0);
  });

  it('自动重试失败后给出手动重试入口，且状态字段保持不丢失', () => {
    resolveActiveInputMock.mockReset();
    resolveActiveInputMock.mockImplementation(() => {
      throw new Error('still failing');
    });

    const failed = injectPrompt({
      prompt: 'retry',
      contextState,
      doc: {} as Document,
      trigger: 'initial'
    });

    expect(failed.ok).toBe(false);
    if (failed.ok) {
      throw new Error('expected failed result');
    }

    expect(failed.canManualRetry).toBe(true);
    expect(failed.contextState).toEqual(contextState);
    expect(failed.didAutoSend).toBe(false);

    resolveActiveInputMock.mockReset();
    const manualHandle = createHandle('manual ');
    resolveActiveInputMock.mockReturnValue(manualHandle);

    const manualRetried = injectPrompt({
      prompt: 'ok',
      contextState: failed.contextState,
      doc: {} as Document,
      trigger: 'manual'
    });
    expect(manualRetried.ok).toBe(true);
    expect(manualRetried.didAutoSend).toBe(false);
    expect(manualHandle.__focusCount).toBeGreaterThan(0);
  });

  it('初次异常后自动重试一次成功，且不会触发自动发送', () => {
    resolveActiveInputMock.mockReset();
    const retryHandle = createHandle('retry ');
    resolveActiveInputMock
      .mockImplementationOnce(() => {
        throw new Error('temporary');
      })
      .mockReturnValueOnce(retryHandle);

    const result = injectPrompt({
      prompt: 'ok',
      contextState,
      doc: {} as Document,
      trigger: 'initial'
    });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      throw new Error('expected auto retry success');
    }
    expect(result.attempts).toBe(2);
    expect(result.autoRetried).toBe(true);
    expect(result.didAutoSend).toBe(false);
    expect(retryHandle.__focusCount).toBeGreaterThan(0);
  });

  it('滚动同步仅在偏移变化时触发，避免打开 launcher 后进入滚动回写循环', () => {
    expect(shouldSyncScrollPosition(88, 88)).toBe(false);
    expect(shouldSyncScrollPosition(88, 88.2)).toBe(false);
    expect(shouldSyncScrollPosition(88, 90)).toBe(true);
  });
});
