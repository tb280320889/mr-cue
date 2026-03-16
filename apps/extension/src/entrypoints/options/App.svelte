<script lang="ts">
  import { onMount } from 'svelte';

  import {
    PROMPT_LEVELS,
    PROMPT_PACKS,
    type PromptAsset,
    type PromptAssetRecord,
    type PromptLevel,
    type PromptPack,
  } from '@mr-cue/shared';

  import AssetGroupList from '../../features/prompt-assets/components/AssetGroupList.svelte';
  import AssetPreviewPane from '../../features/prompt-assets/components/AssetPreviewPane.svelte';
  import DeleteAssetDialog from '../../features/prompt-assets/components/DeleteAssetDialog.svelte';
  import PersonalAssetForm from '../../features/prompt-assets/components/PersonalAssetForm.svelte';
  import {
    createPersonalPrompt,
    deletePersonalPrompt,
    updatePersonalPrompt,
    type PersonalPromptDraft,
  } from '../../features/prompt-assets/commands';
  import { OFFICIAL_PROMPT_CATALOG } from '../../features/prompt-assets/official-catalog';
  import {
    buildAssetRecords,
    groupOfficialAssets,
    selectPreviewAsset,
  } from '../../features/prompt-assets/selectors';
  import { searchAssets } from '../../features/prompt-assets/search';
  import { personalPromptAssets, promptAssetsUiState } from '../../features/prompt-assets/storage';

  interface LevelSection {
    level: PromptLevel;
    records: PromptAssetRecord[];
  }

  interface PersonalPackSection {
    pack: PromptPack;
    total: number;
    levels: LevelSection[];
  }

  type EditorMode = 'create' | 'edit';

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

  let ready = $state(false);
  let loadError = $state('');
  let formError = $state('');
  let personalAssets = $state<PromptAsset[]>([]);
  let searchQuery = $state('');
  let selectedAssetId = $state<string | null>(null);
  let editorMode = $state<EditorMode>('create');
  let submitting = $state(false);
  let deleting = $state(false);
  let deleteDialogOpen = $state(false);

  const allRecords = $derived(buildAssetRecords(OFFICIAL_PROMPT_CATALOG, personalAssets));
  const filteredRecords = $derived(searchAssets(allRecords, searchQuery));
  const officialGroups = $derived(groupOfficialAssets(filteredRecords));
  const personalGroupedRecords = $derived(groupPersonalRecords(filteredRecords));
  const selectedRecord = $derived(selectPreviewAsset(filteredRecords, selectedAssetId));
  const activeSelectedId = $derived(selectedRecord?.asset.id ?? null);
  const personalCount = $derived(allRecords.filter((record) => record.source === 'personal').length);
  const officialCount = OFFICIAL_PROMPT_CATALOG.length;
  const canClearSearch = $derived(searchQuery.trim().length > 0);
  const editorAsset = $derived(
    editorMode === 'edit' && selectedRecord?.source === 'personal' ? selectedRecord.asset : null,
  );
  const isEditingPersonal = $derived(editorMode === 'edit' && selectedRecord?.source === 'personal');
  const visibleSelectionLabel = $derived(
    selectedRecord ? `${packLabels[selectedRecord.asset.pack]} · ${levelLabels[selectedRecord.asset.level]}` : '未选中',
  );

  function groupPersonalRecords(records: readonly PromptAssetRecord[]): PersonalPackSection[] {
    return PROMPT_PACKS.map((pack) => {
      const packRecords = records.filter(
        (record) => record.source === 'personal' && record.asset.pack === pack,
      );

      return {
        pack,
        total: packRecords.length,
        levels: PROMPT_LEVELS.map((level) => ({
          level,
          records: packRecords.filter((record) => record.asset.level === level),
        })),
      } satisfies PersonalPackSection;
    }).filter((section) => section.total > 0);
  }

  onMount(() => {
    let disposed = false;

    async function loadWorkspace(): Promise<void> {
      try {
        const [storedPersonalAssets, storedUiState] = await Promise.all([
          personalPromptAssets.getValue(),
          promptAssetsUiState.getValue(),
        ]);

        if (disposed) {
          return;
        }

        personalAssets = [...storedPersonalAssets];
        searchQuery = storedUiState.searchQuery;
        selectedAssetId = storedUiState.selectedAssetId;
      } catch (error) {
        if (!disposed) {
          loadError = error instanceof Error ? error.message : 'Prompt Assets 页面初始化失败。';
        }
      } finally {
        if (!disposed) {
          ready = true;
        }
      }
    }

    void loadWorkspace();

    return () => {
      disposed = true;
    };
  });

  $effect(() => {
    if (!ready) {
      return;
    }

    void promptAssetsUiState.setValue({
      searchQuery,
      selectedAssetId: activeSelectedId,
      activePack: selectedRecord?.asset.pack ?? null,
      sourceFilter: 'all',
    });
  });

  function selectRecord(assetId: string): void {
    const nextRecord = filteredRecords.find((record) => record.asset.id === assetId) ?? null;

    selectedAssetId = assetId;
    formError = '';
    editorMode = nextRecord?.source === 'personal' ? 'edit' : 'create';
  }

  function startCreatingPersonalPrompt(): void {
    formError = '';
    editorMode = 'create';
  }

  function startEditingSelectedPrompt(): void {
    if (selectedRecord?.source !== 'personal') {
      return;
    }

    formError = '';
    editorMode = 'edit';
  }

  function clearSearch(): void {
    searchQuery = '';
    formError = '';
  }

  function cancelEditor(): void {
    formError = '';
    editorMode = selectedRecord?.source === 'personal' ? 'edit' : 'create';
  }

  async function submitPersonalPrompt(payload: PersonalPromptDraft): Promise<void> {
    formError = '';
    submitting = true;

    try {
      if (editorMode === 'edit' && selectedRecord?.source === 'personal') {
        const updatedAsset = await updatePersonalPrompt({
          id: selectedRecord.asset.id,
          changes: payload,
        });

        personalAssets = personalAssets.map((asset) =>
          asset.id === updatedAsset.id ? updatedAsset : asset,
        );
        selectedAssetId = updatedAsset.id;
      } else {
        const createdAsset = await createPersonalPrompt(payload);
        personalAssets = [...personalAssets, createdAsset];
        selectedAssetId = createdAsset.id;
        editorMode = 'edit';
      }
    } catch (error) {
      formError = error instanceof Error ? error.message : '保存 personal Prompt 失败。';
    } finally {
      submitting = false;
    }
  }

  function requestDeleteSelectedPrompt(): void {
    if (selectedRecord?.source !== 'personal') {
      return;
    }

    deleteDialogOpen = true;
  }

  async function confirmDeleteSelectedPrompt(): Promise<void> {
    if (selectedRecord?.source !== 'personal') {
      deleteDialogOpen = false;
      return;
    }

    deleting = true;

    try {
      const targetId = selectedRecord.asset.id;
      const deleted = await deletePersonalPrompt(targetId);

      if (!deleted) {
        return;
      }

      const nextPersonalAssets = personalAssets.filter((asset) => asset.id !== targetId);
      const nextVisibleRecords = searchAssets(
        buildAssetRecords(OFFICIAL_PROMPT_CATALOG, nextPersonalAssets),
        searchQuery,
      );
      const nextSelectedRecord = selectPreviewAsset(
        nextVisibleRecords,
        selectedAssetId === targetId ? null : selectedAssetId,
      );

      personalAssets = nextPersonalAssets;
      selectedAssetId = nextSelectedRecord?.asset.id ?? null;
      editorMode = 'create';
      formError = '';
      deleteDialogOpen = false;
    } catch (error) {
      formError = error instanceof Error ? error.message : '删除 personal Prompt 失败。';
    } finally {
      deleting = false;
    }
  }
</script>

<svelte:head>
  <title>Prompt Assets</title>
</svelte:head>

<main class="workspace">
  <header class="hero">
    <div class="hero__copy">
      <p class="eyebrow">Prompt Assets</p>
      <h1>在一个 options 工作区里完成官方浏览、统一搜索、全文预览与 personal CRUD</h1>
      <p class="summary">
        官方 catalog 与 personal storage 通过统一 records view model 合并，搜索默认覆盖双源；选中项、预览与表单动作始终保持同步。
      </p>
    </div>

    <div class="hero__stats" aria-label="Prompt asset workspace summary">
      <article class="metric-card">
        <span>Official</span>
        <strong>{officialCount}</strong>
      </article>
      <article class="metric-card metric-card--accent">
        <span>Personal</span>
        <strong>{personalCount}</strong>
      </article>
      <article class="metric-card">
        <span>Preview</span>
        <strong>{visibleSelectionLabel}</strong>
      </article>
    </div>
  </header>

  <section class="workspace__body">
    <aside class="panel sidebar">
      <div class="panel__header">
        <div>
          <p class="panel__eyebrow">Prompt catalog</p>
          <h2>浏览 + 搜索</h2>
        </div>

        <button type="button" class="primary-action" onclick={startCreatingPersonalPrompt}>
          新建个人 Prompt
        </button>
      </div>

      <label class="search-box" for="prompt-assets-search">
        <span>搜索 Prompt 资产</span>
        <div class="search-box__control">
          <input
            id="prompt-assets-search"
            bind:value={searchQuery}
            type="search"
            placeholder="按标题、触发词或标签搜索 official + personal"
          />

          {#if canClearSearch}
            <button type="button" class="ghost-action" onclick={clearSearch}>
              清空搜索
            </button>
          {/if}
        </div>
      </label>

      {#if !ready}
        <article class="state-card state-card--info">
          <h3>正在加载 Prompt Assets…</h3>
          <p>正在读取 official catalog、personal storage 与上次页面状态。</p>
        </article>
      {:else if loadError}
        <article class="state-card state-card--error" role="alert">
          <h3>Prompt Assets 初始化失败</h3>
          <p>{loadError}</p>
        </article>
      {:else if officialGroups.length === 0 && personalGroupedRecords.length === 0}
        <article class="state-card state-card--empty" aria-live="polite">
          <h3>没有找到匹配的 Prompt 资产</h3>
          <p>请尝试其他关键词，或一键清空搜索重新查看全部 official / personal 结果。</p>

          {#if canClearSearch}
            <button type="button" class="primary-action" onclick={clearSearch}>
              清空搜索并恢复全部结果
            </button>
          {/if}
        </article>
      {:else}
        <div class="catalog-list" aria-label="Prompt asset records grouped by pack and level">
          {#if officialGroups.length > 0}
            <section class="catalog-section" aria-labelledby="official-catalog-heading">
              <header class="catalog-section__header">
                <div>
                  <p class="pack-section__eyebrow">Official source</p>
                  <h3 id="official-catalog-heading">官方 Prompt 按 Pack / Level 浏览</h3>
                </div>
                <span class="pack-section__count">
                  {officialGroups.reduce((total, group) => total + group.records.length, 0)} 条结果
                </span>
              </header>

              <AssetGroupList groups={officialGroups} selectedAssetId={activeSelectedId} onSelect={selectRecord} />
            </section>
          {/if}

          {#if personalGroupedRecords.length > 0}
            <section class="catalog-section" aria-labelledby="personal-catalog-heading">
              <header class="catalog-section__header">
                <div>
                  <p class="pack-section__eyebrow">Personal source</p>
                  <h3 id="personal-catalog-heading">个人 Prompt 按 Pack / Level 浏览</h3>
                </div>
                <span class="pack-section__count">
                  {personalGroupedRecords.reduce((total, group) => total + group.total, 0)} 条结果
                </span>
              </header>

              {#each personalGroupedRecords as packSection (packSection.pack)}
                <section class="pack-section" aria-labelledby={`personal-pack-${packSection.pack}`}>
                  <header class="pack-section__header">
                    <div>
                      <p class="pack-section__eyebrow">Pack</p>
                      <h3 id={`personal-pack-${packSection.pack}`}>{packLabels[packSection.pack]}</h3>
                    </div>
                    <span class="pack-section__count">{packSection.total} 条结果</span>
                  </header>

                  {#each packSection.levels as levelSection (levelSection.level)}
                    {#if levelSection.records.length > 0}
                      <section class="level-group" aria-label={`${packLabels[packSection.pack]} ${levelLabels[levelSection.level]}`}>
                        <div class="level-group__header">
                          <h4>{levelLabels[levelSection.level]}</h4>
                          <span>{levelSection.records.length}</span>
                        </div>

                        <div class="asset-list" role="list">
                          {#each levelSection.records as record (record.asset.id)}
                            <button
                              class={[
                                'asset-card',
                                'asset-card--personal',
                                record.asset.id === activeSelectedId && 'asset-card--selected',
                              ]}
                              type="button"
                              aria-pressed={record.asset.id === activeSelectedId}
                              aria-label={`${packLabels[record.asset.pack]} · ${levelLabels[record.asset.level]} · ${record.asset.title}`}
                              onclick={() => selectRecord(record.asset.id)}
                            >
                              <div class="asset-card__topline">
                                <span class="source-badge source-badge--personal">Personal</span>
                                <span class="asset-card__trigger">{record.asset.trigger}</span>
                              </div>

                              <strong class="asset-card__title">{record.asset.title}</strong>
                              <span class="asset-card__description">{record.asset.description}</span>

                              <div class="asset-card__meta">
                                <span>{packLabels[record.asset.pack]}</span>
                                <span>{levelLabels[record.asset.level]}</span>
                                <span>{record.asset.tags.join(' · ')}</span>
                              </div>
                            </button>
                          {/each}
                        </div>
                      </section>
                    {/if}
                  {/each}
                </section>
              {/each}
            </section>
          {/if}
        </div>
      {/if}
    </aside>

    <section class="panel detail">
      <div class="panel__header panel__header--detail">
        <div>
          <p class="panel__eyebrow">Preview + editor</p>
          <h2>预览全文并维护 personal Prompt</h2>
        </div>

        <div class="detail-actions">
          <button type="button" class="ghost-action" onclick={startCreatingPersonalPrompt}>
            新建个人 Prompt
          </button>

          <button
            type="button"
            class="ghost-action"
            onclick={startEditingSelectedPrompt}
            disabled={selectedRecord?.source !== 'personal'}
          >
            编辑当前 Personal Prompt
          </button>

          <button
            type="button"
            class="danger-action"
            onclick={requestDeleteSelectedPrompt}
            disabled={selectedRecord?.source !== 'personal'}
          >
            删除当前 Personal Prompt
          </button>
        </div>
      </div>

      {#if !ready && !loadError}
        <article class="state-card state-card--info">
          <h3>正在准备预览区…</h3>
          <p>数据加载完成后，左侧当前选中资产会自动同步到右侧预览与编辑区。</p>
        </article>
      {:else}
        <AssetPreviewPane record={selectedRecord} />
      {/if}

      <section class="editor-panel" aria-labelledby="personal-editor-title">
        <div class="editor-panel__header">
          <div>
            <p class="panel__eyebrow">Personal workflow</p>
            <h3 id="personal-editor-title">
              {#if isEditingPersonal}
                编辑选中的 personal Prompt
              {:else}
                创建新的 personal Prompt
              {/if}
            </h3>
          </div>

          {#if selectedRecord}
            <span class="editor-panel__selection">当前预览：{selectedRecord.asset.title}</span>
          {/if}
        </div>

        {#if formError}
          <p class="editor-panel__error" role="alert">{formError}</p>
        {/if}

        <PersonalAssetForm
          asset={editorAsset}
          editableSource="personal"
          {submitting}
          onSubmit={submitPersonalPrompt}
          onCancel={cancelEditor}
        />
      </section>
    </section>
  </section>

  <DeleteAssetDialog
    open={deleteDialogOpen}
    assetTitle={selectedRecord?.asset.title ?? ''}
    source={selectedRecord?.source ?? 'personal'}
    busy={deleting}
    onConfirm={confirmDeleteSelectedPrompt}
    onCancel={() => {
      deleteDialogOpen = false;
    }}
  />
</main>
