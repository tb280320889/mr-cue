import { describe, expect, it } from 'vitest';

import { OFFICIAL_PROMPT_CATALOG } from '../../features/prompt-assets/official-catalog';
import {
  buildAssetRecords,
  groupOfficialAssets,
  selectPreviewAsset,
} from '../../features/prompt-assets/selectors';

describe('prompt asset selectors', () => {
  it('builds readonly official records from the catalog', () => {
    const records = buildAssetRecords(OFFICIAL_PROMPT_CATALOG);

    expect(records).toHaveLength(12);
    expect(records.every((record) => record.source === 'official' && record.readonly)).toBe(true);
  });

  it('groups official records by pack and level', () => {
    const records = buildAssetRecords(OFFICIAL_PROMPT_CATALOG);
    const groups = groupOfficialAssets(records);

    expect(groups.map((group) => group.pack)).toEqual(['understand', 'design', 'diagnose', 'refine']);
    expect(groups[0]?.levels.map((group) => group.level)).toEqual(['lite', 'full', 'pro']);
    expect(groups[0]?.levels.every((group) => group.records.length === 1)).toBe(true);
  });

  it('returns an empty grouped structure for empty input', () => {
    expect(groupOfficialAssets([])).toEqual([]);
  });

  it('falls back to the first record when preview selection is missing', () => {
    const records = buildAssetRecords(OFFICIAL_PROMPT_CATALOG);

    expect(selectPreviewAsset(records, null)?.asset.id).toBe(records[0]?.asset.id);
    expect(selectPreviewAsset(records, 'missing-id')?.asset.id).toBe(records[0]?.asset.id);
  });

  it('returns null preview when no records exist', () => {
    expect(selectPreviewAsset([], null)).toBeNull();
  });
});
