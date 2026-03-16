import type { PromptAsset } from '@mr-cue/shared';

import type { PromptAssetsUiState } from './types';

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
