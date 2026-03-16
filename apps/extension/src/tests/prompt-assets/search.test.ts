import { describe, expect, it } from 'vitest';

import type { PromptAssetRecord } from '@mr-cue/shared';

import { searchAssets } from '../../features/prompt-assets/search';

function createRecord(overrides: Partial<PromptAssetRecord> & { id: string; title: string; trigger: string; tags?: string[] }): PromptAssetRecord {
  return {
    source: overrides.source ?? 'official',
    readonly: overrides.readonly ?? overrides.source !== 'personal',
    asset: {
      id: overrides.id,
      title: overrides.title,
      pack: 'understand',
      level: 'lite',
      lang: 'zh-CN',
      description: '',
      body: `${overrides.title} body`,
      trigger: overrides.trigger,
      aliases: [],
      tags: overrides.tags ?? [],
      updatedAt: '2026-03-16T12:00:00.000Z',
    },
  };
}

describe('searchAssets', () => {
  it('空 query 返回原始 records', () => {
    const records = [
      createRecord({ id: 'official-1', title: 'System Diagnose', trigger: '/diagnose' }),
      createRecord({ id: 'personal-1', title: 'Design Review', trigger: '/review', source: 'personal', readonly: false }),
    ];

    const result = searchAssets(records, '   ');

    expect(result).toBe(records);
  });

  it('按 title > trigger > tags 的相关性排序并覆盖官方与个人资产', () => {
    const records = [
      createRecord({ id: 'official-tag', title: 'Prompt Library', trigger: '/library', tags: ['strategy'] }),
      createRecord({ id: 'personal-trigger', title: 'Daily Planner', trigger: '/strategy', source: 'personal', readonly: false }),
      createRecord({ id: 'official-title', title: 'Strategy Review', trigger: '/review' }),
    ];

    const result = searchAssets(records, 'strategy');

    expect(result.map((record) => record.asset.id)).toEqual([
      'official-title',
      'personal-trigger',
      'official-tag',
    ]);
    expect(result.map((record) => record.source)).toEqual(['official', 'personal', 'official']);
  });

  it('相同权重时保持原始顺序稳定', () => {
    const records = [
      createRecord({ id: 'title-1', title: 'Alpha Pattern', trigger: '/one' }),
      createRecord({ id: 'title-2', title: 'Alpha Guide', trigger: '/two', source: 'personal', readonly: false }),
      createRecord({ id: 'title-3', title: 'Beta', trigger: '/alpha-three' }),
    ];

    const result = searchAssets(records, 'alpha');

    expect(result.map((record) => record.asset.id)).toEqual(['title-1', 'title-2', 'title-3']);
  });

  it('无命中返回空数组', () => {
    const records = [
      createRecord({ id: 'official-1', title: 'Diagnose', trigger: '/diagnose' }),
      createRecord({ id: 'personal-1', title: 'Refine', trigger: '/refine', source: 'personal', readonly: false }),
    ];

    const result = searchAssets(records, 'non-existent');

    expect(result).toEqual([]);
  });

  it('精确 title 命中优先于前缀 trigger 命中', () => {
    const records = [
      createRecord({ id: 'trigger-prefix', title: 'Prompt Index', trigger: 'strategy-deep-dive' }),
      createRecord({ id: 'title-exact', title: 'Strategy', trigger: '/other', source: 'personal', readonly: false }),
    ];

    const result = searchAssets(records, 'strategy');

    expect(result.map((record) => record.asset.id)).toEqual(['title-exact', 'trigger-prefix']);
  });
});
