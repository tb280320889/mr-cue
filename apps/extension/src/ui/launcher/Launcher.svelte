<script lang="ts">
  import { onMount, tick } from 'svelte';

  import type { InjectionTrigger } from '../../core/inject/types';
  import { shouldSyncScrollPosition } from './scroll-guard';
  import { LAUNCHER_RETRY_ACTION_LABEL } from './messages';
  import { launcherStore } from './store';

  interface LauncherPromptItem {
    id: string;
    identity: string;
    title: string;
    sourceLabel?: string;
  }

  interface Props {
    prompts?: LauncherPromptItem[];
    onInject: (prompt: LauncherPromptItem, trigger?: InjectionTrigger) => void | Promise<void>;
    onRequestClose: () => void;
  }

  let { prompts = [], onInject, onRequestClose }: Props = $props();

  const activePrompt = $derived(prompts.find((item) => item.id === $launcherStore.selectedPromptId) ?? null);
  const filteredPrompts = $derived.by(() =>
    prompts.filter((item) => {
      const normalized = $launcherStore.searchQuery.trim().toLowerCase();
      if (!normalized) {
        return true;
      }
      return item.title.toLowerCase().includes(normalized);
    })
  );

  onMount(() => {
    const unsubscribe = launcherStore.subscribe((state) => {
      if (!state.isOpen) {
        return;
      }

      tick().then(() => {
        const listEl = document.querySelector<HTMLDivElement>('.launcher__list');
        if (listEl && shouldSyncScrollPosition(listEl.scrollTop, state.listScrollOffset)) {
          listEl.scrollTop = state.listScrollOffset;
        }
      });
    });

    if (!$launcherStore.selectedPromptId && prompts.length > 0) {
      launcherStore.setSelectedPromptId(prompts[0].id);
    }

    return unsubscribe;
  });

  function handleSelectPrompt(promptId: string): void {
    launcherStore.setSelectedPromptId(promptId);
  }

  function handleInject(trigger: InjectionTrigger = 'initial'): void {
    if (activePrompt) {
      onInject(activePrompt, trigger);
    }
  }
</script>

{#if $launcherStore.isOpen}
  <div class="launcher" role="dialog" aria-label="Prompt Launcher" aria-modal="true">
    <header class="launcher__header">
      <strong>Prompt Launcher</strong>
      <button class="launcher__close" type="button" onclick={onRequestClose}>Esc</button>
    </header>

    <input
      class="launcher__search"
      type="text"
      placeholder="搜索 Prompt"
      value={$launcherStore.searchQuery}
      oninput={(event) => launcherStore.setSearchQuery((event.currentTarget as HTMLInputElement).value)}
    />

    <div
      class="launcher__list"
      onscroll={(event) => launcherStore.setListScrollOffset((event.currentTarget as HTMLDivElement).scrollTop)}
    >
      {#if filteredPrompts.length === 0}
        <p class="launcher__empty">未找到匹配 Prompt。</p>
      {:else}
        {#each filteredPrompts as item (item.id)}
          <button
            class:selected={item.id === $launcherStore.selectedPromptId}
            class="launcher__item"
            type="button"
            onclick={() => handleSelectPrompt(item.id)}
          >
              {item.title}
              {#if item.sourceLabel}
                <span class="launcher__item-meta">{item.sourceLabel}</span>
              {/if}
            </button>
          {/each}
      {/if}
    </div>

    {#if $launcherStore.inlineError}
      <div class="launcher__error" role="alert">
        <p>{$launcherStore.inlineError}</p>
        {#if $launcherStore.canManualRetry}
          <button type="button" class="launcher__retry" onclick={() => handleInject('manual')}>
            {LAUNCHER_RETRY_ACTION_LABEL}
          </button>
        {/if}
      </div>
    {/if}

    <footer class="launcher__actions">
      <button type="button" class="launcher__inject" onclick={() => handleInject('initial')} disabled={!activePrompt}>
        一键注入
      </button>
    </footer>
  </div>
{/if}

{#if $launcherStore.notices.length > 0}
  <section class="launcher__notices" aria-label="版本提示">
    {#each $launcherStore.notices as notice (notice.key)}
      <div class="launcher__notice" role="status">
        <span>{notice.message}</span>
        <button type="button" class="launcher__notice-close" onclick={() => launcherStore.removeNotice(notice.key)}>
          关闭
        </button>
      </div>
    {/each}
  </section>
{/if}

{#if $launcherStore.toast.visible}
  <div class="launcher__toast" data-kind={$launcherStore.toast.kind} role="status">
    {$launcherStore.toast.message}
  </div>
{/if}

<style>
  .launcher {
    position: fixed;
    top: 20px;
    right: 20px;
    z-index: 2147483647;
    width: 320px;
    background: #111827;
    color: #f9fafb;
    border: 1px solid #374151;
    border-radius: 10px;
    padding: 12px;
    display: grid;
    gap: 10px;
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.35);
    font-size: 13px;
  }
  .launcher__header,
  .launcher__actions {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .launcher__search,
  .launcher__inject,
  .launcher__item,
  .launcher__close,
  .launcher__retry {
    border-radius: 8px;
    border: 1px solid #4b5563;
    background: #1f2937;
    color: inherit;
    padding: 8px;
  }
  .launcher__item.selected,
  .launcher__inject {
    border-color: #22c55e;
  }
  .launcher__item-meta {
    margin-left: 6px;
    color: #9ca3af;
    font-size: 11px;
  }
  .launcher__list {
    max-height: 160px;
    overflow: auto;
    display: grid;
    gap: 6px;
  }
  .launcher__error {
    border: 1px solid #f97316;
    background: rgba(249, 115, 22, 0.1);
    border-radius: 8px;
    padding: 8px;
    display: grid;
    gap: 6px;
  }
  .launcher__notices {
    display: grid;
    gap: 6px;
  }
  .launcher__notice {
    border: 1px solid #38bdf8;
    background: rgba(14, 116, 144, 0.18);
    border-radius: 8px;
    padding: 8px;
    display: flex;
    justify-content: space-between;
    gap: 8px;
    align-items: center;
  }
  .launcher__notice-close {
    border-radius: 6px;
    border: 1px solid #4b5563;
    background: #111827;
    color: inherit;
    padding: 4px 8px;
    font-size: 12px;
  }
  .launcher__toast {
    border-radius: 8px;
    padding: 8px;
    border: 1px solid #334155;
    background: #0f172a;
  }
  .launcher__toast[data-kind='success'] {
    border-color: #22c55e;
  }
  .launcher__toast[data-kind='error'] {
    border-color: #ef4444;
  }
  .launcher__empty {
    color: #9ca3af;
    margin: 0;
  }
</style>
