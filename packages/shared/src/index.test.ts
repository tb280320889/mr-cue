import { describe, expect, it } from 'vitest';

import type { PromptLevel } from './index';

describe('shared package', () => {
  it('exposes prompt level type', () => {
    const level: PromptLevel = 'lite';
    expect(level).toBe('lite');
  });
});
