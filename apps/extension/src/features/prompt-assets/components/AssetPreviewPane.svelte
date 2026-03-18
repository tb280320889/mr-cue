<script lang="ts">
  import type { PromptPack } from '@mr-cue/shared';

  import type { PromptAssetRecord } from '@mr-cue/shared';
  import type { TriggerConflict } from '../trigger-conflicts';

  interface Props {
    record?: PromptAssetRecord | null;
    editingSource?: 'official' | 'personal' | null;
    currentLaunchSource?: 'official' | 'personal' | null;
    triggerConflicts?: TriggerConflict[];
    conflictGuidance?: string[];
  }

  let {
    record = null,
    editingSource = null,
    currentLaunchSource = null,
    triggerConflicts = [],
    conflictGuidance = [],
  }: Props = $props();

  const packLabels: Record<PromptPack, string> = {
    understand: 'Understand',
    design: 'Design',
    diagnose: 'Diagnose',
    refine: 'Refine',
  };

  const bodySections = $derived(record ? record.asset.body.split(/\n\s*\n/).filter(Boolean) : []);
</script>

<section class="preview-pane" aria-label="Prompt asset preview">
  {#if record}
    <header class="preview-pane__header">
      <div class="preview-pane__title-block">
        <p class="preview-pane__eyebrow">{packLabels[record.asset.pack]} · {record.asset.level.toUpperCase()}</p>
        <h2>{record.asset.title}</h2>
        <p class="preview-pane__description">{record.asset.description}</p>
      </div>
      <div class="preview-pane__badges" aria-label="Prompt metadata badges">
        <span>{record.source === 'official' ? 'Official' : 'Personal'}</span>
        {#if editingSource === record.source}
          <span class="preview-pane__badge--editing">当前编辑</span>
        {/if}
        {#if currentLaunchSource === record.source}
          <span class="preview-pane__badge--active">当前生效</span>
        {/if}
        <span>{record.asset.lang}</span>
        <span>{record.readonly ? 'Readonly' : 'Editable'}</span>
      </div>
    </header>

    <dl class="preview-pane__meta">
      <div>
        <dt>Trigger</dt>
        <dd>{record.asset.trigger}</dd>
      </div>
      <div>
        <dt>Aliases</dt>
        <dd>{record.asset.aliases.length > 0 ? record.asset.aliases.join(' · ') : 'None'}</dd>
      </div>
      <div>
        <dt>Tags</dt>
        <dd>{record.asset.tags.join(' · ')}</dd>
      </div>
      <div>
        <dt>Updated</dt>
        <dd>{record.asset.updatedAt}</dd>
      </div>
    </dl>

    <article class="preview-pane__body" aria-label="Full prompt body">
      <h3>Full Prompt</h3>
      {#each bodySections as section, index (`${record.asset.id}-${index}`)}
        <p>{section}</p>
      {/each}
    </article>

    {#if triggerConflicts.length > 0}
      <section class="preview-pane__conflicts" role="alert" aria-label="触发词冲突详情">
        <h3>触发词冲突详情</h3>
        <ul>
          {#each triggerConflicts as conflict (`${conflict.scope}-${conflict.value}-${conflict.ownerPromptId}`)}
            <li>
              <strong>{conflict.value}</strong>
              与
              <span>{conflict.ownerPromptTitle}</span>
              （{conflict.ownerSource === 'official' ? 'Official' : 'Personal'}）冲突
            </li>
          {/each}
        </ul>

        {#if conflictGuidance.length > 0}
          <h4>修复建议</h4>
          <ul>
            {#each conflictGuidance as tip (`tip-${tip}`)}
              <li>{tip}</li>
            {/each}
          </ul>
        {/if}
      </section>
    {/if}
  {:else}
    <article class="preview-pane__empty">
      <h2>选择一个 Prompt 查看完整内容</h2>
      <p>预览面板会展示正文、触发词、标签与来源信息，帮助用户在注入前先看清内容。</p>
    </article>
  {/if}
</section>

<style>
  .preview-pane,
  .preview-pane__empty,
  .preview-pane__body,
  .preview-pane__conflicts {
    display: grid;
    gap: 16px;
  }

  .preview-pane {
    padding: 20px;
    border: 1px solid #d9e2ec;
    border-radius: 18px;
    background: #ffffff;
  }

  .preview-pane__header {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    align-items: start;
  }

  .preview-pane__title-block,
  .preview-pane__badges,
  .preview-pane__meta {
    display: grid;
    gap: 8px;
  }

  .preview-pane__eyebrow,
  .preview-pane__description,
  .preview-pane__meta dt,
  .preview-pane__meta dd,
  .preview-pane__empty p,
  .preview-pane__body p {
    margin: 0;
  }

  .preview-pane__eyebrow,
  .preview-pane__description,
  .preview-pane__meta dt {
    color: #52606d;
    font-size: 0.95rem;
  }

  .preview-pane__badges {
    grid-auto-flow: row;
    justify-items: end;
  }

  .preview-pane__badges span,
  .preview-pane__meta dd {
    color: #102a43;
    background: #f0f4f8;
    border-radius: 999px;
    padding: 6px 10px;
    font-size: 0.875rem;
  }

  .preview-pane__badge--editing {
    color: #9a3412;
    background: #ffedd5;
  }

  .preview-pane__badge--active {
    color: #065f46;
    background: #d1fae5;
  }

  .preview-pane__meta {
    grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  }

  .preview-pane__body {
    padding: 16px;
    border-radius: 14px;
    background: #f8fbff;
    line-height: 1.65;
  }

  .preview-pane__conflicts {
    margin-top: 8px;
    padding: 16px;
    border-radius: 14px;
    border: 1px solid #fecaca;
    background: #fff1f2;
    color: #7f1d1d;
  }

  .preview-pane__conflicts h3,
  .preview-pane__conflicts h4 {
    margin: 0;
  }

  .preview-pane__conflicts ul {
    margin: 0;
    padding-left: 18px;
    display: grid;
    gap: 6px;
  }
</style>
