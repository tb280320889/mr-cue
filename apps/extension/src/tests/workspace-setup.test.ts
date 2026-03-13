import { describe, expect, it } from 'vitest';

describe('extension workspace setup', () => {
  it('runs vitest 4.1 in monorepo', () => {
    expect('wxt').toContain('w');
  });
});
