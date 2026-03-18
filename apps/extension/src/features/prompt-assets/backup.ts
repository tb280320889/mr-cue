import type { PromptAsset, PromptLaunchVersionPrefs } from '@mr-cue/shared';

import { OFFICIAL_PROMPT_CATALOG } from './official-catalog';
import { buildAssetRecords } from './selectors';
import { personalPromptAssets, promptLaunchVersionPrefs, type PromptVersionCorrectionSignal } from './storage';
import { buildTriggerIndex, detectTriggerConflicts, toConflictGuidance } from './trigger-conflicts';
import { validateTriggerInput } from './trigger-rules';
import { resolvePromptIdentity } from './versioning';

export const BACKUP_SCHEMA_VERSION = 1;

export interface BackupPayloadData {
  personalPromptAssets: PromptAsset[];
  promptLaunchVersionPrefs: PromptLaunchVersionPrefs;
}

export interface BackupPayload {
  schemaVersion: number;
  exportedAt: string;
  appVersion: string;
  data: BackupPayloadData;
}

export interface BackupIssue {
  code: string;
  path: string;
  message: string;
  guidance: string;
}

export interface ValidatedBackupSnapshot {
  personalPromptAssets: PromptAsset[];
  promptLaunchVersionPrefs: PromptLaunchVersionPrefs;
}

export type ValidateBackupPayloadResult =
  | {
      ok: true;
      snapshot: ValidatedBackupSnapshot;
      corrections: PromptVersionCorrectionSignal[];
      issues: [];
    }
  | {
      ok: false;
      snapshot: null;
      corrections: [];
      issues: BackupIssue[];
    };

export type ApplyBackupSnapshotResult =
  | {
      ok: true;
      snapshot: ValidatedBackupSnapshot;
      corrections: PromptVersionCorrectionSignal[];
      issues: [];
    }
  | {
      ok: false;
      snapshot: null;
      corrections: [];
      issues: BackupIssue[];
    };

export interface BackupImportSuccessSummary {
  restoredAssetsCount: number;
  restoredPrefsCount: number;
  correctedPrefsCount: number;
}

interface BuildBackupPayloadInput {
  appVersion: string;
  exportedAt?: string;
  personalPromptAssets: PromptAsset[];
  promptLaunchVersionPrefs: PromptLaunchVersionPrefs;
}

function pad2(value: number): string {
  return value.toString().padStart(2, '0');
}

function toBackupTimestamp(date: Date): string {
  const yyyy = date.getUTCFullYear();
  const mm = pad2(date.getUTCMonth() + 1);
  const dd = pad2(date.getUTCDate());
  const hh = pad2(date.getUTCHours());
  const mi = pad2(date.getUTCMinutes());
  const ss = pad2(date.getUTCSeconds());
  return `${yyyy}${mm}${dd}-${hh}${mi}${ss}`;
}

export function createBackupFilename(now: Date = new Date()): string {
  return `mr-cue-backup-${toBackupTimestamp(now)}.json`;
}

function comparePromptAssets(a: PromptAsset, b: PromptAsset): number {
  const identityA = resolvePromptIdentity(a);
  const identityB = resolvePromptIdentity(b);

  if (identityA !== identityB) {
    return identityA.localeCompare(identityB);
  }

  if (a.pack !== b.pack) {
    return a.pack.localeCompare(b.pack);
  }

  if (a.level !== b.level) {
    return a.level.localeCompare(b.level);
  }

  if (a.title !== b.title) {
    return a.title.localeCompare(b.title);
  }

  return a.id.localeCompare(b.id);
}

export function buildBackupPayload(input: BuildBackupPayloadInput): BackupPayload {
  const personalPromptAssets = [...input.personalPromptAssets].sort(comparePromptAssets);
  const promptLaunchVersionPrefs: PromptLaunchVersionPrefs = { ...input.promptLaunchVersionPrefs };

  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: input.exportedAt ?? new Date().toISOString(),
    appVersion: input.appVersion,
    data: {
      personalPromptAssets,
      promptLaunchVersionPrefs,
    },
  };
}

function createIssue(input: BackupIssue): BackupIssue {
  return input;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readBackupPayload(raw: string | unknown): { payload: BackupPayload | null; issues: BackupIssue[] } {
  let parsed: unknown = raw;

  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return {
        payload: null,
        issues: [
          createIssue({
            code: 'BACKUP_JSON_INVALID',
            path: '$',
            message: '备份文件不是有效 JSON，无法解析。',
            guidance: '请重新导出备份，或确认文件未被截断/损坏。',
          }),
        ],
      };
    }
  }

  if (!isPlainRecord(parsed)) {
    return {
      payload: null,
      issues: [
        createIssue({
          code: 'BACKUP_PAYLOAD_TYPE_INVALID',
          path: '$',
          message: '备份 payload 必须是对象结构。',
          guidance: '请使用 mr-cue 导出的 JSON 文件导入。',
        }),
      ],
    };
  }

  const requiredFields = ['schemaVersion', 'exportedAt', 'appVersion', 'data'] as const;
  const missingFields = requiredFields.filter((field) => !(field in parsed));
  if (missingFields.length > 0) {
    return {
      payload: null,
      issues: missingFields.map((field) =>
        createIssue({
          code: 'BACKUP_REQUIRED_FIELD_MISSING',
          path: `$.${field}`,
          message: `缺少必填字段 ${field}。`,
          guidance: '请确认备份文件来自支持版本并保持原始结构。',
        }),
      ),
    };
  }

  if (parsed.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return {
      payload: null,
      issues: [
        createIssue({
          code: 'BACKUP_SCHEMA_UNSUPPORTED',
          path: '$.schemaVersion',
          message: `不支持的 schemaVersion: ${String(parsed.schemaVersion)}`,
          guidance: `当前仅支持 schemaVersion=${BACKUP_SCHEMA_VERSION}，请升级扩展或使用兼容备份。`,
        }),
      ],
    };
  }

  if (typeof parsed.exportedAt !== 'string') {
    return {
      payload: null,
      issues: [
        createIssue({
          code: 'BACKUP_FIELD_TYPE_INVALID',
          path: '$.exportedAt',
          message: 'exportedAt 必须是 ISO 时间字符串。',
          guidance: '请确认备份文件未被手动改写。',
        }),
      ],
    };
  }

  if (typeof parsed.appVersion !== 'string') {
    return {
      payload: null,
      issues: [
        createIssue({
          code: 'BACKUP_FIELD_TYPE_INVALID',
          path: '$.appVersion',
          message: 'appVersion 必须是字符串。',
          guidance: '请确认备份文件未被手动改写。',
        }),
      ],
    };
  }

  if (!isPlainRecord(parsed.data)) {
    return {
      payload: null,
      issues: [
        createIssue({
          code: 'BACKUP_FIELD_TYPE_INVALID',
          path: '$.data',
          message: 'data 必须是对象。',
          guidance: '请确认备份文件未被手动改写。',
        }),
      ],
    };
  }

  if (!Array.isArray(parsed.data.personalPromptAssets)) {
    return {
      payload: null,
      issues: [
        createIssue({
          code: 'BACKUP_FIELD_TYPE_INVALID',
          path: '$.data.personalPromptAssets',
          message: 'personalPromptAssets 必须是数组。',
          guidance: '请确认备份文件未被手动改写。',
        }),
      ],
    };
  }

  if (!isPlainRecord(parsed.data.promptLaunchVersionPrefs)) {
    return {
      payload: null,
      issues: [
        createIssue({
          code: 'BACKUP_FIELD_TYPE_INVALID',
          path: '$.data.promptLaunchVersionPrefs',
          message: 'promptLaunchVersionPrefs 必须是对象映射。',
          guidance: '请确认备份文件未被手动改写。',
        }),
      ],
    };
  }

  return {
    payload: parsed as unknown as BackupPayload,
    issues: [],
  };
}

export function validateBackupPayload(raw: string | unknown): ValidateBackupPayloadResult {
  const loaded = readBackupPayload(raw);
  if (!loaded.payload) {
    return {
      ok: false,
      snapshot: null,
      corrections: [],
      issues: loaded.issues,
    };
  }

  const payload = loaded.payload;
  const issues: BackupIssue[] = [];

  const normalizedAssets: PromptAsset[] = [];
  for (let index = 0; index < payload.data.personalPromptAssets.length; index += 1) {
    const asset = payload.data.personalPromptAssets[index];
    if (!isPlainRecord(asset)) {
      issues.push(
        createIssue({
          code: 'BACKUP_ASSET_INVALID',
          path: `$.data.personalPromptAssets[${index}]`,
          message: '资产项必须是对象。',
          guidance: '请修复该条资产后重试导入。',
        }),
      );
      continue;
    }

    const validation = validateTriggerInput({
      trigger: String(asset.trigger ?? ''),
      aliases: Array.isArray(asset.aliases) ? asset.aliases.map((item) => String(item)) : [],
    });

    if (!validation.ok) {
      issues.push(
        createIssue({
          code: validation.error.code,
          path: `$.data.personalPromptAssets[${index}]`,
          message: validation.error.message,
          guidance: '请修复 trigger/alias 后重试导入。',
        }),
      );
      continue;
    }

    normalizedAssets.push({
      id: String(asset.id ?? ''),
      originOfficialId: typeof asset.originOfficialId === 'string' ? asset.originOfficialId : undefined,
      title: String(asset.title ?? ''),
      pack: asset.pack as PromptAsset['pack'],
      level: asset.level as PromptAsset['level'],
      lang: asset.lang as PromptAsset['lang'],
      description: String(asset.description ?? ''),
      body: String(asset.body ?? ''),
      trigger: validation.value.trigger,
      aliases: validation.value.aliases,
      tags: Array.isArray(asset.tags) ? asset.tags.map((item) => String(item)) : [],
      updatedAt: String(asset.updatedAt ?? new Date().toISOString()),
    });
  }

  const records = buildAssetRecords(OFFICIAL_PROMPT_CATALOG, normalizedAssets);
  const index = buildTriggerIndex(records);
  for (const asset of normalizedAssets) {
    const conflicts = detectTriggerConflicts({
      index,
      primaryTrigger: asset.trigger,
      aliases: asset.aliases,
      excludePromptId: asset.id,
    });

    for (const conflict of conflicts) {
      issues.push(
        createIssue({
          code: 'TRIGGER_CONFLICT',
          path: `$.data.personalPromptAssets[id=${asset.id}]`,
          message: `触发词冲突：${conflict.value} 已被 ${conflict.ownerSource}:${conflict.ownerPromptTitle} 占用。`,
          guidance: toConflictGuidance().join('；'),
        }),
      );
    }
  }

  const normalizedPrefs: PromptLaunchVersionPrefs = {};
  const corrections: PromptVersionCorrectionSignal[] = [];
  const myCopyIdentities = new Set(normalizedAssets.map((asset) => resolvePromptIdentity(asset)));
  const rawPrefs = payload.data.promptLaunchVersionPrefs;

  for (const [identity, value] of Object.entries(rawPrefs)) {
    if (value === 'official') {
      normalizedPrefs[identity] = 'official';
      continue;
    }

    if (value === 'my-copy') {
      if (!myCopyIdentities.has(identity)) {
        normalizedPrefs[identity] = 'official';
        corrections.push({
          identity,
          from: 'my-copy',
          to: 'official',
          noticeType: 'missing-my-copy-fallback',
        });
      } else {
        normalizedPrefs[identity] = 'my-copy';
      }
      continue;
    }

    issues.push(
      createIssue({
        code: 'BACKUP_PREF_VALUE_INVALID',
        path: `$.data.promptLaunchVersionPrefs.${identity}`,
        message: `版本偏好仅支持 official 或 my-copy，收到 ${String(value)}。`,
        guidance: '请修正偏好映射后重试导入。',
      }),
    );
  }

  if (issues.length > 0) {
    return {
      ok: false,
      snapshot: null,
      corrections: [],
      issues,
    };
  }

  return {
    ok: true,
    snapshot: {
      personalPromptAssets: [...normalizedAssets],
      promptLaunchVersionPrefs: normalizedPrefs,
    },
    corrections,
    issues: [],
  };
}

export async function applyBackupSnapshot(raw: string | unknown): Promise<ApplyBackupSnapshotResult> {
  const validation = validateBackupPayload(raw);
  if (!validation.ok) {
    return validation;
  }

  const previousAssets = await personalPromptAssets.getValue();
  const previousPrefs = await promptLaunchVersionPrefs.getValue();

  try {
    await personalPromptAssets.setValue(validation.snapshot.personalPromptAssets);
    await promptLaunchVersionPrefs.setValue(validation.snapshot.promptLaunchVersionPrefs);

    return {
      ok: true,
      snapshot: validation.snapshot,
      corrections: validation.corrections,
      issues: [],
    };
  } catch (error) {
    await personalPromptAssets.setValue(previousAssets);
    await promptLaunchVersionPrefs.setValue(previousPrefs);

    return {
      ok: false,
      snapshot: null,
      corrections: [],
      issues: [
        createIssue({
          code: 'BACKUP_APPLY_FAILED',
          path: '$',
          message: error instanceof Error ? error.message : '导入写入失败',
          guidance: '当前数据已回滚为导入前状态，请稍后重试。',
        }),
      ],
    };
  }
}

export function buildBackupImportSuccessSummary(input: {
  snapshot: ValidatedBackupSnapshot;
  corrections: PromptVersionCorrectionSignal[];
}): BackupImportSuccessSummary {
  return {
    restoredAssetsCount: input.snapshot.personalPromptAssets.length,
    restoredPrefsCount: Object.keys(input.snapshot.promptLaunchVersionPrefs).length,
    correctedPrefsCount: input.corrections.length,
  };
}
