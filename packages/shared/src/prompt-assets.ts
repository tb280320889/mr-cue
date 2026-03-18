export const PROMPT_PACKS = ['understand', 'design', 'diagnose', 'refine'] as const;

export type PromptPack = (typeof PROMPT_PACKS)[number];

export const PROMPT_LEVELS = ['lite', 'full', 'pro'] as const;

export type PromptLevel = (typeof PROMPT_LEVELS)[number];

export const PROMPT_SOURCES = ['official', 'personal'] as const;

export type PromptSource = (typeof PROMPT_SOURCES)[number];

export const PROMPT_LANGUAGES = ['zh-CN', 'en'] as const;

export type PromptLanguage = (typeof PROMPT_LANGUAGES)[number];

export const PROMPT_LAUNCH_VERSIONS = ['official', 'my-copy'] as const;

export type PromptLaunchVersion = (typeof PROMPT_LAUNCH_VERSIONS)[number];

export type PromptLaunchVersionPrefs = Record<string, PromptLaunchVersion>;

export interface PromptAsset {
  id: string;
  originOfficialId?: string;
  title: string;
  pack: PromptPack;
  level: PromptLevel;
  lang: PromptLanguage;
  description: string;
  body: string;
  trigger: string;
  aliases: string[];
  tags: string[];
  updatedAt: string;
}

export interface PromptAssetRecord {
  asset: PromptAsset;
  source: PromptSource;
  readonly: boolean;
}

export function resolvePromptIdentity(asset: Pick<PromptAsset, 'id' | 'originOfficialId'>): string {
  const originOfficialId = asset.originOfficialId?.trim();
  return originOfficialId && originOfficialId.length > 0 ? originOfficialId : asset.id;
}

export function isPromptPack(value: string): value is PromptPack {
  return PROMPT_PACKS.includes(value as PromptPack);
}

export function isPromptLevel(value: string): value is PromptLevel {
  return PROMPT_LEVELS.includes(value as PromptLevel);
}

export function isPromptSource(value: string): value is PromptSource {
  return PROMPT_SOURCES.includes(value as PromptSource);
}

export function isPromptLaunchVersion(value: string): value is PromptLaunchVersion {
  return PROMPT_LAUNCH_VERSIONS.includes(value as PromptLaunchVersion);
}
