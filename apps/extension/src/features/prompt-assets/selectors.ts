import {
  PROMPT_LEVELS,
  PROMPT_PACKS,
  type PromptAsset,
  type PromptAssetRecord,
  type PromptLevel,
  type PromptPack,
} from '@mr-cue/shared';

export interface AssetLevelGroup {
  level: PromptLevel;
  records: PromptAssetRecord[];
}

export interface OfficialAssetGroup {
  pack: PromptPack;
  records: PromptAssetRecord[];
  levels: AssetLevelGroup[];
}

const PACK_ORDER = new Map(PROMPT_PACKS.map((pack, index) => [pack, index]));
const LEVEL_ORDER = new Map(PROMPT_LEVELS.map((level, index) => [level, index]));

function compareAssetOrder(left: PromptAsset, right: PromptAsset): number {
  return (
    (PACK_ORDER.get(left.pack) ?? Number.MAX_SAFE_INTEGER) -
      (PACK_ORDER.get(right.pack) ?? Number.MAX_SAFE_INTEGER) ||
    (LEVEL_ORDER.get(left.level) ?? Number.MAX_SAFE_INTEGER) -
      (LEVEL_ORDER.get(right.level) ?? Number.MAX_SAFE_INTEGER) ||
    left.title.localeCompare(right.title, 'en') ||
    left.id.localeCompare(right.id, 'en')
  );
}

export function buildAssetRecords(
  officialAssets: readonly PromptAsset[],
  personalAssets: readonly PromptAsset[] = [],
): PromptAssetRecord[] {
  const officialRecords = [...officialAssets]
    .sort(compareAssetOrder)
    .map((asset) => ({
      asset,
      source: 'official' as const,
      readonly: true,
    }));

  const personalRecords = [...personalAssets]
    .sort(compareAssetOrder)
    .map((asset) => ({
      asset,
      source: 'personal' as const,
      readonly: false,
    }));

  return [...officialRecords, ...personalRecords];
}

export function groupOfficialAssets(records: readonly PromptAssetRecord[]): OfficialAssetGroup[] {
  const officialRecords = records
    .filter((record) => record.source === 'official')
    .slice()
    .sort((left, right) => compareAssetOrder(left.asset, right.asset));

  return PROMPT_PACKS.map((pack) => {
    const packRecords = officialRecords.filter((record) => record.asset.pack === pack);

    return {
      pack,
      records: packRecords,
      levels: PROMPT_LEVELS.map((level) => ({
        level,
        records: packRecords.filter((record) => record.asset.level === level),
      })),
    };
  }).filter((group) => group.records.length > 0);
}

export function selectPreviewAsset(
  records: readonly PromptAssetRecord[],
  selectedAssetId: string | null | undefined,
): PromptAssetRecord | null {
  if (records.length === 0) {
    return null;
  }

  if (!selectedAssetId) {
    return records[0] ?? null;
  }

  return records.find((record) => record.asset.id === selectedAssetId) ?? records[0] ?? null;
}
