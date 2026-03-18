import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { PromptAsset } from '@mr-cue/shared';

import {
  BACKUP_SCHEMA_VERSION,
  applyBackupSnapshot,
  buildBackupPayload,
  buildBackupImportSuccessSummary,
  createBackupFilename,
  validateBackupPayload,
} from '../../features/prompt-assets/backup';

const storageState = vi.hoisted(() => ({
  personalAssets: [] as PromptAsset[],
  launchPrefs: {} as Record<string, 'official' | 'my-copy'>,
  setPersonalImpl: vi.fn(async (nextValue: PromptAsset[]) => {
    storageState.personalAssets = nextValue;
  }),
  setPrefsImpl: vi.fn(async (nextValue: Record<string, 'official' | 'my-copy'>) => {
    storageState.launchPrefs = nextValue;
  }),
  getPersonal: vi.fn(async () => storageState.personalAssets),
  getPrefs: vi.fn(async () => storageState.launchPrefs),
  setPersonal: vi.fn(async (nextValue: PromptAsset[]) => storageState.setPersonalImpl(nextValue)),
  setPrefs: vi.fn(async (nextValue: Record<string, 'official' | 'my-copy'>) => storageState.setPrefsImpl(nextValue)),
}));

vi.mock('../../features/prompt-assets/storage', () => ({
  personalPromptAssets: {
    getValue: storageState.getPersonal,
    setValue: storageState.setPersonal,
  },
  promptLaunchVersionPrefs: {
    getValue: storageState.getPrefs,
    setValue: storageState.setPrefs,
  },
}));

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
  beforeEach(() => {
    storageState.personalAssets = [];
    storageState.launchPrefs = {};
    storageState.getPersonal.mockClear();
    storageState.getPrefs.mockClear();
    storageState.setPersonal.mockClear();
    storageState.setPrefs.mockClear();
    storageState.setPersonalImpl.mockReset();
    storageState.setPrefsImpl.mockReset();
    storageState.setPersonalImpl.mockImplementation(async (nextValue: PromptAsset[]) => {
      storageState.personalAssets = nextValue;
    });
    storageState.setPrefsImpl.mockImplementation(async (nextValue: Record<string, 'official' | 'my-copy'>) => {
      storageState.launchPrefs = nextValue;
    });
  });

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

  it('validateBackupPayload 对 JSON 解析失败/schema 不支持/必填缺失返回阻断错误', () => {
    const malformed = validateBackupPayload('{"schemaVersion":');
    expect(malformed.ok).toBe(false);
    if (!malformed.ok) {
      expect(malformed.issues.some((issue) => issue.code === 'BACKUP_JSON_INVALID')).toBe(true);
    }

    const unsupportedSchema = validateBackupPayload(
      JSON.stringify({
        schemaVersion: 99,
        exportedAt: '2026-03-18T10:00:00.000Z',
        appVersion: '0.1.0',
        data: { personalPromptAssets: [], promptLaunchVersionPrefs: {} },
      }),
    );
    expect(unsupportedSchema.ok).toBe(false);
    if (!unsupportedSchema.ok) {
      expect(unsupportedSchema.issues.some((issue) => issue.code === 'BACKUP_SCHEMA_UNSUPPORTED')).toBe(true);
    }

    const missingField = validateBackupPayload(
      JSON.stringify({
        schemaVersion: 1,
        exportedAt: '2026-03-18T10:00:00.000Z',
        appVersion: '0.1.0',
      }),
    );
    expect(missingField.ok).toBe(false);
    if (!missingField.ok) {
      expect(missingField.issues.some((issue) => issue.code === 'BACKUP_REQUIRED_FIELD_MISSING')).toBe(true);
    }
  });

  it('validateBackupPayload 对 trigger 规则错误与全局冲突返回结构化问题', () => {
    const payload = JSON.stringify({
      schemaVersion: 1,
      exportedAt: '2026-03-18T10:00:00.000Z',
      appVersion: '0.1.0',
      data: {
        personalPromptAssets: [
          createAsset({
            id: 'personal-short-trigger',
            trigger: 'a',
          }),
          createAsset({
            id: 'personal-conflict',
            trigger: 'und-lite',
          }),
        ],
        promptLaunchVersionPrefs: {},
      },
    });

    const validation = validateBackupPayload(payload);

    expect(validation.ok).toBe(false);
    if (!validation.ok) {
      expect(validation.issues.some((issue) => issue.code === 'TRIGGER_TOO_SHORT')).toBe(true);
      expect(validation.issues.some((issue) => issue.code === 'TRIGGER_CONFLICT')).toBe(true);
      expect(
        validation.issues.every(
          (issue) => typeof issue.path === 'string' && typeof issue.message === 'string' && typeof issue.guidance === 'string',
        ),
      ).toBe(true);
    }
  });

  it('validateBackupPayload 会将缺失 My Copy 的偏好修正为 official', () => {
    const payload = JSON.stringify({
      schemaVersion: 1,
      exportedAt: '2026-03-18T10:00:00.000Z',
      appVersion: '0.1.0',
      data: {
        personalPromptAssets: [
          createAsset({
            id: 'personal-understand-lite',
            originOfficialId: 'official-understand-lite',
            trigger: 'my-own-trigger',
          }),
        ],
        promptLaunchVersionPrefs: {
          'official-understand-lite': 'my-copy',
          'official-design-lite': 'my-copy',
        },
      },
    });

    const validation = validateBackupPayload(payload);

    expect(validation.ok).toBe(true);
    if (validation.ok) {
      expect(validation.snapshot.promptLaunchVersionPrefs).toEqual({
        'official-understand-lite': 'my-copy',
        'official-design-lite': 'official',
      });
      expect(validation.corrections).toHaveLength(1);
      expect(validation.corrections[0]).toMatchObject({
        identity: 'official-design-lite',
        from: 'my-copy',
        to: 'official',
      });
    }
  });

  it('applyBackupSnapshot 在校验失败或写入异常时不产生 partial write', async () => {
    storageState.personalAssets = [
      createAsset({ id: 'existing-1', trigger: 'existing-trigger' }),
    ];
    storageState.launchPrefs = {
      'official-understand-lite': 'official',
    };

    const validationFailed = await applyBackupSnapshot('{"schemaVersion":');
    expect(validationFailed.ok).toBe(false);
    expect(storageState.setPersonal).not.toHaveBeenCalled();
    expect(storageState.setPrefs).not.toHaveBeenCalled();
    expect(storageState.personalAssets.map((asset) => asset.id)).toEqual(['existing-1']);
    expect(storageState.launchPrefs).toEqual({
      'official-understand-lite': 'official',
    });

    const validPayload = JSON.stringify({
      schemaVersion: 1,
      exportedAt: '2026-03-18T10:00:00.000Z',
      appVersion: '0.1.0',
      data: {
        personalPromptAssets: [
          createAsset({ id: 'incoming-1', trigger: 'incoming-trigger' }),
        ],
        promptLaunchVersionPrefs: {
          'official-understand-lite': 'official',
        },
      },
    });

    storageState.setPrefsImpl.mockImplementationOnce(async () => {
      throw new Error('simulated write failure');
    });

    const writeFailed = await applyBackupSnapshot(validPayload);
    expect(writeFailed.ok).toBe(false);
    expect(storageState.personalAssets.map((asset) => asset.id)).toEqual(['existing-1']);
    expect(storageState.launchPrefs).toEqual({
      'official-understand-lite': 'official',
    });
  });

  it('buildBackupImportSuccessSummary 返回恢复摘要统计', () => {
    const summary = buildBackupImportSuccessSummary({
      snapshot: {
        personalPromptAssets: [
          createAsset({ id: 'asset-1', trigger: 'asset-1-trigger' }),
          createAsset({ id: 'asset-2', trigger: 'asset-2-trigger' }),
        ],
        promptLaunchVersionPrefs: {
          'official-understand-lite': 'official',
          'official-design-lite': 'my-copy',
          'official-refine-lite': 'official',
        },
      },
      corrections: [
        {
          identity: 'official-design-lite',
          from: 'my-copy',
          to: 'official',
          noticeType: 'missing-my-copy-fallback',
        },
      ],
    });

    expect(summary).toEqual({
      restoredAssetsCount: 2,
      restoredPrefsCount: 3,
      correctedPrefsCount: 1,
    });
  });
});
