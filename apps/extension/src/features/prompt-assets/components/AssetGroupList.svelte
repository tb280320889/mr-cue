<script lang="ts">
  import type { PromptAssetRecord, PromptLevel, PromptPack } from '@mr-cue/shared';

  import type { OfficialAssetGroup } from '../selectors';

  interface Props {
    groups?: OfficialAssetGroup[];
    selectedAssetId?: string | null;
    onSelect?: (assetId: string) => void;
    isCurrentLaunchVersion?: (record: PromptAssetRecord) => boolean;
  }

  let {
    groups = [],
    selectedAssetId = null,
    onSelect,
    isCurrentLaunchVersion,
  }: Props = $props();

  const packLabels: Record<PromptPack, string> = {
    understand: 'Understand',
    design: 'Design',
    diagnose: 'Diagnose',
    refine: 'Refine',
  };

  const levelLabels: Record<PromptLevel, string> = {
    lite: 'Lite',
    full: 'Full',
    pro: 'Pro',
  };

  function handleSelect(assetId: string): void {
    onSelect?.(assetId);
  }
</script>

<section class="group-list" aria-label="Official prompt catalog groups">
  {#each groups as group (group.pack)}
    <article class="pack-section">
      <header class="pack-section__header">
        <div>
          <p class="pack-section__eyebrow">Pack</p>
          <h2>{packLabels[group.pack]}</h2>
        </div>
        <span class="pack-section__count">{group.records.length} prompts</span>
      </header>

      {#each group.levels as levelGroup (levelGroup.level)}
        <section class="level-group" aria-label={`${packLabels[group.pack]} ${levelLabels[levelGroup.level]}`}>
          <div class="level-group__title-row">
            <h3>{levelLabels[levelGroup.level]}</h3>
            <span>{levelGroup.records.length}</span>
          </div>

          {#if levelGroup.records.length === 0}
            <p class="level-group__empty">当前层级暂未配置官方 Prompt。</p>
          {:else}
            <div class="asset-list" role="list">
              {#each levelGroup.records as record (record.asset.id)}
                <button
                  class={[
                    'asset-item',
                    record.asset.id === selectedAssetId && 'asset-item--selected',
                  ]}
                  type="button"
                  aria-pressed={record.asset.id === selectedAssetId}
                  aria-label={`${packLabels[group.pack]} · ${levelLabels[levelGroup.level]} · ${record.asset.title}`}
                  onclick={() => handleSelect(record.asset.id)}
                >
                  <span class="asset-item__title">
                    {record.asset.title}
                    {#if isCurrentLaunchVersion?.(record)}
                      <span class="asset-item__active">当前生效</span>
                    {/if}
                  </span>
                  <span class="asset-item__meta">{record.asset.description}</span>
                  <span class="asset-item__foot">
                    <span>{record.asset.trigger}</span>
                    <span>{record.asset.tags.join(' · ')}</span>
                  </span>
                </button>
              {/each}
            </div>
          {/if}
        </section>
      {/each}
    </article>
  {/each}
</section>

<style>
  .group-list {
    display: grid;
    gap: 16px;
  }

  .pack-section,
  .level-group {
    display: grid;
    gap: 10px;
  }

  .pack-section {
    padding: 16px;
    border: 1px solid #d9e2ec;
    border-radius: 16px;
    background: #ffffff;
  }

  .pack-section__header,
  .level-group__title-row,
  .asset-item__foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .pack-section__eyebrow,
  .level-group__empty,
  .asset-item__meta,
  .asset-item__foot,
  .pack-section__count,
  .level-group__title-row span {
    margin: 0;
    color: #52606d;
    font-size: 0.875rem;
  }

  .pack-section h2,
  .level-group h3,
  .asset-item__title {
    margin: 0;
    color: #102a43;
  }

  .asset-item__title {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }

  .asset-item__active {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 700;
    color: #075985;
    background: #bae6fd;
  }

  .asset-list {
    display: grid;
    gap: 8px;
  }

  .asset-item {
    width: 100%;
    border: 1px solid #d9e2ec;
    border-radius: 12px;
    background: #f8fbff;
    text-align: left;
    padding: 12px;
    display: grid;
    gap: 6px;
    cursor: pointer;
  }

  .asset-item--selected {
    border-color: #1d4ed8;
    background: #eff6ff;
    box-shadow: 0 0 0 1px rgba(29, 78, 216, 0.12);
  }
</style>
