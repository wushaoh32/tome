<script lang="ts">
  import { app } from '../state.svelte'
  import { splitHighlight } from '../text'

  let cols: HTMLElement[] = []

  function setCol(el: HTMLElement, i: number) {
    cols[i] = el
  }

  $effect(() => {
    // 每栏各自滚到第一处命中
    app.pinned.length
    app.terms.length
    requestAnimationFrame(() => {
      cols.forEach((col) => {
        if (!col) return
        const m = col.querySelector('mark') as HTMLElement | null
        if (m) col.scrollTop = Math.max(0, m.offsetTop - 80)
      })
    })
  })
</script>

<div class="cmp">
  {#each app.pinned as hit, i (hit.b + ':' + hit.p)}
    <div class="col" bind:this={cols[i]}>
      <div class="hd">
        {app.lib?.books[hit.b]?.name ?? ''} · 第 {hit.p} 页 · 本页 {hit.n} 处
      </div>
      <div class="tx">
        {#each splitHighlight(hit.t, app.terms) as s}{#if s.hit}<mark>{s.text}</mark>{:else}{s.text}{/if}{/each}
      </div>
    </div>
  {/each}
  {#if app.pinned.length < 2}
    <div class="col empty">在结果上点 ⇄ 再钉一条，即可左右对照</div>
  {/if}
</div>

<style>
  .cmp {
    display: flex;
    align-items: stretch;
    min-height: 300px;
  }
  .col {
    flex: 1 1 0;
    min-width: 0;
    max-height: 62vh;
    overflow: auto;
    padding: 0 16px 14px;
  }
  .col + .col {
    border-left: 1px solid var(--line);
  }
  .hd {
    position: sticky;
    top: 0;
    background: var(--bg-2);
    padding: 10px 0 8px;
    margin-bottom: 10px;
    font-size: 11.5px;
    color: var(--fg-faint);
    border-bottom: 1px solid var(--line-soft);
  }
  .tx {
    white-space: pre-wrap;
    font-family: var(--font-doc);
    font-size: 13.5px;
    line-height: 1.9;
    color: var(--fg);
  }
  .empty {
    display: grid;
    place-items: center;
    color: var(--fg-faint);
    font-size: 12.5px;
  }
</style>
