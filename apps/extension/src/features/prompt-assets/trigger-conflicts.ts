import type { PromptAssetRecord } from '@mr-cue/shared';

import { normalizeAliases, normalizePrimaryTrigger } from './trigger-rules';

export type TriggerConflictScope = 'primary' | 'alias';
export type TriggerOwnerSource = 'official' | 'personal';

export interface TriggerConflict {
  value: string;
  scope: TriggerConflictScope;
  ownerPromptId: string;
  ownerPromptTitle: string;
  ownerSource: TriggerOwnerSource;
}

export interface TriggerIndexEntry {
  value: string;
  ownerPromptId: string;
  ownerPromptTitle: string;
  ownerSource: TriggerOwnerSource;
}

export type TriggerIndex = Map<string, TriggerIndexEntry[]>;

function pushIndex(index: TriggerIndex, key: string, entry: TriggerIndexEntry): void {
  const existing = index.get(key) ?? [];
  existing.push(entry);
  index.set(key, existing);
}

export function buildTriggerIndex(records: readonly PromptAssetRecord[]): TriggerIndex {
  const index: TriggerIndex = new Map();

  for (const record of records) {
    const owner = {
      ownerPromptId: record.asset.id,
      ownerPromptTitle: record.asset.title,
      ownerSource: record.source,
    };

    const primary = normalizePrimaryTrigger(record.asset.trigger);
    if (primary) {
      pushIndex(index, primary, {
        value: primary,
        ...owner,
      });
    }

    const aliases = normalizeAliases(record.asset.aliases);
    for (const alias of aliases) {
      pushIndex(index, alias, {
        value: alias,
        ...owner,
      });
    }
  }

  return index;
}

function dedupeConflicts(conflicts: TriggerConflict[]): TriggerConflict[] {
  const seen = new Set<string>();
  const result: TriggerConflict[] = [];

  for (const conflict of conflicts) {
    const key = [
      conflict.scope,
      conflict.value,
      conflict.ownerPromptId,
      conflict.ownerPromptTitle,
      conflict.ownerSource,
    ].join('|');
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    result.push(conflict);
  }

  return result;
}

export function detectTriggerConflicts(input: {
  index: TriggerIndex;
  primaryTrigger?: string;
  aliases?: string[];
  excludePromptId?: string;
}): TriggerConflict[] {
  const conflicts: TriggerConflict[] = [];
  const primary = input.primaryTrigger ? normalizePrimaryTrigger(input.primaryTrigger) : '';
  const aliases = normalizeAliases(input.aliases);

  const collect = (value: string, scope: TriggerConflictScope) => {
    const entries = input.index.get(value) ?? [];
    for (const entry of entries) {
      if (input.excludePromptId && entry.ownerPromptId === input.excludePromptId) {
        continue;
      }
      conflicts.push({
        value,
        scope,
        ownerPromptId: entry.ownerPromptId,
        ownerPromptTitle: entry.ownerPromptTitle,
        ownerSource: entry.ownerSource,
      });
    }
  };

  if (primary) {
    collect(primary, 'primary');
  }

  for (const alias of aliases) {
    collect(alias, 'alias');
  }

  return dedupeConflicts(conflicts);
}

export function toConflictGuidance(): string[] {
  return ['修改主触发词为未占用值', '删除或改写冲突 alias', '检查同义缩写并保留唯一入口'];
}
