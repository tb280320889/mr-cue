import { describe, expect, it } from 'vitest';

import type { PromptAsset } from '@mr-cue/shared';

import {
  BACKUP_SCHEMA_VERSION,
  buildBackupPayload,
  createBackupFilename,
} from '../../features/prompt-assets/backup';

function createAsset(partial: Partial<PromptAsset> & Pick<PromptAsset, 'id'>): PromptAsset {
  return {
    id: partial.id,
    originOfficialId: partial.originOfficialId,
    title: partial.title ?? partial.id,
    pack: partial.pack ?? 'understand',
    level: partial.level ?? 'lite',
    lang: partial.lang ?? 'zh-CN',
    description: partial.description ?? '',
    body: partial.body ?? 'body',
    trigger: partial.trigger ?? '/trigger',
    aliases: partial.aliases ?? [],
    tags: partial.tags ?? [],
    updatedAt: partial.updatedAt ?? '2026-03-18T00:00:00.000Z',
  };
}

describe('prompt-assets backup export contract', () => {
  it('createBackupFilename 输出 mr-cue-backup-{yyyyMMdd-HHmmss}.json', () => {
    const filename = createBackupFilename(new Date('2026-03-18T09:08:07.000Z'));

    expect(filename).toMatch(/^mr-cue-backup-\d{8}-\d{6}\.json$/);
  });

  it('buildBackupPayload 顶层严格包含 schemaVersion/exportedAt/appVersion/data', () => {
    const payload = buildBackupPayload({
      appVersion: '0.1.0',
      personalPromptAssets: [],
      promptLaunchVersionPrefs: {},
      exportedAt: '2026-03-18T10:00:00.000Z',
    });

    expect(payload.schemaVersion).toBe(BACKUP_SCHEMA_VERSION);
    expect(Object.keys(payload)).toEqual(['schemaVersion', 'exportedAt', 'appVersion', 'data']);
  });

  it('data 仅包含 personalPromptAssets 与 promptLaunchVersionPrefs', () => {
    const payload = buildBackupPayload({
      appVersion: '0.1.0',
      personalPromptAssets: [],
      promptLaunchVersionPrefs: {},
      exportedAt: '2026-03-18T10:00:00.000Z',
    });

    expect(Object.keys(payload.data)).toEqual(['personalPromptAssets', 'promptLaunchVersionPrefs']);
  });

  it('personalPromptAssets 按 identity/pack/level/title/id 稳定排序', () => {
    const payload = buildBackupPayload({
      appVersion: '0.1.0',
      exportedAt: '2026-03-18T10:00:00.000Z',
      personalPromptAssets: [
        createAsset({ id: 'p-2', originOfficialId: 'official-z', pack: 'design', level: 'full', title: 'Beta' }),
        createAsset({ id: 'p-1', originOfficialId: 'official-a', pack: 'understand', level: 'pro', title: 'Alpha' }),
        createAsset({ id: 'p-0', originOfficialId: 'official-a', pack: 'understand', level: 'lite', title: 'Alpha' }),
        createAsset({ id: 'self-2', pack: 'refine', level: 'lite', title: 'Self B' }),
        createAsset({ id: 'self-1', pack: 'refine', level: 'lite', title: 'Self A' }),
      ],
      promptLaunchVersionPrefs: {},
    });

    expect(payload.data.personalPromptAssets.map((item) => item.id)).toEqual([
      'p-0',
      'p-1',
      'p-2',
      'self-1',
      'self-2',
    ]);
  });
});
