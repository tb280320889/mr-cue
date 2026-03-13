import { describe, expect, it } from 'vitest';

import { isFullTokenMatch, shouldOpen } from '../core/launch/trigger-detector';

describe('launch trigger detector', () => {
  const triggerCases = [
    {
      name: '完整 token 命中',
      input: { text: '/cue', cursor: 4, trigger: '/cue', focused: true },
      expected: true
    },
    {
      name: '部分匹配不触发',
      input: { text: '/cueing', cursor: 4, trigger: '/cue', focused: true },
      expected: false
    },
    {
      name: '后置英文标点边界命中',
      input: { text: '/cue, next', cursor: 4, trigger: '/cue', focused: true },
      expected: true
    },
    {
      name: '后置全角标点边界命中',
      input: { text: '/cue，继续', cursor: 4, trigger: '/cue', focused: true },
      expected: true
    },
    {
      name: '换行边界命中',
      input: { text: '请执行\n/cue\n下一步', cursor: 8, trigger: '/cue', focused: true },
      expected: true
    },
    {
      name: '未聚焦输入区不触发',
      input: { text: '/cue', cursor: 4, trigger: '/cue', focused: false },
      expected: false
    }
  ] as const;

  for (const testCase of triggerCases) {
    it(`isFullTokenMatch: ${testCase.name}`, () => {
      expect(isFullTokenMatch(testCase.input)).toBe(testCase.expected);
    });
  }

  const openDecisionCases = [
    {
      name: '快捷键与触发词同时满足时优先快捷键',
      input: {
        shortcut: { shortcutEnabled: true, shortcutPressed: true },
        trigger: { text: '/cue', cursor: 4, trigger: '/cue', focused: true }
      },
      expected: { shouldOpen: true, source: 'shortcut' }
    },
    {
      name: '未按快捷键时命中触发词可打开',
      input: {
        shortcut: { shortcutEnabled: true, shortcutPressed: false },
        trigger: { text: '/cue ', cursor: 4, trigger: '/cue', focused: true }
      },
      expected: { shouldOpen: true, source: 'trigger' }
    },
    {
      name: '未聚焦输入区返回 no-focus',
      input: {
        shortcut: { shortcutEnabled: true, shortcutPressed: false },
        trigger: { text: '/cue', cursor: 4, trigger: '/cue', focused: false }
      },
      expected: { shouldOpen: false, reason: 'no-focus' }
    },
    {
      name: '不满足完整 token 返回 token-not-matched',
      input: {
        shortcut: { shortcutEnabled: true, shortcutPressed: false },
        trigger: { text: '/cueing', cursor: 4, trigger: '/cue', focused: true }
      },
      expected: { shouldOpen: false, reason: 'token-not-matched' }
    }
  ] as const;

  for (const testCase of openDecisionCases) {
    it(`shouldOpen: ${testCase.name}`, () => {
      expect(shouldOpen(testCase.input)).toEqual(testCase.expected);
    });
  }
});
