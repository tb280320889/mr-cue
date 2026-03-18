import {
  isPromptLevel,
  isPromptPack,
  resolvePromptIdentity,
  type PromptAsset,
} from '@mr-cue/shared';

import { OFFICIAL_PROMPT_CATALOG } from './official-catalog';
import { ensureMyCopyForEdit } from './ownership';
import { buildAssetRecords } from './selectors';
import { personalPromptAssets } from './storage';
import {
  buildTriggerIndex,
  detectTriggerConflicts,
  toConflictGuidance,
  type TriggerConflict,
} from './trigger-conflicts';
import {
  normalizeAliases,
  normalizePrimaryTrigger,
  validateTriggerInput,
  type TriggerValidationError,
} from './trigger-rules';

export interface PersonalPromptDraft {
  title: string;
  pack: PromptAsset['pack'];
  level: PromptAsset['level'];
  lang: PromptAsset['lang'];
  description?: string;
  body: string;
  trigger: string;
  aliases?: string[];
  tags?: string[];
}

export interface UpdatePersonalPromptInput {
  id: PromptAsset['id'];
  changes: Partial<PersonalPromptDraft>;
}

export interface UpdatePromptForWorkspaceInput {
  id: PromptAsset['id'];
  source: 'official' | 'personal';
  changes: Partial<PersonalPromptDraft>;
}

export interface UpdatePromptForWorkspaceResult {
  asset: PromptAsset;
  editedId: PromptAsset['id'];
  forkedFromOfficial: boolean;
}

export class PromptCommandError extends Error {
  code: string;
  conflicts?: TriggerConflict[];
  guidance?: string[];

  constructor(
    message: string,
    options: {
      code: string;
      conflicts?: TriggerConflict[];
      guidance?: string[];
    },
  ) {
    super(message);
    this.name = 'PromptCommandError';
    this.code = options.code;
    this.conflicts = options.conflicts;
    this.guidance = options.guidance;
  }
}

function normalizeText(value: string | undefined, fieldName: string, options?: { required?: boolean }): string {
  const normalized = value?.trim() ?? '';
  if (options?.required && normalized.length === 0) {
    throw new Error(`${fieldName} is required`);
  }
  return normalized;
}

function normalizeList(values: string[] | undefined): string[] {
  if (!values) {
    return [];
  }

  return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
}

function assertValidDraft(input: PersonalPromptDraft): void {
  if (!isPromptPack(input.pack)) {
    throw new Error('pack must be a valid prompt pack');
  }

  if (!isPromptLevel(input.level)) {
    throw new Error('level must be a valid prompt level');
  }

  normalizeText(input.title, 'title', { required: true });
  normalizeText(input.body, 'body', { required: true });
  normalizeText(input.trigger, 'trigger', { required: true });
  normalizeText(input.lang, 'lang', { required: true });
}

function createPersonalPromptId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `personal-${crypto.randomUUID()}`;
  }

  return `personal-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function toStoredAsset(input: PersonalPromptDraft, options?: { id?: string; updatedAt?: string }): PromptAsset {
  assertValidDraft(input);

  return {
    id: options?.id ?? createPersonalPromptId(),
    title: normalizeText(input.title, 'title', { required: true }),
    pack: input.pack,
    level: input.level,
    lang: normalizeText(input.lang, 'lang', { required: true }) as PromptAsset['lang'],
    description: normalizeText(input.description, 'description'),
    body: normalizeText(input.body, 'body', { required: true }),
    trigger: normalizeText(input.trigger, 'trigger', { required: true }),
    aliases: normalizeList(input.aliases),
    tags: normalizeList(input.tags),
    updatedAt: options?.updatedAt ?? new Date().toISOString(),
  };
}

export async function createPersonalPrompt(input: PersonalPromptDraft): Promise<PromptAsset> {
  const nextAsset = toStoredAsset(input);
  const currentAssets = await personalPromptAssets.getValue();

  await personalPromptAssets.setValue([...currentAssets, nextAsset]);

  return nextAsset;
}

export async function updatePersonalPrompt(input: UpdatePersonalPromptInput): Promise<PromptAsset> {
  const currentAssets = await personalPromptAssets.getValue();
  const existingAsset = currentAssets.find((asset) => asset.id === input.id);

  if (!existingAsset) {
    throw new Error(`personal prompt asset not found: ${input.id}`);
  }

  const nextAsset = toStoredAsset(
    {
      title: input.changes.title ?? existingAsset.title,
      pack: input.changes.pack ?? existingAsset.pack,
      level: input.changes.level ?? existingAsset.level,
      lang: input.changes.lang ?? existingAsset.lang,
      description: input.changes.description ?? existingAsset.description,
      body: input.changes.body ?? existingAsset.body,
      trigger: input.changes.trigger ?? existingAsset.trigger,
      aliases: input.changes.aliases ?? existingAsset.aliases,
      tags: input.changes.tags ?? existingAsset.tags,
    },
    {
      id: existingAsset.id,
    },
  );

  if (existingAsset.originOfficialId) {
    nextAsset.originOfficialId = existingAsset.originOfficialId;
  }

  await personalPromptAssets.setValue(
    currentAssets.map((asset) => (asset.id === input.id ? nextAsset : asset)),
  );

  return nextAsset;
}

export async function updatePromptForWorkspace(
  input: UpdatePromptForWorkspaceInput,
): Promise<UpdatePromptForWorkspaceResult> {
  const shouldValidateTrigger = 'trigger' in input.changes || 'aliases' in input.changes;

  async function resolveAndNormalizeChanges(targetId: string): Promise<Partial<PersonalPromptDraft>> {
    if (!shouldValidateTrigger) {
      return input.changes;
    }

    const currentAssets = await personalPromptAssets.getValue();
    const targetAsset = currentAssets.find((asset) => asset.id === targetId);

    if (!targetAsset) {
      throw new Error(`personal prompt asset not found: ${targetId}`);
    }

    const nextTrigger =
      'trigger' in input.changes
        ? normalizePrimaryTrigger(input.changes.trigger ?? '')
        : normalizePrimaryTrigger(targetAsset.trigger);
    const nextAliases =
      'aliases' in input.changes
        ? normalizeAliases(input.changes.aliases)
        : normalizeAliases(targetAsset.aliases);

    const validation = validateTriggerInput({
      trigger: nextTrigger,
      aliases: nextAliases,
    });

    if (!validation.ok) {
      const detail = validation.error as TriggerValidationError;
      throw new PromptCommandError(detail.message, {
        code: detail.code,
      });
    }

    const records = buildAssetRecords(OFFICIAL_PROMPT_CATALOG, currentAssets);
    const index = buildTriggerIndex(records);
    const conflicts = detectTriggerConflicts({
      index,
      primaryTrigger: validation.value.trigger,
      aliases: validation.value.aliases,
      excludePromptId: targetId,
    });

    if (conflicts.length > 0) {
      throw new PromptCommandError('触发词或别名存在冲突', {
        code: 'TRIGGER_CONFLICT',
        conflicts,
        guidance: toConflictGuidance(),
      });
    }

    return {
      ...input.changes,
      trigger: validation.value.trigger,
      aliases: validation.value.aliases,
    };
  }

  if (input.source === 'personal') {
    const normalizedChanges = await resolveAndNormalizeChanges(input.id);
    const updated = await updatePersonalPrompt({
      id: input.id,
      changes: normalizedChanges,
    });

    return {
      asset: updated,
      editedId: updated.id,
      forkedFromOfficial: false,
    };
  }

  const officialId = resolvePromptIdentity({ id: input.id });
  const personalId = await ensureMyCopyForEdit(officialId);
  const normalizedChanges = await resolveAndNormalizeChanges(personalId);
  const updated = await updatePersonalPrompt({
    id: personalId,
    changes: normalizedChanges,
  });

  return {
    asset: updated,
    editedId: updated.id,
    forkedFromOfficial: true,
  };
}

export async function deletePersonalPrompt(id: PromptAsset['id']): Promise<boolean> {
  const currentAssets = await personalPromptAssets.getValue();
  const nextAssets = currentAssets.filter((asset) => asset.id !== id);

  if (nextAssets.length === currentAssets.length) {
    return false;
  }

  await personalPromptAssets.setValue(nextAssets);

  return true;
}
