import { describe, expect, it } from 'vitest';

import {
  ALIAS_MAX_COUNT,
  PRIMARY_TRIGGER_MAX,
  PRIMARY_TRIGGER_MIN,
  normalizeAliases,
  normalizePrimaryTrigger,
  validateTriggerInput,
} from '../../features/prompt-assets/trigger-rules';

describe('trigger rules', () => {
  it('normalizePrimaryTrigger: trim + lower-case', () => {
    expect(normalizePrimaryTrigger('  Foo-Bar  ')).toBe('foo-bar');
  });

  it('主触发词允许单 token 合法字符', () => {
    expect(validateTriggerInput({ trigger: 'abc' }).ok).toBe(true);
    expect(validateTriggerInput({ trigger: 'foo-bar' }).ok).toBe(true);
    expect(validateTriggerInput({ trigger: 'a.b:c' }).ok).toBe(true);
  });

  it('主触发词拒绝包含空格短语', () => {
    const result = validateTriggerInput({ trigger: 'foo bar' });
    expect(result.ok).toBe(false);
    if (result.ok) {
      throw new Error('expected validation failure');
    }
    expect(result.error?.code).toBe('TRIGGER_INVALID_CHARSET');
  });

  it('主触发词长度下界为 2', () => {
    expect(PRIMARY_TRIGGER_MIN).toBe(2);
    const result = validateTriggerInput({ trigger: 'a' });
    expect(result.ok).toBe(false);
    if (result.ok) {
      throw new Error('expected validation failure');
    }
    expect(result.error?.code).toBe('TRIGGER_TOO_SHORT');
  });

  it('主触发词长度上界为 32', () => {
    expect(PRIMARY_TRIGGER_MAX).toBe(32);
    const result = validateTriggerInput({ trigger: 'a'.repeat(33) });
    expect(result.ok).toBe(false);
    if (result.ok) {
      throw new Error('expected validation failure');
    }
    expect(result.error?.code).toBe('TRIGGER_TOO_LONG');
  });

  it('alias 清理空白后大小写不敏感去重', () => {
    expect(normalizeAliases([' Alpha ', 'alpha', '', ' beta '])).toEqual(['alpha', 'beta']);
  });

  it('alias 最多保留 3 个', () => {
    expect(ALIAS_MAX_COUNT).toBe(3);
    const result = validateTriggerInput({
      trigger: 'primary',
      aliases: ['a', 'b', 'c', 'd'],
    });

    expect(result.ok).toBe(false);
    if (result.ok) {
      throw new Error('expected validation failure');
    }
    expect(result.error?.code).toBe('ALIASES_TOO_MANY');
  });

  it('alias 与主触发词大小写不敏感重复时阻止保存', () => {
    const result = validateTriggerInput({
      trigger: 'Root',
      aliases: ['root', 'alt'],
    });

    expect(result.ok).toBe(false);
    if (result.ok) {
      throw new Error('expected validation failure');
    }
    expect(result.error?.code).toBe('ALIAS_DUPLICATES_TRIGGER');
  });
});
