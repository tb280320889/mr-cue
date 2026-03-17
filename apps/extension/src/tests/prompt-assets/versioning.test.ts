import { describe, expect, it } from 'vitest';

import type { PromptAsset, PromptLaunchVersionPrefs } from '@mr-cue/shared';

import {
  resolveLaunchRecord,
  resolvePreferredVersion,
  resolvePromptIdentity,
} from '../../features/prompt-assets/versioning';

function createOfficial(id: string): PromptAsset {
  return {
    id,
    title: 'Official Prompt',
    pack: 'understand',
    level: 'lite',
    lang: 'zh-CN',
    description: 'official',
    body: 'official body',
    trigger: '/official',
    aliases: [],
    tags: ['official'],
    updatedAt: '2026-03-17T00:00:00.000Z',
  };
}

describe('prompt versioning', () => {
  it('按 originOfficialId 解析稳定 identity，而不是依赖标题或 trigger', () => {
    const official = createOfficial('official-understand-lite');
    const myCopy: PromptAsset = {
      ...official,
      id: 'personal-understand-lite',
      originOfficialId: 'official-understand-lite',
      title: 'My title changed',
      trigger: '/my-copy-trigger',
    };

    expect(resolvePromptIdentity(official)).toBe('official-understand-lite');
    expect(resolvePromptIdentity(myCopy)).toBe('official-understand-lite');
  });

  it('未配置偏好时默认 official，且不同 prompt 偏好互不影响', () => {
    const prefs: PromptLaunchVersionPrefs = {
      'official-design-lite': 'my-copy',
    };

    expect(resolvePreferredVersion('official-understand-lite', prefs)).toBe('official');
    expect(resolvePreferredVersion('official-design-lite', prefs)).toBe('my-copy');
  });

  it('显式设置 my-copy 且副本存在时优先返回 My Copy', () => {
    const official = createOfficial('official-understand-lite');
    const myCopy: PromptAsset = {
      ...official,
      id: 'personal-understand-lite',
      originOfficialId: official.id,
      body: 'my copy body',
    };

    const resolved = resolveLaunchRecord({
      identity: official.id,
      preferredVersion: 'my-copy',
      officialRecord: official,
      myCopyRecord: myCopy,
    });

    expect(resolved.resolvedVersion).toBe('my-copy');
    expect(resolved.record?.id).toBe('personal-understand-lite');
    expect(resolved.correction).toBeNull();
  });

  it('偏好 my-copy 但副本缺失时回退 official，并返回一次性修正信号', () => {
    const official = createOfficial('official-understand-lite');

    const resolved = resolveLaunchRecord({
      identity: official.id,
      preferredVersion: 'my-copy',
      officialRecord: official,
      myCopyRecord: null,
    });

    expect(resolved.resolvedVersion).toBe('official');
    expect(resolved.record?.id).toBe(official.id);
    expect(resolved.correction).toEqual({
      identity: official.id,
      from: 'my-copy',
      to: 'official',
      noticeType: 'missing-my-copy-fallback',
    });
  });

  it('版本解析仅做选择不做写回，官方更新不会改写 personal', () => {
    const official = createOfficial('official-understand-lite');
    const originalPersonal: PromptAsset = {
      ...official,
      id: 'personal-understand-lite',
      originOfficialId: official.id,
      body: 'personal body should stay',
      trigger: '/personal-trigger',
      updatedAt: '2026-03-10T00:00:00.000Z',
    };

    const snapshotBefore = JSON.stringify(originalPersonal);

    const resolved = resolveLaunchRecord({
      identity: official.id,
      preferredVersion: 'official',
      officialRecord: official,
      myCopyRecord: originalPersonal,
    });

    expect(resolved.record).toBe(official);
    expect(JSON.stringify(originalPersonal)).toBe(snapshotBefore);
    expect(originalPersonal.body).toBe('personal body should stay');
  });
});
