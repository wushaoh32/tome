<script lang="ts">
  import { app } from '../state.svelte'
  import { splitHighlight, snippet } from '../text'
  import type { Hit } from '../types'

  /** 每本书挑出「这个词讲得最集中的那一页」，作为该书对这一概念的代表论述 */
  const perBook = $derived.by(() => {
    const map = new Map<number, Hit>()
    for (const h of app.hits) {
      const cur = map.get(h.b)
      if (!cur || h.n > cur.n) map.set(h.b, h)
    }
    return [...map.entries()].sort((a, b) => b[1].n - a[1].n)
  })

  function segs(h: Hit) {
    return splitHighlight(snippet(h.t, h.pos, 30, 150), app.terms)
  }
</script>

{#if perBook.length === 0}
  <div class="none">先搜一个词，再来对照各家说法。</div>
{:else}
  <div class="hint">每本书只取「这个词出现最密集的那一页」，共 {perBook.length} 家。</div>
  <div class="row">
    {#each perBook as [b, h] (b)}
      <div class="card">
        <div class="hd">
          <span class="bk" title={app.lib?.books[b]?.name ?? ''}>{app.lib?.books[b]?.name ?? ''}</span>
          <span class="meta">第 {h.p} 页 · {h.n} 处</span>
        </div>
        <div class="tx">
          {#each segs(h) as s}{#if s.hit}<mark>{s.text}</mark>{:else}{s.text}{/if}{/each}
        </div>
        <button class="more" onclick={() => app.togglePin(h)}>
          {app.isPinned(h) ? '已在对照栏' : '加入对照'}
        </button>
      </div>
    {/each}
  </div>
{/if}

<style>
  .none {
    padding: 40px 0;
    text-align: center;
    color: var(--fg-faint);
    font-size: 12.5px;
  }
  .hint {
    font-size: 11.5px;
    color: var(--fg-faint);
    margin-bottom: 12px;
  }
  .row {
    display: flex;
    gap: 14px;
    overflow-x: auto;
    padding-bottom: 8px;
    align-items: flex-start;
  }
  .card {
    flex: 0 0 300px;
    background: var(--bg-3);
    border: 1px solid var(--line);
    border-radius: 6px;
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    max-height: 50vh;
  }
  .hd {
    margin-bottom: 8px;
  }
  .bk {
    display: block;
    font-size: 12.5px;
    font-weight: 600;
    color: var(--fg);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .meta {
    font-size: 10.5px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
  .tx {
    flex: 1;
    overflow: auto;
    font-family: var(--font-doc);
    font-size: 13.5px;
    line-height: 1.9;
    color: var(--fg);
  }
  .more {
    margin-top: 10px;
    align-self: flex-start;
    font-size: 11.5px;
    color: var(--fg-dim);
    border-bottom: 1px solid var(--line);
  }
  .more:hover {
    color: var(--accent);
    border-bottom-color: var(--accent);
  }
</style>
