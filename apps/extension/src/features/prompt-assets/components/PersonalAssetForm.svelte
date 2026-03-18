<script lang="ts">
  import { PROMPT_LANGUAGES, PROMPT_LEVELS, PROMPT_PACKS, type PromptAsset, type PromptSource } from '@mr-cue/shared';

  import type { PersonalPromptDraft } from '../commands';

  interface Props {
    asset?: PromptAsset | null;
    editableSource?: PromptSource;
    submitting?: boolean;
    triggerSaving?: boolean;
    aliasesSaving?: boolean;
    triggerSaved?: boolean;
    aliasesSaved?: boolean;
    triggerError?: string;
    aliasesError?: string;
    onTriggerBlur?: (value: string) => void | Promise<void>;
    onAliasesBlur?: (value: string[]) => void | Promise<void>;
    onSubmit: (payload: PersonalPromptDraft) => void | Promise<void>;
    onCancel?: () => void;
  }

  let {
    asset = null,
    editableSource = 'personal',
    submitting = false,
    triggerSaving = false,
    aliasesSaving = false,
    triggerSaved = false,
    aliasesSaved = false,
    triggerError = '',
    aliasesError = '',
    onTriggerBlur,
    onAliasesBlur,
    onSubmit,
    onCancel,
  }: Props = $props();

  let title = $state('');
  let pack = $state<PromptAsset['pack']>('understand');
  let level = $state<PromptAsset['level']>('lite');
  let lang = $state<PromptAsset['lang']>('zh-CN');
  let description = $state('');
  let body = $state('');
  let trigger = $state('');
  let tagsText = $state('');
  let aliasesText = $state('');
  let submitError = $state('');
  let lastSyncedAssetRevision = '__new__';

  const isOfficialReadonly = $derived(editableSource === 'official');
  const hasExistingAsset = $derived(Boolean(asset?.id));
  const submitLabel = $derived(hasExistingAsset ? '保存个人 Prompt' : '创建个人 Prompt');

  $effect(() => {
    const assetRevision = `${asset?.id ?? '__new__'}:${asset?.updatedAt ?? ''}`;
    if (assetRevision === lastSyncedAssetRevision) {
      return;
    }

    title = asset?.title ?? '';
    pack = asset?.pack ?? 'understand';
    level = asset?.level ?? 'lite';
    lang = asset?.lang ?? 'zh-CN';
    description = asset?.description ?? '';
    body = asset?.body ?? '';
    trigger = asset?.trigger ?? '';
    tagsText = asset?.tags.join(', ') ?? '';
    aliasesText = asset?.aliases.join(', ') ?? '';
    submitError = '';
    lastSyncedAssetRevision = assetRevision;
  });

  function parseList(value: string): string[] {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  async function handleSubmit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    submitError = '';

    if (isOfficialReadonly) {
      submitError = 'Official Prompt 只读，本表单仅用于 personal 资产。';
      return;
    }

    if (!title.trim() || !body.trim() || !trigger.trim()) {
      submitError = '标题、正文与触发词为必填项。';
      return;
    }

    await onSubmit({
      title,
      pack,
      level,
      lang,
      description,
      body,
      trigger,
      aliases: parseList(aliasesText),
      tags: parseList(tagsText),
    });
  }

  async function handleTriggerBlur(): Promise<void> {
    if (isOfficialReadonly || !hasExistingAsset || !onTriggerBlur) {
      return;
    }

    await onTriggerBlur(trigger);
  }

  async function handleAliasesBlur(): Promise<void> {
    if (isOfficialReadonly || !hasExistingAsset || !onAliasesBlur) {
      return;
    }

    await onAliasesBlur(parseList(aliasesText));
  }
</script>

<form class="personal-form" onsubmit={handleSubmit}>
  <header class="personal-form__header">
    <div>
      <p class="personal-form__eyebrow">Personal Prompt</p>
      <h3>{hasExistingAsset ? '编辑个人 Prompt' : '创建个人 Prompt'}</h3>
    </div>
    <span class:readonly-pill={isOfficialReadonly} class="personal-form__scope">
      {isOfficialReadonly ? 'Official Readonly' : 'Personal Editable'}
    </span>
  </header>

  <p class="personal-form__hint">
    official catalog 保持只读；只有 personal 资产会通过此表单创建或更新。
  </p>

  {#if submitError}
    <p class="personal-form__error" role="alert">{submitError}</p>
  {/if}

  <div class="personal-form__grid">
    <label>
      <span>标题</span>
      <input bind:value={title} maxlength="80" placeholder="例如：系统性诊断需求" disabled={submitting || isOfficialReadonly} />
    </label>

    <label>
      <span>触发词</span>
      <input
        bind:value={trigger}
        maxlength="48"
        placeholder="例如：/diagnose"
        disabled={submitting || isOfficialReadonly || triggerSaving}
        onblur={handleTriggerBlur}
      />

      {#if triggerSaving}
        <small class="personal-form__field-status">保存中…</small>
      {:else if triggerSaved}
        <small class="personal-form__field-status personal-form__field-status--ok">已保存</small>
      {/if}

      {#if triggerError}
        <small class="personal-form__field-status personal-form__field-status--error">{triggerError}</small>
      {/if}
    </label>

    <label>
      <span>Pack</span>
      <select bind:value={pack} disabled={submitting || isOfficialReadonly}>
        {#each PROMPT_PACKS as option (option)}
          <option value={option}>{option}</option>
        {/each}
      </select>
    </label>

    <label>
      <span>Level</span>
      <select bind:value={level} disabled={submitting || isOfficialReadonly}>
        {#each PROMPT_LEVELS as option (option)}
          <option value={option}>{option}</option>
        {/each}
      </select>
    </label>

    <label>
      <span>语言</span>
      <select bind:value={lang} disabled={submitting || isOfficialReadonly}>
        {#each PROMPT_LANGUAGES as option (option)}
          <option value={option}>{option}</option>
        {/each}
      </select>
    </label>

    <label>
      <span>标签</span>
      <input bind:value={tagsText} placeholder="用逗号分隔，例如：诊断, 排查, Root Cause" disabled={submitting || isOfficialReadonly} />
    </label>
  </div>

  <label>
    <span>摘要说明</span>
    <textarea bind:value={description} rows="3" placeholder="简述 Prompt 适用场景" disabled={submitting || isOfficialReadonly}></textarea>
  </label>

  <label>
    <span>Prompt 正文</span>
    <textarea bind:value={body} rows="9" placeholder="输入完整 Prompt 内容" disabled={submitting || isOfficialReadonly}></textarea>
  </label>

  <label>
    <span>Alias（可选）</span>
    <input
      bind:value={aliasesText}
      placeholder="用逗号分隔备用触发词"
      disabled={submitting || isOfficialReadonly || aliasesSaving}
      onblur={handleAliasesBlur}
    />

    {#if aliasesSaving}
      <small class="personal-form__field-status">保存中…</small>
    {:else if aliasesSaved}
      <small class="personal-form__field-status personal-form__field-status--ok">已保存</small>
    {/if}

    {#if aliasesError}
      <small class="personal-form__field-status personal-form__field-status--error">{aliasesError}</small>
    {/if}
  </label>

  <footer class="personal-form__actions">
    {#if onCancel}
      <button type="button" class="ghost" onclick={() => onCancel?.()} disabled={submitting}>
        取消
      </button>
    {/if}

    <button type="submit" class="primary" disabled={submitting || isOfficialReadonly}>
      {submitting ? '保存中…' : submitLabel}
    </button>
  </footer>
</form>

<style>
  .personal-form {
    display: grid;
    gap: 16px;
    padding: 20px;
    border: 1px solid rgba(148, 163, 184, 0.18);
    border-radius: 20px;
    background: rgba(15, 23, 42, 0.68);
    color: #e2e8f0;
  }

  .personal-form__header,
  .personal-form__actions,
  .personal-form__grid {
    display: grid;
    gap: 12px;
  }

  .personal-form__header {
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: start;
  }

  .personal-form__eyebrow {
    margin: 0 0 6px;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #7dd3fc;
  }

  .personal-form__scope {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 32px;
    padding: 0 12px;
    border-radius: 999px;
    background: rgba(34, 197, 94, 0.14);
    color: #bbf7d0;
    font-size: 12px;
    font-weight: 700;
  }

  .readonly-pill {
    background: rgba(248, 113, 113, 0.16);
    color: #fecaca;
  }

  .personal-form__hint,
  label span {
    color: #cbd5e1;
    font-size: 14px;
  }

  .personal-form__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  label {
    display: grid;
    gap: 8px;
  }

  input,
  select,
  textarea,
  button {
    border-radius: 14px;
    border: 1px solid rgba(148, 163, 184, 0.22);
    background: rgba(15, 23, 42, 0.82);
    color: inherit;
    font: inherit;
  }

  input,
  select,
  textarea {
    width: 100%;
    padding: 12px 14px;
  }

  textarea {
    resize: vertical;
  }

  button {
    min-height: 42px;
    padding: 0 18px;
    cursor: pointer;
  }

  button:disabled,
  input:disabled,
  select:disabled,
  textarea:disabled {
    cursor: not-allowed;
    opacity: 0.65;
  }

  .personal-form__actions {
    grid-template-columns: repeat(2, auto);
    justify-content: end;
  }

  .primary {
    background: linear-gradient(135deg, #2563eb, #7c3aed);
  }

  .ghost {
    background: rgba(30, 41, 59, 0.72);
  }

  .personal-form__error {
    margin: 0;
    padding: 10px 12px;
    border: 1px solid rgba(248, 113, 113, 0.32);
    border-radius: 14px;
    color: #fecaca;
    background: rgba(127, 29, 29, 0.24);
  }

  .personal-form__field-status {
    color: #94a3b8;
    font-size: 12px;
  }

  .personal-form__field-status--ok {
    color: #86efac;
  }

  .personal-form__field-status--error {
    color: #fecaca;
  }
 </style>
