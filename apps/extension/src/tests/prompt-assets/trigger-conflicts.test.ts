import { describe, expect, it } from 'vitest';

import type { PromptAsset } from '@mr-cue/shared';

import { buildAssetRecords } from '../../features/prompt-assets/selectors';
import {
  buildTriggerIndex,
  detectTriggerConflicts,
  toConflictGuidance,
} from '../../features/prompt-assets/trigger-conflicts';

function createAsset(input: {
  id: string;
  title: string;
  trigger: string;
  aliases?: string[];
}): PromptAsset {
  return {
    id: input.id,
    title: input.title,
    pack: 'understand',
    level: 'lite',
    lang: 'zh-CN',
    description: '',
    body: 'body',
    trigger: input.trigger,
    aliases: input.aliases ?? [],
    tags: [],
    updatedAt: '2026-03-18T00:00:00.000Z',
  };
}

describe('trigger conflicts', () => {
  it('主触发词与其他 Prompt 主触发词重复会返回冲突项（含标题）', () => {
    const official = [createAsset({ id: 'official-a', title: 'Official A', trigger: 'alpha' })];
    const records = buildAssetRecords(official, []);
    const index = buildTriggerIndex(records);

    const conflicts = detectTriggerConflicts({
      index,
      primaryTrigger: 'Alpha',
    });

    expect(conflicts).toHaveLength(1);
    expect(conflicts[0]).toMatchObject({
      value: 'alpha',
      scope: 'primary',
      ownerPromptId: 'official-a',
      ownerPromptTitle: 'Official A',
      ownerSource: 'official',
    });
  });

  it('主触发词与其他 Prompt alias 冲突会返回冲突项', () => {
    const official = [
      createAsset({ id: 'official-a', title: 'Official A', trigger: 'alpha', aliases: ['foo'] }),
    ];
    const records = buildAssetRecords(official, []);
    const index = buildTriggerIndex(records);

    const conflicts = detectTriggerConflicts({
      index,
      primaryTrigger: 'FOO',
    });

    expect(conflicts).toHaveLength(1);
    expect(conflicts[0]).toMatchObject({
      value: 'foo',
      scope: 'primary',
      ownerPromptTitle: 'Official A',
    });
  });

  it('alias 与其他 Prompt 主触发词/alias 冲突会返回冲突项', () => {
    const official = [
      createAsset({ id: 'official-a', title: 'Official A', trigger: 'alpha', aliases: ['beta'] }),
    ];
    const personal = [
      createAsset({ id: 'personal-b', title: 'Personal B', trigger: 'gamma', aliases: ['delta'] }),
    ];
    const index = buildTriggerIndex(buildAssetRecords(official, personal));

    const conflicts = detectTriggerConflicts({
      index,
      aliases: ['ALPHA', 'delta'],
    });

    expect(conflicts).toHaveLength(2);
    expect(conflicts.map((item) => item.ownerPromptTitle).sort()).toEqual(['Official A', 'Personal B']);
    expect(conflicts.every((item) => item.scope === 'alias')).toBe(true);
  });

  it('冲突返回包含 3 条修复建议文本', () => {
    expect(toConflictGuidance()).toEqual([
      '修改主触发词为未占用值',
      '删除或改写冲突 alias',
      '检查同义缩写并保留唯一入口',
    ]);
  });

  it('无冲突时返回空数组', () => {
    const records = buildAssetRecords([
      createAsset({ id: 'official-a', title: 'Official A', trigger: 'alpha', aliases: ['beta'] }),
    ]);
    const index = buildTriggerIndex(records);

    const conflicts = detectTriggerConflicts({
      index,
      primaryTrigger: 'gamma',
      aliases: ['delta'],
    });

    expect(conflicts).toEqual([]);
  });
});
