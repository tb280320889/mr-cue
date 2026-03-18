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
  ensureMyCopyForEdit,
  forkOfficialForPersonalCopy,
} from '../../features/prompt-assets/ownership';
import { OFFICIAL_PROMPT_CATALOG } from '../../features/prompt-assets/official-catalog';

describe('ownership fork-on-write', () => {
  beforeEach(() => {
    storageState.assets = [];
    storageState.getValue.mockClear();
    storageState.setValue.mockClear();
  });

  it('首次编辑 official 时自动分叉并返回 personal id', async () => {
    const official = OFFICIAL_PROMPT_CATALOG[0]!;

    const personalId = await ensureMyCopyForEdit(official.id);

    expect(personalId).toContain(`personal-${official.id}`);
    expect(storageState.assets).toHaveLength(1);
    expect(storageState.assets[0]).toMatchObject({
      id: personalId,
      originOfficialId: official.id,
      body: official.body,
      trigger: official.trigger,
    });
  });

  it('首次修改 trigger 与正文共用同一副本，不重复创建', async () => {
    const official = OFFICIAL_PROMPT_CATALOG[1]!;

    const firstId = await ensureMyCopyForEdit(official.id);
    const secondId = await ensureMyCopyForEdit(official.id);

    expect(firstId).toBe(secondId);
    expect(storageState.assets).toHaveLength(1);
    expect(storageState.setValue).toHaveBeenCalledTimes(1);
  });

  it('forkOfficialForPersonalCopy 在已有副本时直接复用，不覆盖数据', async () => {
    const official = OFFICIAL_PROMPT_CATALOG[2]!;
    storageState.assets = [
      {
        ...official,
        id: `personal-${official.id}`,
        originOfficialId: official.id,
        body: 'custom body',
        trigger: '/my-custom-trigger',
      },
    ];

    const myCopy = await forkOfficialForPersonalCopy(official.id);

    expect(myCopy.body).toBe('custom body');
    expect(myCopy.trigger).toBe('/my-custom-trigger');
    expect(storageState.setValue).not.toHaveBeenCalled();
  });

  it('official 数据保持只读，不会被 fork/edit 路径改写', async () => {
    const official = OFFICIAL_PROMPT_CATALOG[3]!;
    const before = JSON.stringify(official);

    await ensureMyCopyForEdit(official.id);

    expect(JSON.stringify(official)).toBe(before);
    expect(official.id).toBe(OFFICIAL_PROMPT_CATALOG[3]?.id);
  });
});
