import type { PromptAsset, PromptLaunchVersion } from '@mr-cue/shared';

import type { PromptAssetsUiState, PromptIdentity, PromptVersionPreferenceMap } from './types';

export const personalPromptAssets = storage.defineItem<PromptAsset[]>(
  'local:promptAssets.personal',
  {
    fallback: [],
    version: 1,
  },
);

export const promptAssetsUiState = storage.defineItem<PromptAssetsUiState>(
  'local:promptAssets.ui',
  {
    fallback: {
      searchQuery: '',
      selectedAssetId: null,
      activePack: null,
      sourceFilter: 'all',
    },
    version: 1,
  },
);

export const promptLaunchVersionPrefs = storage.defineItem<PromptVersionPreferenceMap>(
  'local:promptAssets.launchVersionPrefs',
  {
    fallback: {},
    version: 1,
  },
);

export type OwnershipNoticeType = 'missing-my-copy-fallback' | 'official-updated-while-my-copy-active';

export type OwnershipNoticeState = Record<PromptIdentity, Partial<Record<OwnershipNoticeType, string>>>;

export interface PromptVersionCorrectionSignal {
  identity: PromptIdentity;
  from: PromptLaunchVersion;
  to: PromptLaunchVersion;
  noticeType: OwnershipNoticeType;
}

export const ownershipNoticeState = storage.defineItem<OwnershipNoticeState>(
  'local:promptAssets.ownershipNotice',
  {
    fallback: {},
    version: 1,
  },
);
