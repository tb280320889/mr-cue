<script lang="ts">
  import type { PromptSource } from '@mr-cue/shared';

  interface Props {
    open: boolean;
    assetTitle: string;
    source?: PromptSource;
    busy?: boolean;
    onConfirm: () => void | Promise<void>;
    onCancel: () => void;
  }

  let {
    open,
    assetTitle,
    source = 'personal',
    busy = false,
    onConfirm,
    onCancel,
  }: Props = $props();

  const isReadonlySource = $derived(source === 'official');
</script>

{#if open}
  <div class="dialog-backdrop" aria-hidden="true"></div>
  <div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-asset-title">
    <p class="dialog__eyebrow">Delete personal asset</p>
    <h3 id="delete-asset-title">确认删除 “{assetTitle}” 吗？</h3>

    {#if isReadonlySource}
      <p class="dialog__warning">Official Prompt 只读，不允许删除。请仅对 personal 资产打开删除流程。</p>
    {:else}
      <p class="dialog__body">
        删除后该 personal Prompt 会从本地资产库移除。此操作不会影响 official catalog，也不会隐式创建 My Copy。
      </p>
    {/if}

    <footer class="dialog__actions">
      <button type="button" class="ghost" onclick={onCancel} disabled={busy}>
        取消
      </button>
      <button type="button" class="danger" onclick={() => onConfirm()} disabled={busy || isReadonlySource}>
        {busy ? '删除中…' : '确认删除'}
      </button>
    </footer>
  </div>
{/if}

<style>
  .dialog-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(2, 6, 23, 0.72);
  }

  .dialog {
    position: fixed;
    top: 50%;
    left: 50%;
    z-index: 1;
    width: min(420px, calc(100vw - 32px));
    padding: 20px;
    transform: translate(-50%, -50%);
    border: 1px solid rgba(248, 113, 113, 0.2);
    border-radius: 20px;
    background: #0f172a;
    color: #e2e8f0;
    box-shadow: 0 24px 60px rgba(2, 6, 23, 0.45);
  }

  .dialog__eyebrow {
    margin: 0 0 8px;
    color: #fca5a5;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .dialog h3,
  .dialog__body,
  .dialog__warning {
    margin: 0;
  }

  .dialog__body,
  .dialog__warning {
    margin-top: 12px;
    color: #cbd5e1;
  }

  .dialog__warning {
    color: #fecaca;
  }

  .dialog__actions {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    margin-top: 20px;
  }

  button {
    min-height: 40px;
    padding: 0 16px;
    border-radius: 12px;
    border: 1px solid rgba(148, 163, 184, 0.22);
    background: rgba(30, 41, 59, 0.8);
    color: inherit;
    font: inherit;
    cursor: pointer;
  }

  button:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }

  .danger {
    border-color: rgba(248, 113, 113, 0.35);
    background: linear-gradient(135deg, rgba(185, 28, 28, 0.88), rgba(220, 38, 38, 0.92));
  }
 </style>
