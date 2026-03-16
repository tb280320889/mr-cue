import type { PromptAsset, PromptLevel, PromptPack } from '@mr-cue/shared';

const OFFICIAL_UPDATED_AT = '2026-03-16T00:00:00.000Z';

const PACK_LABELS: Record<PromptPack, string> = {
  understand: 'Understand',
  design: 'Design',
  diagnose: 'Diagnose',
  refine: 'Refine',
};

const LEVEL_LABELS: Record<PromptLevel, string> = {
  lite: 'Lite',
  full: 'Full',
  pro: 'Pro',
};

function createOfficialAsset(pack: PromptPack, level: PromptLevel): PromptAsset {
  const packLabel = PACK_LABELS[pack];
  const levelLabel = LEVEL_LABELS[level];
  const tags = Object.freeze([packLabel.toLowerCase(), level, 'official']);
  const aliases = Object.freeze([`${pack}-${level}`, `${packLabel.toLowerCase()}-${level}`]);

  return Object.freeze({
    id: `official-${pack}-${level}`,
    title: `${packLabel} · ${levelLabel}`,
    pack,
    level,
    lang: 'zh-CN',
    description: `用于 ${packLabel} 场景的 ${levelLabel} 官方起手 Prompt。`,
    body: [
      `你现在是我的 ${packLabel} 助手。`,
      '请先给出你对当前任务的核心理解，再用清晰结构输出下一步建议。',
      `输出强度请保持在 ${levelLabel} 档位：信息足够完整，但不引入超出当前阶段的复杂流程。`,
    ].join('\n\n'),
    trigger: `${pack.slice(0, 3)}-${level}`,
    aliases: [...aliases],
    tags: [...tags],
    updatedAt: OFFICIAL_UPDATED_AT,
  });
}

export const OFFICIAL_PROMPT_CATALOG: readonly PromptAsset[] = Object.freeze([
  createOfficialAsset('understand', 'lite'),
  createOfficialAsset('understand', 'full'),
  createOfficialAsset('understand', 'pro'),
  createOfficialAsset('design', 'lite'),
  createOfficialAsset('design', 'full'),
  createOfficialAsset('design', 'pro'),
  createOfficialAsset('diagnose', 'lite'),
  createOfficialAsset('diagnose', 'full'),
  createOfficialAsset('diagnose', 'pro'),
  createOfficialAsset('refine', 'lite'),
  createOfficialAsset('refine', 'full'),
  createOfficialAsset('refine', 'pro'),
]);
