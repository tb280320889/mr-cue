import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { PromptAsset } from '@mr-cue/shared';

const storageState = vi.hoisted(() => ({
  assets: [] as PromptAsset[],
  getValue: vi.fn(async () => storageState.assets),
  setValue: vi.fn(async (nextValue: PromptAsset[]) => {
    storageState.assets = nextValue;
  }),
}));

vi.mock('../../features/prompt-assets/storage', () => ({
  personalPromptAssets: {
    getValue: storageState.getValue,
    setValue: storageState.setValue,
  },
}));

import {
  createPersonalPrompt,
  deletePersonalPrompt,
  updatePersonalPrompt,
} from '../../features/prompt-assets/commands';

describe('personal prompt commands', () => {
  beforeEach(() => {
    storageState.assets = [];
    storageState.getValue.mockClear();
    storageState.setValue.mockClear();
  });

  it('新增 personal asset 后可从 storage 读回', async () => {
    const created = await createPersonalPrompt({
      title: 'Root Cause Drilldown',
      pack: 'diagnose',
      level: 'full',
      lang: 'zh-CN',
      description: '帮助定位复杂问题',
      body: '请系统分析问题根因。',
      trigger: '/root-cause',
      tags: ['diagnose', 'root cause'],
    });

    expect(created.id).toContain('personal-');
    expect(storageState.assets).toHaveLength(1);
    expect(storageState.assets[0]).toMatchObject({
      id: created.id,
      title: 'Root Cause Drilldown',
      trigger: '/root-cause',
      tags: ['diagnose', 'root cause'],
    });
  });

  it('编辑不会丢失未改字段', async () => {
    storageState.assets = [
      {
        id: 'personal-1',
        title: 'Initial title',
        pack: 'understand',
        level: 'lite',
        lang: 'zh-CN',
        description: 'keep me',
        body: 'Original body',
        trigger: '/initial',
        aliases: ['legacy'],
        tags: ['alpha', 'beta'],
        updatedAt: '2026-03-16T12:00:00.000Z',
      },
    ];

    const updated = await updatePersonalPrompt({
      id: 'personal-1',
      changes: {
        title: 'Updated title',
      },
    });

    expect(updated).toMatchObject({
      id: 'personal-1',
      title: 'Updated title',
      description: 'keep me',
      body: 'Original body',
      trigger: '/initial',
      aliases: ['legacy'],
      tags: ['alpha', 'beta'],
    });
    expect(storageState.assets[0].description).toBe('keep me');
  });

  it('删除仅作用于 personal storage 中命中的资产', async () => {
    storageState.assets = [
      {
        id: 'personal-1',
        title: 'Keep',
        pack: 'understand',
        level: 'lite',
        lang: 'zh-CN',
        description: '',
        body: 'A',
        trigger: '/keep',
        aliases: [],
        tags: [],
        updatedAt: '2026-03-16T12:00:00.000Z',
      },
      {
        id: 'personal-2',
        title: 'Delete',
        pack: 'design',
        level: 'full',
        lang: 'en',
        description: '',
        body: 'B',
        trigger: '/delete',
        aliases: [],
        tags: [],
        updatedAt: '2026-03-16T12:00:00.000Z',
      },
    ];

    const deleted = await deletePersonalPrompt('personal-2');

    expect(deleted).toBe(true);
    expect(storageState.assets.map((asset) => asset.id)).toEqual(['personal-1']);
  });

  it('删除不存在的 personal asset 时返回 false 且不改写 storage', async () => {
    storageState.assets = [
      {
        id: 'personal-1',
        title: 'Keep',
        pack: 'understand',
        level: 'lite',
        lang: 'zh-CN',
        description: '',
        body: 'A',
        trigger: '/keep',
        aliases: [],
        tags: [],
        updatedAt: '2026-03-16T12:00:00.000Z',
      },
    ];

    const deleted = await deletePersonalPrompt('personal-missing');

    expect(deleted).toBe(false);
    expect(storageState.assets.map((asset) => asset.id)).toEqual(['personal-1']);
    expect(storageState.setValue).not.toHaveBeenCalled();
  });

  it('创建时会清洗空白、去重 tags 与 aliases', async () => {
    const created = await createPersonalPrompt({
      title: '  Whitespace Trim  ',
      pack: 'design',
      level: 'pro',
      lang: 'en',
      description: '  concise summary  ',
      body: '  Detailed body  ',
      trigger: '  /trim-me  ',
      aliases: [' alt-one ', 'alt-one', ''],
      tags: [' design ', 'design', 'workflow '],
    });

    expect(created).toMatchObject({
      title: 'Whitespace Trim',
      description: 'concise summary',
      body: 'Detailed body',
      trigger: '/trim-me',
      aliases: ['alt-one'],
      tags: ['design', 'workflow'],
    });
  });
});
