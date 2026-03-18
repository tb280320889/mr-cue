export const PRIMARY_TRIGGER_MIN = 2;
export const PRIMARY_TRIGGER_MAX = 32;
export const ALIAS_MAX_COUNT = 3;

const PRIMARY_TRIGGER_PATTERN = /^[A-Za-z0-9_.:-]+$/;

export type TriggerValidationErrorCode =
  | 'TRIGGER_REQUIRED'
  | 'TRIGGER_TOO_SHORT'
  | 'TRIGGER_TOO_LONG'
  | 'TRIGGER_INVALID_CHARSET'
  | 'ALIASES_TOO_MANY'
  | 'ALIAS_DUPLICATES_TRIGGER';

export interface TriggerValidationError {
  code: TriggerValidationErrorCode;
  message: string;
}

export type TriggerValidationResult =
  | {
      ok: true;
      value: {
        trigger: string;
        aliases: string[];
      };
    }
  | {
      ok: false;
      error: TriggerValidationError;
    };

export function normalizePrimaryTrigger(value: string): string {
  return value.trim().toLowerCase();
}

export function normalizeAliases(values: string[] | undefined): string[] {
  if (!values) {
    return [];
  }

  const deduped: string[] = [];
  const seen = new Set<string>();

  for (const value of values) {
    const normalized = value.trim().toLowerCase();
    if (!normalized || seen.has(normalized)) {
      continue;
    }
    seen.add(normalized);
    deduped.push(normalized);
  }

  return deduped;
}

function createError(code: TriggerValidationErrorCode, message: string): TriggerValidationResult {
  return {
    ok: false,
    error: {
      code,
      message,
    },
  };
}

export function validateTriggerInput(input: {
  trigger: string;
  aliases?: string[];
}): TriggerValidationResult {
  const trigger = normalizePrimaryTrigger(input.trigger);
  const aliases = normalizeAliases(input.aliases);

  if (!trigger) {
    return createError('TRIGGER_REQUIRED', '主触发词不能为空');
  }

  if (trigger.length < PRIMARY_TRIGGER_MIN) {
    return createError('TRIGGER_TOO_SHORT', `主触发词长度不能小于 ${PRIMARY_TRIGGER_MIN}`);
  }

  if (trigger.length > PRIMARY_TRIGGER_MAX) {
    return createError('TRIGGER_TOO_LONG', `主触发词长度不能超过 ${PRIMARY_TRIGGER_MAX}`);
  }

  if (!PRIMARY_TRIGGER_PATTERN.test(trigger)) {
    return createError('TRIGGER_INVALID_CHARSET', '主触发词仅允许字母、数字、_ . : -');
  }

  if (aliases.length > ALIAS_MAX_COUNT) {
    return createError('ALIASES_TOO_MANY', `alias 最多只能设置 ${ALIAS_MAX_COUNT} 个`);
  }

  if (aliases.some((alias) => alias === trigger)) {
    return createError('ALIAS_DUPLICATES_TRIGGER', 'alias 不能与主触发词重复');
  }

  return {
    ok: true,
    value: {
      trigger,
      aliases,
    },
  };
}
