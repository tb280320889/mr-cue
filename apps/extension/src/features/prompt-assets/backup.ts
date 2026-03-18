import { resolvePromptIdentity, type PromptAsset, type PromptLaunchVersionPrefs } from '@mr-cue/shared';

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
