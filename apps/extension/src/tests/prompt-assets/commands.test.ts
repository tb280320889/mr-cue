import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { PromptAsset } from '@mr-cue/shared';

const storageState = vi.hoisted(() => ({
  assets: [] as PromptAsset[],
  getValue: vi.fn(async () => storageState.assets),
  setValue: vi.fn(async (nextValue: PromptAsset[]) => {
    storageState.assets = nextValue;
  }),
}));

const ownershipState = vi.hoisted(() => ({
  ensureMyCopyForEdit: vi.fn(async (_officialId: string) => 'personal-forked-id'),
}));

vi.mock('../../features/prompt-assets/storage', () => ({
  personalPromptAssets: {
    getValue: storageState.getValue,
    setValue: storageState.setValue,
  },
}));

vi.mock('../../features/prompt-assets/ownership', () => ({
  ensureMyCopyForEdit: ownershipState.ensureMyCopyForEdit,
}));

import {
  createPersonalPrompt,
  deletePersonalPrompt,
  updatePromptForWorkspace,
  updatePersonalPrompt,
} from '../../features/prompt-assets/commands';

describe('personal prompt commands', () => {
  beforeEach(() => {
    storageState.assets = [];
    storageState.getValue.mockClear();
    storageState.setValue.mockClear();
    ownershipState.ensureMyCopyForEdit.mockClear();
    ownershipState.ensureMyCopyForEdit.mockResolvedValue('personal-forked-id');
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

  it('编辑 official 正文时通过统一 fork-on-write 路由到 personal copy', async () => {
    storageState.assets = [
      {
        id: 'personal-forked-id',
        originOfficialId: 'official-understand-lite',
        title: 'Forked Prompt',
        pack: 'understand',
        level: 'lite',
        lang: 'zh-CN',
        description: 'forked',
        body: 'old body',
        trigger: '/old-trigger',
        aliases: [],
        tags: ['official'],
        updatedAt: '2026-03-16T12:00:00.000Z',
      },
    ];

    const result = await updatePromptForWorkspace({
      id: 'official-understand-lite',
      source: 'official',
      changes: {
        body: 'updated from official edit',
      },
    });

    expect(ownershipState.ensureMyCopyForEdit).toHaveBeenCalledWith('official-understand-lite');
    expect(result.forkedFromOfficial).toBe(true);
    expect(result.editedId).toBe('personal-forked-id');
    expect(result.asset.body).toBe('updated from official edit');
    expect(storageState.assets[0]?.body).toBe('updated from official edit');
  });

  it('编辑 official trigger 同样复用 fork-on-write，不走第二套分支', async () => {
    storageState.assets = [
      {
        id: 'personal-forked-id',
        originOfficialId: 'official-understand-lite',
        title: 'Forked Prompt',
        pack: 'understand',
        level: 'lite',
        lang: 'zh-CN',
        description: 'forked',
        body: 'body',
        trigger: '/old-trigger',
        aliases: [],
        tags: ['official'],
        updatedAt: '2026-03-16T12:00:00.000Z',
      },
    ];

    await updatePromptForWorkspace({
      id: 'official-understand-lite',
      source: 'official',
      changes: {
        trigger: 'new-trigger',
      },
    });

    expect(ownershipState.ensureMyCopyForEdit).toHaveBeenCalledTimes(1);
    expect(storageState.assets[0]?.trigger).toBe('new-trigger');
  });

  it('保存合法主触发词会规范化并持久化', async () => {
    storageState.assets = [
      {
        id: 'personal-1',
        title: 'Editable Prompt',
        pack: 'design',
        level: 'lite',
        lang: 'zh-CN',
        description: '',
        body: 'body',
        trigger: 'old-trigger',
        aliases: ['old-alias'],
        tags: [],
        updatedAt: '2026-03-16T12:00:00.000Z',
      },
    ];

    const result = await updatePromptForWorkspace({
      id: 'personal-1',
      source: 'personal',
      changes: {
        trigger: '  New-Trigger  ',
      },
    });

    expect(result.asset.trigger).toBe('new-trigger');
    expect(storageState.assets[0]?.trigger).toBe('new-trigger');
  });

  it('保存 alias 时会清理空项、大小写去重并持久化', async () => {
    storageState.assets = [
      {
        id: 'personal-1',
        title: 'Editable Prompt',
        pack: 'design',
        level: 'lite',
        lang: 'zh-CN',
        description: '',
        body: 'body',
        trigger: 'main-trigger',
        aliases: [],
        tags: [],
        updatedAt: '2026-03-16T12:00:00.000Z',
      },
    ];

    await updatePromptForWorkspace({
      id: 'personal-1',
      source: 'personal',
      changes: {
        aliases: [' Alpha ', 'alpha', ' ', 'beta', 'gamma'],
      },
    });

    expect(storageState.assets[0]?.aliases).toEqual(['alpha', 'beta', 'gamma']);
  });

  it('触发冲突时拒绝写入并返回冲突细节与建议', async () => {
    storageState.assets = [
      {
        id: 'personal-1',
        title: 'Editable Prompt',
        pack: 'design',
        level: 'lite',
        lang: 'zh-CN',
        description: '',
        body: 'body',
        trigger: 'main-trigger',
        aliases: [],
        tags: [],
        updatedAt: '2026-03-16T12:00:00.000Z',
      },
    ];

    await expect(
      updatePromptForWorkspace({
        id: 'personal-1',
        source: 'personal',
        changes: {
          trigger: 'und-lite',
        },
      }),
    ).rejects.toMatchObject({
      name: 'PromptCommandError',
      code: 'TRIGGER_CONFLICT',
      conflicts: [
        expect.objectContaining({
          value: 'und-lite',
          ownerPromptTitle: 'Understand · Lite',
          ownerSource: 'official',
        }),
      ],
      guidance: [
        '修改主触发词为未占用值',
        '删除或改写冲突 alias',
        '检查同义缩写并保留唯一入口',
      ],
    });

    expect(storageState.setValue).not.toHaveBeenCalled();
    expect(storageState.assets[0]?.trigger).toBe('main-trigger');
  });

  it('changes 不含 trigger/aliases 时保持兼容更新行为', async () => {
    storageState.assets = [
      {
        id: 'personal-1',
        title: 'Old title',
        pack: 'design',
        level: 'lite',
        lang: 'zh-CN',
        description: '',
        body: 'body',
        trigger: 'main-trigger',
        aliases: ['alpha'],
        tags: [],
        updatedAt: '2026-03-16T12:00:00.000Z',
      },
    ];

    const result = await updatePromptForWorkspace({
      id: 'personal-1',
      source: 'personal',
      changes: {
        title: 'New title',
      },
    });

    expect(result.asset.title).toBe('New title');
    expect(result.asset.trigger).toBe('main-trigger');
    expect(result.asset.aliases).toEqual(['alpha']);
  });
});
