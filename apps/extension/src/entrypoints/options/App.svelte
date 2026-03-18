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
    applyBackupSnapshot,
    buildBackupImportSuccessSummary,
    buildBackupPayload,
    createBackupFilename,
    validateBackupPayload,
    type BackupIssue,
    type BackupImportSuccessSummary,
  } from '../../features/prompt-assets/backup';
  import {
    createPersonalPrompt,
    deletePersonalPrompt,
    updatePromptForWorkspace,
    type PersonalPromptDraft,
  } from '../../features/prompt-assets/commands';
  import { OFFICIAL_PROMPT_CATALOG } from '../../features/prompt-assets/official-catalog';
  import {
    buildAssetRecords,
    groupOfficialAssets,
    selectPreviewAsset,
  } from '../../features/prompt-assets/selectors';
  import { searchAssets } from '../../features/prompt-assets/search';
  import {
    personalPromptAssets,
    promptAssetsUiState,
    promptLaunchVersionPrefs,
    ownershipNoticeState,
  } from '../../features/prompt-assets/storage';
  import type { TriggerConflict } from '../../features/prompt-assets/trigger-conflicts';
  import { resolvePreferredVersion, resolvePromptIdentity } from '../../features/prompt-assets/versioning';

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

  interface TriggerConflictPanelState {
    conflicts: TriggerConflict[];
    guidance: string[];
  }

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
  let ownershipNotice = $state('');
  let triggerConflictPanel = $state<TriggerConflictPanelState | null>(null);
  let triggerSaving = $state(false);
  let aliasesSaving = $state(false);
  let triggerSaved = $state(false);
  let aliasesSaved = $state(false);
  let triggerFieldError = $state('');
  let aliasesFieldError = $state('');
  let launchVersionPrefs = $state<Record<string, 'official' | 'my-copy'>>({});
  let shownNoticeState = $state<Record<string, Record<string, string>>>({});
  let triggerBlurToken = 0;
  let aliasesBlurToken = 0;
  let backupImporting = $state(false);
  let backupExporting = $state(false);
  let backupIssues = $state<BackupIssue[]>([]);
  let backupBlockMessage = $state('');
  let backupImportSuccessSummary = $state<BackupImportSuccessSummary | null>(null);

  const allRecords = $derived(buildAssetRecords(OFFICIAL_PROMPT_CATALOG, personalAssets));
  const filteredRecords = $derived(searchAssets(allRecords, searchQuery));
  const officialGroups = $derived(groupOfficialAssets(filteredRecords));
  const personalGroupedRecords = $derived(groupPersonalRecords(filteredRecords));
  const selectedRecord = $derived(selectPreviewAsset(filteredRecords, selectedAssetId));
  const activeSelectedId = $derived(selectedRecord?.asset.id ?? null);
  const personalCount = $derived(allRecords.filter((record) => record.source === 'personal').length);
  const officialCount = OFFICIAL_PROMPT_CATALOG.length;
  const canClearSearch = $derived(searchQuery.trim().length > 0);
  const editorAsset = $derived(editorMode === 'edit' && selectedRecord ? selectedRecord.asset : null);
  const isEditingPersonal = $derived(
    editorMode === 'edit' && selectedRecord?.source === 'personal',
  );
  const isEditingOfficial = $derived(
    editorMode === 'edit' && selectedRecord?.source === 'official',
  );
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
        const [storedPersonalAssets, storedUiState, storedLaunchVersionPrefs, storedNoticeState] = await Promise.all([
          personalPromptAssets.getValue(),
          promptAssetsUiState.getValue(),
          promptLaunchVersionPrefs.getValue(),
          ownershipNoticeState.getValue(),
        ]);

        if (disposed) {
          return;
        }

        personalAssets = [...storedPersonalAssets];
        searchQuery = storedUiState.searchQuery;
        selectedAssetId = storedUiState.selectedAssetId;
        launchVersionPrefs = storedLaunchVersionPrefs;
        shownNoticeState = storedNoticeState;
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

  async function reloadWorkspaceState(): Promise<void> {
    const [storedPersonalAssets, storedLaunchVersionPrefs] = await Promise.all([
      personalPromptAssets.getValue(),
      promptLaunchVersionPrefs.getValue(),
    ]);

    personalAssets = [...storedPersonalAssets];
    launchVersionPrefs = storedLaunchVersionPrefs;
  }

  async function handleBackupExport(): Promise<void> {
    backupExporting = true;
    backupIssues = [];
    backupBlockMessage = '';
    backupImportSuccessSummary = null;

    try {
      const payload = buildBackupPayload({
        appVersion: import.meta.env.WXT_PUBLIC_APP_VERSION ?? 'dev',
        personalPromptAssets: [...personalAssets],
        promptLaunchVersionPrefs: { ...launchVersionPrefs },
      });
      const backupJson = JSON.stringify(payload, null, 2);
      const blob = new Blob([backupJson], { type: 'application/json;charset=utf-8' });
      const objectUrl = URL.createObjectURL(blob);
      const filename = createBackupFilename();
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = filename;
      anchor.click();
      URL.revokeObjectURL(objectUrl);
    } finally {
      backupExporting = false;
    }
  }

  async function handleBackupImportSelection(event: Event): Promise<void> {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }

    const file = input.files?.[0];
    if (!file) {
      return;
    }

    backupImporting = true;
    backupIssues = [];
    backupBlockMessage = '';
    backupImportSuccessSummary = null;

    try {
      const raw = await file.text();
      const validation = validateBackupPayload(raw);

      if (!validation.ok) {
        backupIssues = validation.issues;
        backupBlockMessage = '导入已阻止，未写入本地数据';
        return;
      }

      const result = await applyBackupSnapshot(raw);
      if (!result.ok) {
        backupIssues = result.issues;
        backupBlockMessage = '导入已阻止，未写入本地数据';
        return;
      }

      await reloadWorkspaceState();
      backupImportSuccessSummary = buildBackupImportSuccessSummary({
        snapshot: result.snapshot,
        corrections: result.corrections,
      });
    } catch (error) {
      backupIssues = [
        {
          code: 'BACKUP_IMPORT_READ_FAILED',
          path: '$',
          message: error instanceof Error ? error.message : '读取备份文件失败。',
          guidance: '请确认文件可访问且编码为 UTF-8。',
        },
      ];
      backupBlockMessage = '导入已阻止，未写入本地数据';
    } finally {
      backupImporting = false;
      input.value = '';
    }
  }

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
    ownershipNotice = '';
    triggerConflictPanel = null;
    triggerSaved = false;
    aliasesSaved = false;
    triggerFieldError = '';
    aliasesFieldError = '';
    triggerBlurToken += 1;
    aliasesBlurToken += 1;
    editorMode = nextRecord?.source === 'personal' ? 'edit' : 'create';
  }

  function startCreatingPersonalPrompt(): void {
    formError = '';
    ownershipNotice = '';
    triggerConflictPanel = null;
    triggerSaved = false;
    aliasesSaved = false;
    triggerFieldError = '';
    aliasesFieldError = '';
    triggerBlurToken += 1;
    aliasesBlurToken += 1;
    editorMode = 'create';
  }

  function startEditingSelectedPrompt(): void {
    if (!selectedRecord) {
      return;
    }

    formError = '';
    ownershipNotice = '';
    triggerConflictPanel = null;
    triggerSaved = false;
    aliasesSaved = false;
    triggerFieldError = '';
    aliasesFieldError = '';
    editorMode = 'edit';
  }

  function clearSearch(): void {
    searchQuery = '';
    formError = '';
    ownershipNotice = '';
    triggerConflictPanel = null;
  }

  function cancelEditor(): void {
    formError = '';
    ownershipNotice = '';
    triggerConflictPanel = null;
    triggerSaved = false;
    aliasesSaved = false;
    triggerFieldError = '';
    aliasesFieldError = '';
    triggerBlurToken += 1;
    aliasesBlurToken += 1;
    editorMode = selectedRecord?.source === 'personal' ? 'edit' : 'create';
  }

  function parseSaveError(error: unknown): {
    message: string;
    isConflict: boolean;
    conflicts: TriggerConflict[];
    guidance: string[];
  } {
    if (
      error &&
      typeof error === 'object' &&
      'code' in error &&
      (error as { code?: unknown }).code === 'TRIGGER_CONFLICT'
    ) {
      const conflictError = error as {
        message?: string;
        conflicts?: TriggerConflict[];
        guidance?: string[];
      };

      return {
        message: conflictError.message ?? '触发词或 alias 与现有 Prompt 冲突。',
        isConflict: true,
        conflicts: conflictError.conflicts ?? [],
        guidance: conflictError.guidance ?? [],
      };
    }

    return {
      message: error instanceof Error ? error.message : '保存 personal Prompt 失败。',
      isConflict: false,
      conflicts: [],
      guidance: [],
    };
  }

  function applyWorkspaceUpdateResult(result: Awaited<ReturnType<typeof updatePromptForWorkspace>>): void {
    const existed = personalAssets.some((asset) => asset.id === result.asset.id);
    personalAssets = existed
      ? personalAssets.map((asset) => (asset.id === result.asset.id ? result.asset : asset))
      : [...personalAssets, result.asset];
    selectedAssetId = result.editedId;
    editorMode = 'edit';

    if (result.forkedFromOfficial) {
      ownershipNotice = '已创建 My Copy，Official 不受影响。后续编辑将持续作用于该 My Copy。';
    }
  }

  async function applyFieldUpdate(changes: Partial<PersonalPromptDraft>): Promise<void> {
    if (!(editorMode === 'edit' && selectedRecord)) {
      return;
    }

    const result = await updatePromptForWorkspace({
      id: selectedRecord.asset.id,
      source: selectedRecord.source,
      changes,
    });

    applyWorkspaceUpdateResult(result);
  }

  async function waitDebounce(delayMs: number): Promise<void> {
    await new Promise((resolve) => {
      setTimeout(resolve, delayMs);
    });
  }

  async function handleTriggerBlurSave(nextTrigger: string): Promise<void> {
    if (!(editorMode === 'edit' && selectedRecord)) {
      return;
    }

    const currentToken = ++triggerBlurToken;
    triggerSaving = true;
    triggerSaved = false;
    triggerFieldError = '';

    await waitDebounce(350);

    if (currentToken !== triggerBlurToken) {
      return;
    }

    try {
      await applyFieldUpdate({ trigger: nextTrigger });
      triggerConflictPanel = null;
      triggerSaved = true;
      ownershipNotice = '主触发词已保存';
    } catch (error) {
      const parsed = parseSaveError(error);
      triggerFieldError = parsed.message;
      triggerSaved = false;
      if (parsed.isConflict) {
        triggerConflictPanel = {
          conflicts: parsed.conflicts,
          guidance: parsed.guidance,
        };
      }
    } finally {
      if (currentToken === triggerBlurToken) {
        triggerSaving = false;
      }
    }
  }

  async function handleAliasesBlurSave(nextAliases: string[]): Promise<void> {
    if (!(editorMode === 'edit' && selectedRecord)) {
      return;
    }

    const currentToken = ++aliasesBlurToken;
    aliasesSaving = true;
    aliasesSaved = false;
    aliasesFieldError = '';

    await waitDebounce(350);

    if (currentToken !== aliasesBlurToken) {
      return;
    }

    try {
      await applyFieldUpdate({ aliases: nextAliases });
      triggerConflictPanel = null;
      aliasesSaved = true;
      ownershipNotice = 'Alias 已保存';
    } catch (error) {
      const parsed = parseSaveError(error);
      aliasesFieldError = parsed.message;
      aliasesSaved = false;
      if (parsed.isConflict) {
        triggerConflictPanel = {
          conflicts: parsed.conflicts,
          guidance: parsed.guidance,
        };
      }
    } finally {
      if (currentToken === aliasesBlurToken) {
        aliasesSaving = false;
      }
    }
  }

  function isCurrentLaunchVersion(record: PromptAssetRecord): boolean {
    const identity = resolvePromptIdentity(record.asset);
    const preferredVersion = resolvePreferredVersion(identity, launchVersionPrefs);

    if (preferredVersion === 'my-copy') {
      const hasMyCopy = personalAssets.some((asset) => resolvePromptIdentity(asset) === identity);
      if (hasMyCopy) {
        return record.source === 'personal' && resolvePromptIdentity(record.asset) === identity;
      }
    }

    return record.source === 'official' && resolvePromptIdentity(record.asset) === identity;
  }

  function resolveLaunchVersionValue(record: PromptAssetRecord | null): 'official' | 'my-copy' {
    if (!record) {
      return 'official';
    }

    const identity = resolvePromptIdentity(record.asset);
    const preferredVersion = resolvePreferredVersion(identity, launchVersionPrefs);
    const hasMyCopy = personalAssets.some((asset) => resolvePromptIdentity(asset) === identity);

    if (preferredVersion === 'my-copy' && hasMyCopy) {
      return 'my-copy';
    }

    return 'official';
  }

  async function applyLaunchVersionPreference(nextVersion: 'official' | 'my-copy'): Promise<void> {
    if (!selectedRecord) {
      return;
    }

    const identity = resolvePromptIdentity(selectedRecord.asset);
    const hasMyCopy = personalAssets.some((asset) => resolvePromptIdentity(asset) === identity);

    if (nextVersion === 'my-copy' && !hasMyCopy) {
      ownershipNotice = '当前 Prompt 还没有 My Copy，默认版本已保持 Official。';
      return;
    }

    ownershipNotice = '';
    const nextPrefs = {
      ...launchVersionPrefs,
      [identity]: nextVersion,
    };

    launchVersionPrefs = nextPrefs;
    await promptLaunchVersionPrefs.setValue(nextPrefs);
  }

  function shouldShowOfficialUpdatedHint(record: PromptAssetRecord | null): boolean {
    if (!record) {
      return false;
    }

    const identity = resolvePromptIdentity(record.asset);
    const launchVersion = resolveLaunchVersionValue(record);
    if (launchVersion !== 'my-copy') {
      return false;
    }

    const hasMyCopy = personalAssets.some((asset) => resolvePromptIdentity(asset) === identity);
    if (!hasMyCopy) {
      return false;
    }

    const official = OFFICIAL_PROMPT_CATALOG.find((asset) => resolvePromptIdentity(asset) === identity);
    if (!official) {
      return false;
    }

    const noticeAt = shownNoticeState[identity]?.['official-updated-while-my-copy-active'];
    if (noticeAt === official.updatedAt) {
      return false;
    }

    return true;
  }

  async function markOfficialUpdateHintShown(record: PromptAssetRecord | null): Promise<void> {
    if (!record) {
      return;
    }

    const identity = resolvePromptIdentity(record.asset);
    const official = OFFICIAL_PROMPT_CATALOG.find((asset) => resolvePromptIdentity(asset) === identity);
    if (!official) {
      return;
    }

    const prevByIdentity = shownNoticeState[identity] ?? {};
    if (prevByIdentity['official-updated-while-my-copy-active'] === official.updatedAt) {
      return;
    }

    const nextState = {
      ...shownNoticeState,
      [identity]: {
        ...prevByIdentity,
        'official-updated-while-my-copy-active': official.updatedAt,
      },
    };

    shownNoticeState = nextState;
    await ownershipNoticeState.setValue(nextState);
  }

  function jumpToOfficialPreview(record: PromptAssetRecord | null): void {
    if (!record) {
      return;
    }

    const identity = resolvePromptIdentity(record.asset);
    const official = filteredRecords.find(
      (item) => item.source === 'official' && resolvePromptIdentity(item.asset) === identity,
    );

    if (!official) {
      return;
    }

    selectedAssetId = official.asset.id;
  }

  async function submitPersonalPrompt(payload: PersonalPromptDraft): Promise<void> {
    formError = '';
    ownershipNotice = '';
    triggerConflictPanel = null;
    triggerFieldError = '';
    aliasesFieldError = '';
    submitting = true;

    try {
      if (editorMode === 'edit' && selectedRecord) {
        const {
          trigger: _trigger,
          aliases: _aliases,
          ...nonTriggerChanges
        } = payload;

        const result = await updatePromptForWorkspace({
          id: selectedRecord.asset.id,
          source: selectedRecord.source,
          changes: nonTriggerChanges,
        });
        applyWorkspaceUpdateResult(result);
      } else {
        const createdAsset = await createPersonalPrompt(payload);
        personalAssets = [...personalAssets, createdAsset];
        selectedAssetId = createdAsset.id;
        editorMode = 'edit';
      }
    } catch (error) {
      const parsed = parseSaveError(error);
      formError = parsed.message;

      if (parsed.isConflict) {
        triggerConflictPanel = {
          conflicts: parsed.conflicts,
          guidance: parsed.guidance,
        };
      }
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

              <AssetGroupList
                groups={officialGroups}
                selectedAssetId={activeSelectedId}
                onSelect={selectRecord}
                isCurrentLaunchVersion={isCurrentLaunchVersion}
              />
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
                                {#if isCurrentLaunchVersion(record)}
                                  <span class="source-badge source-badge--active">当前生效</span>
                                {/if}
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
            disabled={!selectedRecord}
          >
            编辑当前 Prompt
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
        {#if selectedRecord}
          <section class="launch-version-panel" aria-label="默认启动版本设置">
            <div>
              <p class="panel__eyebrow">Default launch version</p>
              <h3>为当前 Prompt 设置默认注入版本</h3>
            </div>

            <div class="launch-version-panel__actions">
              <button
                type="button"
                class={resolveLaunchVersionValue(selectedRecord) === 'official' ? 'version-toggle version-toggle--active' : 'version-toggle'}
                onclick={() => applyLaunchVersionPreference('official')}
              >
                Official
              </button>
              <button
                type="button"
                class={resolveLaunchVersionValue(selectedRecord) === 'my-copy' ? 'version-toggle version-toggle--active' : 'version-toggle'}
                onclick={() => applyLaunchVersionPreference('my-copy')}
                disabled={!personalAssets.some((asset) => resolvePromptIdentity(asset) === resolvePromptIdentity(selectedRecord.asset))}
              >
                My Copy
              </button>
            </div>
          </section>

          {#if shouldShowOfficialUpdatedHint(selectedRecord)}
            <section class="official-update-hint" role="status" aria-live="polite">
              <p>该 Prompt 的 Official 版本已更新，你的 My Copy 保持不变。</p>
              <div>
                <button type="button" class="ghost-action" onclick={() => jumpToOfficialPreview(selectedRecord)}>
                  查看 Official 变化入口
                </button>
                <button type="button" class="ghost-action" onclick={() => markOfficialUpdateHintShown(selectedRecord)}>
                  知道了
                </button>
              </div>
            </section>
          {/if}
        {/if}

        <AssetPreviewPane
          record={selectedRecord}
          editingSource={editorMode === 'edit' ? selectedRecord?.source ?? null : null}
          currentLaunchSource={selectedRecord && isCurrentLaunchVersion(selectedRecord) ? selectedRecord.source : null}
          triggerConflicts={triggerConflictPanel?.conflicts ?? []}
          conflictGuidance={triggerConflictPanel?.guidance ?? []}
        />
      {/if}

      <section class="editor-panel" aria-labelledby="personal-editor-title">
        <div class="editor-panel__header">
          <div>
            <p class="panel__eyebrow">Personal workflow</p>
            <h3 id="personal-editor-title">
              {#if isEditingOfficial}
                编辑 Official（将自动创建 My Copy）
              {:else if isEditingPersonal}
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

        {#if ownershipNotice}
          <p class="editor-panel__notice" role="status">{ownershipNotice}</p>
        {/if}

        <PersonalAssetForm
          asset={editorAsset}
          editableSource="personal"
          {submitting}
          {triggerSaving}
          {aliasesSaving}
          {triggerSaved}
          {aliasesSaved}
          triggerError={triggerFieldError}
          aliasesError={aliasesFieldError}
          onTriggerBlur={handleTriggerBlurSave}
          onAliasesBlur={handleAliasesBlurSave}
          onSubmit={submitPersonalPrompt}
          onCancel={cancelEditor}
        />
      </section>
    </section>
  </section>

  <section class="panel backup-panel" aria-label="Backup & Recovery">
    <div class="panel__header panel__header--detail">
      <div>
        <p class="panel__eyebrow">Backup &amp; Recovery</p>
        <h2>导出本地备份并导入恢复 personal 资产</h2>
      </div>
    </div>

    <div class="backup-panel__actions">
      <button type="button" class="primary-action" onclick={handleBackupExport} disabled={backupExporting || backupImporting}>
        {backupExporting ? '正在导出…' : '导出备份'}
      </button>

      <label class="ghost-action backup-panel__import-label" aria-label="导入备份">
        <input
          type="file"
          accept="application/json,.json"
          onchange={handleBackupImportSelection}
          disabled={backupExporting || backupImporting}
        />
        {backupImporting ? '正在导入…' : '导入备份'}
      </label>
    </div>

    {#if backupBlockMessage}
      <article class="state-card state-card--error" role="alert">
        <h3>{backupBlockMessage}</h3>
      </article>
    {/if}

    {#if backupIssues.length > 0}
      <section class="preview-pane__conflicts" role="alert" aria-label="备份导入问题清单">
        <h3>导入问题清单</h3>
        <ul>
          {#each backupIssues as issue (`${issue.code}-${issue.path}`)}
            <li>
              <strong>{issue.path}</strong>
              <div>{issue.message}</div>
              <div>修复建议：{issue.guidance}</div>
            </li>
          {/each}
        </ul>
      </section>
    {/if}

    {#if backupImportSuccessSummary}
      <article class="state-card state-card--info" role="status" aria-live="polite">
        <h3>备份导入成功</h3>
        <ul>
          <li>restoredAssetsCount: {backupImportSuccessSummary.restoredAssetsCount}</li>
          <li>restoredPrefsCount: {backupImportSuccessSummary.restoredPrefsCount}</li>
          <li>correctedPrefsCount: {backupImportSuccessSummary.correctedPrefsCount}</li>
        </ul>
      </article>
    {/if}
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
