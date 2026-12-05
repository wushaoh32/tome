<script lang="ts">
  import { app } from '../state.svelte'
  import { detectDuplicates, type DupPair } from '../dups'

  let pairs = $state<DupPair[] | null>(null)
  let busy = $state(true)
  let opened = $state(-1)

  $effect(() => {
    const lib = app.lib
    if (!lib || pairs) return
    busy = true
    const t = setTimeout(() => {
      pairs = detectDuplicates(lib)
      busy = false
    }, 40)
    return () => clearTimeout(t)
  })

  function bookName(b: number): string {
    return app.lib?.books[b]?.name ?? ''
  }
  function text(b: number, p: number): string {
    return app.lib?.pages.find((x) => x.b === b && x.p === p)?.t ?? ''
  }
</script>

{#if busy}
  <div class="none">正在比对全库的重复段落…</div>
{:else if !pairs || !pairs.length}
  <div class="none">
    没有发现明显的重文。<br />
    <span class="sm">说明这套书各本之间文字重合不多，或者都是白话／体例不同。</span>
  </div>
{:else}
  <div class="hint">
    共发现 <b>{pairs.length}</b> 组高度重合的页面（按重合比例排序）。
    点开可左右逐字比对 —— 古人著书多因袭，这类重合往往指向承袭关系。
  </div>

  {#each pairs as d, i (i)}
    <div class="item" class:on={opened === i}>
      <button class="row" onclick={() => (opened = opened === i ? -1 : i)}>
        <span class="pct">{Math.round(d.ratio * 100)}%</span>
        <span class="pair">
          <em>{bookName(d.a.b)}</em> 第 {d.a.p} 页
          <span class="arrow">↔</span>
          <em>{bookName(d.c.b)}</em> 第 {d.c.p} 页
        </span>
        <span class="n">约 {d.common * 4} 字</span>
      </button>

      {#if opened === i}
        <div class="cols">
          <div class="col">
            <div class="ch">{bookName(d.a.b)} · 第 {d.a.p} 页</div>
            <div class="ct">{text(d.a.b, d.a.p)}</div>
          </div>
          <div class="col">
            <div class="ch">{bookName(d.c.b)} · 第 {d.c.p} 页</div>
            <div class="ct">{text(d.c.b, d.c.p)}</div>
          </div>
        </div>
        <div class="ev">共同片段：「{d.sample}」</div>
      {/if}
    </div>
  {/each}
{/if}

<style>
  .none {
    padding: 36px 0;
    text-align: center;
    color: var(--fg-faint);
    font-size: 12.5px;
    line-height: 1.9;
  }
  .sm {
    font-size: 11.5px;
    color: var(--fg-faint);
  }
  .hint {
    font-size: 11.5px;
    color: var(--fg-faint);
    line-height: 1.9;
    margin-bottom: 10px;
  }
  .hint b {
    color: var(--fg-dim);
  }
  .item {
    border-bottom: 1px solid var(--line-soft);
  }
  .row {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    padding: 10px 8px;
    margin: 0 -8px;
    text-align: left;
    border-radius: 4px;
  }
  .row:hover {
    background: var(--bg-3);
  }
  .pct {
    flex: none;
    width: 42px;
    font-family: var(--font-mono);
    font-size: 12px;
    color: var(--mark-bg);
    font-weight: 600;
  }
  .pair {
    flex: 1;
    min-width: 0;
    font-size: 12.5px;
    color: var(--fg-dim);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .pair em {
    font-style: normal;
    color: var(--fg);
  }
  .arrow {
    margin: 0 6px;
    color: var(--fg-faint);
  }
  .n {
    flex: none;
    font-size: 10.5px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
  .cols {
    display: flex;
    gap: 0;
    margin: 4px 0 10px;
    border: 1px solid var(--line);
    border-radius: 4px;
    overflow: hidden;
  }
  .col {
    flex: 1 1 0;
    min-width: 0;
    max-height: 34vh;
    overflow: auto;
    padding: 8px 10px;
  }
  .col + .col {
    border-left: 1px solid var(--line);
  }
  .ch {
    font-size: 10.5px;
    color: var(--fg-faint);
    margin-bottom: 6px;
  }
  .ct {
    white-space: pre-wrap;
    font-family: var(--font-doc);
    font-size: 12.5px;
    line-height: 1.85;
    color: var(--fg);
  }
  .ev {
    font-size: 11px;
    color: var(--fg-faint);
    padding-bottom: 10px;
    font-family: var(--font-doc);
  }
</style>
