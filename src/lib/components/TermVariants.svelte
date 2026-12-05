<script lang="ts">
  import { app } from '../state.svelte'
  import { buildTermVariants, type TermVariant } from '../terms'

  let busy = $state(true)
  let list = $state<TermVariant[]>([])
  let onlyDiff = $state(true)

  $effect(() => {
    const lib = app.lib
    if (!lib || list.length) return
    const t = setTimeout(() => {
      list = buildTermVariants(lib, 80)
      busy = false
    }, 30)
    return () => clearTimeout(t)
  })

  const shown = $derived(onlyDiff ? list.filter((v) => !v.consistent) : list)
  const diffCount = $derived(list.filter((v) => !v.consistent).length)

  function go(term: string, book: string) {
    app.query = `${term} 书:${book.slice(0, 3)}`
    app.runSearch()
    app.modal = 'none'
  }
</script>

<div class="wrap">
  {#if busy}
    <div class="msg">正在比对各书的定义…</div>
  {:else if list.length === 0}
    <div class="msg">
      没有找到跨书的同一定义句。<br />
      <span class="sm">只有两本以上都写了「X者，……也」这类定义句，才可能形成对比。</span>
    </div>
  {:else}
    <div class="top">
      <div class="lead">
        共 <b>{list.length}</b> 个术语在 2 本以上书里都有定义，其中
        <b class="hi">{diffCount}</b> 个表述不同。
      </div>
      <label class="sw">
        <input type="checkbox" bind:checked={onlyDiff} />
        <span>只看不同的</span>
      </label>
    </div>

    {#if shown.length === 0}
      <div class="msg">所选范围内没有表述不同的术语。<br /><span class="sm">取消勾选可看全部。</span></div>
    {:else}
      <div class="list">
        {#each shown as v (v.term)}
          <div class="item">
            <div class="head">
              <span class="term">{v.term}</span>
              <span class="badge" class:diff={!v.consistent}>
                {v.bookCount} 家 · {v.consistent ? '表述一致' : '表述不同'}
              </span>
            </div>
            {#each v.defs as d (d.book)}
              <button class="def" onclick={() => go(v.term, d.book)} title="点开看原文">
                <span class="src">{d.book}<em>第 {d.page} 页</em></span>
                <span class="txt">{d.def}</span>
              </button>
            {/each}
          </div>
        {/each}
      </div>
    {/if}
  {/if}
</div>

<style>
  .wrap {
    text-align: left;
  }
  .msg {
    padding: 40px 0;
    text-align: center;
    color: var(--fg-faint);
    font-size: 12.5px;
    line-height: 2;
  }
  .sm {
    font-size: 11.5px;
  }
  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding-bottom: 10px;
    margin-bottom: 12px;
    border-bottom: 1px solid var(--line);
  }
  .lead {
    font-size: 11.5px;
    color: var(--fg-faint);
  }
  .lead b {
    color: var(--fg-dim);
    font-family: var(--font-mono);
  }
  .lead b.hi {
    color: var(--zhu);
  }
  .sw {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    color: var(--fg-faint);
    cursor: pointer;
  }
  .sw input {
    accent-color: var(--zhu);
  }
  .sw:hover {
    color: var(--fg-dim);
  }

  .list {
    max-height: 60vh;
    overflow: auto;
  }
  .item {
    padding: 12px 0;
    border-bottom: 1px solid var(--line-soft);
  }
  .item:last-child {
    border-bottom: none;
  }
  .head {
    display: flex;
    align-items: baseline;
    gap: 10px;
    margin-bottom: 8px;
  }
  .term {
    font-family: var(--font-doc);
    font-size: 16px;
    color: var(--fg);
    letter-spacing: 0.04em;
  }
  .badge {
    font-size: 10px;
    padding: 1px 7px;
    border-radius: 10px;
    border: 1px solid var(--line);
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
  .badge.diff {
    border-color: var(--zhu-dim);
    color: var(--zhu);
    background: rgba(194, 90, 72, 0.07);
  }

  .def {
    display: block;
    width: 100%;
    text-align: left;
    padding: 7px 10px 7px 12px;
    margin-bottom: 3px;
    border-left: 2px solid var(--line);
    border-radius: 0 4px 4px 0;
    transition: 0.13s;
  }
  .def:hover {
    background: var(--bg-3);
    border-left-color: var(--zhu);
  }
  .src {
    display: block;
    font-size: 10.5px;
    color: var(--fg-faint);
    margin-bottom: 2px;
  }
  .src em {
    font-style: normal;
    margin-left: 6px;
    font-family: var(--font-mono);
    opacity: 0.8;
  }
  .def:hover .src {
    color: var(--fg-dim);
  }
  .txt {
    display: block;
    font-family: var(--font-doc);
    font-size: 13px;
    line-height: 1.8;
    color: var(--fg-dim);
  }
  .def:hover .txt {
    color: var(--fg);
  }
</style>
