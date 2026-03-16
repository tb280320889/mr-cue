const DEFAULT_EPSILON = 0.5;

export function shouldSyncScrollPosition(current: number, target: number, epsilon = DEFAULT_EPSILON): boolean {
  return Math.abs(current - target) > epsilon;
}
