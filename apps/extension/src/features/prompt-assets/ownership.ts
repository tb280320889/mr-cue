import { resolvePromptIdentity, type PromptAsset } from '@mr-cue/shared';

export function createMyCopyFromOfficial(
  official: PromptAsset,
  options?: {
    id?: string;
    now?: string;
  },
): PromptAsset {
  const now = options?.now ?? new Date().toISOString();
  const identity = resolvePromptIdentity(official);

  return {
    ...official,
    id: options?.id ?? `personal-${identity}`,
    originOfficialId: identity,
    updatedAt: now,
  };
}

export function isMyCopyOfOfficial(asset: PromptAsset, officialId: string): boolean {
  return resolvePromptIdentity(asset) === officialId;
}
