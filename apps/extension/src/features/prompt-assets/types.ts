import type { PromptAsset, PromptAssetRecord, PromptPack, PromptSource } from '@mr-cue/shared';

export interface PromptAssetsUiState {
  searchQuery: string;
  selectedAssetId: PromptAsset['id'] | null;
  activePack: PromptPack | null;
  sourceFilter: PromptSource | 'all';
}

export interface PromptAssetsWorkspaceState {
  officialRecords: PromptAssetRecord[];
  personalRecords: PromptAssetRecord[];
  selectedRecord: PromptAssetRecord | null;
}
