<script lang="ts">
  import { PROMPT_LEVELS, PROMPT_PACKS, type PromptPack } from '@mr-cue/shared';

  const packLabels: Record<PromptPack, string> = {
    understand: 'Understand',
    design: 'Design',
    diagnose: 'Diagnose',
    refine: 'Refine',
  };

  const shellRows = [1, 2, 3];
</script>

<svelte:head>
  <title>Prompt Assets</title>
</svelte:head>

<main class="workspace">
  <header class="hero">
    <div>
      <p class="eyebrow">Prompt Assets</p>
      <h1>官方与个人 Prompt 资产的独立工作区</h1>
      <p class="summary">
        这里会承载后续的浏览、预览、搜索与个人资产维护流程，不再把长流程耦合到 popup 或页面内 launcher。
      </p>
    </div>
    <div class="hero__status">
      <span class="status-badge">Options Page Shell</span>
      <span class="status-note">Ready for catalog + CRUD wiring</span>
    </div>
  </header>

  <section class="workspace__body">
    <aside class="panel sidebar">
      <div class="panel__header">
        <div>
          <p class="panel__eyebrow">Left rail</p>
          <h2>列表 / 搜索 / 分组</h2>
        </div>
        <span class="pill">Loading shell</span>
      </div>

      <div class="search-shell">Search by title, trigger, or tags</div>

      {#each PROMPT_PACKS as pack (pack)}
        <section class="pack-group">
          <header class="pack-group__header">
            <h3>{packLabels[pack]}</h3>
            <span>{PROMPT_LEVELS.length} levels</span>
          </header>

          <div class="level-chips" aria-label={`${packLabels[pack]} levels`}>
            {#each PROMPT_LEVELS as level (level)}
              <span class="chip">{level}</span>
            {/each}
          </div>

          <ul class="skeleton-list" aria-label={`${packLabels[pack]} placeholders`}>
            {#each shellRows as row (row)}
              <li class="skeleton-row">
                <span class="skeleton-row__title"></span>
                <span class="skeleton-row__meta"></span>
              </li>
            {/each}
          </ul>
        </section>
      {/each}
    </aside>

    <section class="panel detail">
      <div class="panel__header">
        <div>
          <p class="panel__eyebrow">Right rail</p>
          <h2>详情 / 预览 / 编辑</h2>
        </div>
        <span class="pill pill--secondary">Empty shell</span>
      </div>

      <article class="state-card state-card--loading">
        <h3>Loading experience placeholder</h3>
        <p>
          后续这里会显示选中 Prompt 的全文、触发词、标签、来源信息，以及编辑或复制动作。
        </p>
        <div class="content-skeleton">
          <span></span>
          <span></span>
          <span></span>
        </div>
      </article>

      <article class="state-card state-card--empty">
        <h3>Empty selection placeholder</h3>
        <p>
          当用户尚未选中资产、搜索无结果，或个人资产列表为空时，将在这里展示空态提示与下一步动作。
        </p>
        <ul>
          <li>承接官方 Prompt 预览与元信息展示</li>
          <li>承接个人 Prompt 创建 / 编辑 / 删除流程</li>
          <li>承接跨来源搜索后的结果详情</li>
        </ul>
      </article>
    </section>
  </section>
</main>
