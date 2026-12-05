<script lang="ts">
  import { app } from '../state.svelte'
</script>

<header class="bar">
  <div class="brand">
    <span class="seal">典</span>
    <div class="titles">
      <span class="name">{app.lib?.name ?? '典籍检索'}</span>
      <span class="sub">
        {#if app.lib}
          {app.lib.books.length} 种 · {app.lib.pages.length} 页 · 本地
        {:else}
          本地全文检索 · 不上传
        {/if}
      </span>
    </div>
  </div>

  <div class="acts">
    {#if app.lib}
      <button class="act" title="抽认卡（空格翻面，1-4 评价）" onclick={() => (app.modal = 'cards')}>
        <svg viewBox="0 0 16 16"><rect x="2" y="4" width="10" height="9" rx="1.2" /><path d="M5 2h9v9" /></svg>
        <span>温习</span>
      </button>
      <button class="act" title="术语表" onclick={() => (app.modal = 'terms')}>
        <svg viewBox="0 0 16 16"><path d="M3 2.5h7l3 3V13a.5.5 0 0 1-.5.5H3.5A.5.5 0 0 1 3 13z" /><path d="M6 7h5M6 9.6h5" /></svg>
        <span>术语</span>
      </button>
    {/if}
    <span class="div"></span>
    <button class="icon" title="明暗主题" onclick={() => (app.light = !app.light)}>
      {#if app.light}
        <svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="3.2" /><path d="M8 1.5v1.8M8 12.7v1.8M1.5 8h1.8M12.7 8h1.8M3.4 3.4l1.3 1.3M11.3 11.3l1.3 1.3M12.6 3.4l-1.3 1.3M4.7 11.3l-1.3 1.3" /></svg>
      {:else}
        <svg viewBox="0 0 16 16"><path d="M13 9.6A5.6 5.6 0 0 1 6.4 3a5.6 5.6 0 1 0 6.6 6.6z" /></svg>
      {/if}
    </button>
    <button class="icon" title="使用说明" onclick={() => (app.modal = 'help')}>
      <svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="5.8" /><path d="M6.4 6.2a1.7 1.7 0 1 1 2.4 1.5c-.5.3-.8.7-.8 1.2v.3" /><circle cx="8" cy="11.3" r=".7" fill="currentColor" stroke="none" /></svg>
    </button>
  </div>
</header>

<style>
  .bar {
    height: var(--topbar-h);
    flex: none;
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 0 16px 0 14px;
    background: var(--bg-2);
    border-bottom: 1px solid var(--line);
    box-shadow: 0 1px 0 rgba(205, 174, 116, 0.12);
    user-select: none;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }
  /* 印章式标识：这是这套工具自己的记号 */
  .seal {
    flex: none;
    width: 28px;
    height: 28px;
    display: grid;
    place-items: center;
    border: 1.5px solid var(--accent-dim);
    border-radius: 4px;
    font-family: var(--font-doc);
    font-size: 16px;
    font-weight: 600;
    color: var(--accent);
    background: linear-gradient(180deg, rgba(205, 174, 116, 0.08), transparent);
  }
  .titles {
    display: flex;
    flex-direction: column;
    min-width: 0;
    line-height: 1.35;
  }
  .name {
    font-size: 13px;
    color: var(--fg);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    letter-spacing: 0.02em;
  }
  .sub {
    font-size: 10.5px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
  .acts {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 2px;
  }
  .act {
    display: flex;
    align-items: center;
    gap: 5px;
    height: 28px;
    padding: 0 9px;
    border-radius: 5px;
    font-size: 12px;
    color: var(--fg-dim);
  }
  .act:hover {
    background: var(--bg-hover);
    color: var(--fg);
  }
  .act svg,
  .icon svg {
    width: 15px;
    height: 15px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .act span {
    letter-spacing: 0.04em;
  }
  .div {
    width: 1px;
    height: 16px;
    background: var(--line);
    margin: 0 6px;
  }
  .icon {
    width: 28px;
    height: 28px;
    display: grid;
    place-items: center;
    border-radius: 5px;
    color: var(--fg-faint);
  }
  .icon:hover {
    background: var(--bg-hover);
    color: var(--fg);
  }
</style>
