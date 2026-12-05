<script lang="ts">
  import type { Snippet } from 'svelte'

  let {
    title,
    wide = false,
    onclose,
    children,
  }: { title: string; wide?: boolean; onclose: () => void; children: Snippet } = $props()
</script>

<div
  class="ov"
  role="presentation"
  onclick={(e) => { if (e.target === e.currentTarget) onclose() }}
  onkeydown={(e) => { if (e.key === 'Escape') onclose() }}
>
  <div class="box" class:wide role="dialog" aria-label={title} tabindex="-1">
    <header>
      <span>{title}</span>
      <button onclick={onclose} title="关闭">✕</button>
    </header>
    <div class="bd">{@render children()}</div>
  </div>
</div>

<style>
  .ov {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.55);
    display: grid;
    place-items: center;
    padding: 24px;
    z-index: 300;
  }
  .box {
    width: min(620px, 100%);
    max-height: 82vh;
    display: flex;
    flex-direction: column;
    background: var(--bg-2);
    border: 1px solid var(--line);
    border-radius: 8px;
    box-shadow: 0 16px 48px rgba(0, 0, 0, 0.5);
    overflow: hidden;
  }
  .box.wide {
    width: min(1080px, 100%);
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 18px;
    border-bottom: 1px solid var(--line);
    font-size: 13px;
    font-weight: 600;
  }
  header button {
    color: var(--fg-faint);
    font-size: 12px;
    padding: 4px;
  }
  header button:hover {
    color: var(--fg);
  }
  .bd {
    overflow: auto;
    padding: 14px 18px 18px;
  }
</style>
