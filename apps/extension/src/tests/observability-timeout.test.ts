import { describe, expect, it } from 'vitest';

import { getRecentEvents } from '../testing/observability/logger';
import { withTimeout } from '../testing/observability/timeout';

describe('withTimeout', () => {
  it('记录 started 与 succeeded 事件', async () => {
    const result = await withTimeout(Promise.resolve('ok'), {
      entrypoint: 'test',
      action: 'unit-success',
      timeoutMs: 300
    });

    expect(result).toBe('ok');
    const events = getRecentEvents();
    expect(events.some((e) => e.action === 'unit-success' && e.step === 'started')).toBe(true);
    expect(events.some((e) => e.action === 'unit-success' && e.step === 'succeeded')).toBe(true);
  });

  it('超时会抛错并记录 timeout', async () => {
    await expect(
      withTimeout(new Promise((resolve) => setTimeout(() => resolve('late'), 80)), {
        entrypoint: 'test',
        action: 'unit-timeout',
        timeoutMs: 10
      })
    ).rejects.toThrow(/Timeout/);

    const events = getRecentEvents();
    expect(events.some((e) => e.action === 'unit-timeout' && e.step === 'timeout')).toBe(true);
  });
});
