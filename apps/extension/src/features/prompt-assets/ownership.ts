import { resolvePromptIdentity, type PromptAsset } from '@mr-cue/shared';

import { OFFICIAL_PROMPT_CATALOG } from './official-catalog';
import { personalPromptAssets } from './storage';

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

function createPersonalIdForOfficial(officialId: string, existingIds: Set<string>): string {
  const baseId = `personal-${officialId}`;
  if (!existingIds.has(baseId)) {
    return baseId;
  }

  let suffix = 1;
  while (existingIds.has(`${baseId}-${suffix}`)) {
    suffix += 1;
  }

  return `${baseId}-${suffix}`;
}

function findExistingMyCopy(personalAssets: readonly PromptAsset[], officialId: string): PromptAsset | null {
  return personalAssets.find((asset) => isMyCopyOfOfficial(asset, officialId)) ?? null;
}

export async function forkOfficialForPersonalCopy(officialId: string): Promise<PromptAsset> {
  const official = OFFICIAL_PROMPT_CATALOG.find((asset) => asset.id === officialId);
  if (!official) {
    throw new Error(`official prompt not found: ${officialId}`);
  }

  const personalAssets = await personalPromptAssets.getValue();
  const existing = findExistingMyCopy(personalAssets, officialId);
  if (existing) {
    return existing;
  }

  const personalId = createPersonalIdForOfficial(
    officialId,
    new Set(personalAssets.map((asset) => asset.id)),
  );
  const myCopy = createMyCopyFromOfficial(official, { id: personalId });

  await personalPromptAssets.setValue([...personalAssets, myCopy]);
  return myCopy;
}

export async function ensureMyCopyForEdit(officialId: string): Promise<string> {
  const personalAssets = await personalPromptAssets.getValue();
  const existing = findExistingMyCopy(personalAssets, officialId);
  if (existing) {
    return existing.id;
  }

  const myCopy = await forkOfficialForPersonalCopy(officialId);
  return myCopy.id;
}
