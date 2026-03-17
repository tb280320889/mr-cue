import type {
  PromptAsset,
  PromptAssetRecord,
  PromptLaunchVersion,
  PromptPack,
  PromptSource,
} from '@mr-cue/shared';

export type PromptIdentity = string;

export type PromptVersionPreferenceMap = Record<PromptIdentity, PromptLaunchVersion>;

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
