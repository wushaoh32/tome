<script lang="ts">
  import { app } from '../state.svelte'
  import { extractTerms, type TermDef } from '../terms'

  let q = $state('')
  let all = $state<TermDef[] | null>(null)
  let busy = $state(true)

  $effect(() => {
    const lib = app.lib
    if (!lib || all) return
    busy = true
    const t = setTimeout(() => {
      all = extractTerms(lib)
      busy = false
    }, 30)
    return () => clearTimeout(t)
  })

  const list = $derived.by(() => {
    if (!all) return []
    const k = q.trim()
    if (!k) return all
    return all.filter((t) => t.term.includes(k) || t.def.includes(k))
  })

  function jump(t: TermDef) {
    app.modal = 'none'
    app.query = t.term
    app.runSearch()
  }
</script>

{#if busy}
  <div class="none">正在扫描全库的「……者，……也」句式…</div>
{:else if !all || !all.length}
  <div class="none">没有找到定义句式。这套书可能白话成分较多，或行文不是「X者，Y也」的体例。</div>
{:else}
  <div class="bar">
    <input bind:value={q} placeholder="筛选术语或释义…" />
    <span class="cnt">共 {all.length} 条 · 显示 {list.length}</span>
  </div>

  {#if !list.length}
    <div class="none">没有匹配的术语</div>
  {:else}
    <div class="list">
      {#each list as t (t.term)}
        <button class="row" onclick={() => jump(t)} title="点此检索该术语">
          <div class="top">
            <span class="tm">{t.term}</span>
            <span class="meta">{t.book} · 第 {t.page} 页{#if t.count > 1} · 出现 {t.count} 次{/if}</span>
          </div>
          <div class="df">{t.def}</div>
        </button>
      {/each}
    </div>
  {/if}
{/if}

<style>
  .none {
    padding: 36px 0;
    text-align: center;
    color: var(--fg-faint);
    font-size: 12.5px;
    line-height: 1.9;
  }
  .bar {
    display: flex;
    align-items: center;
    gap: 12px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--line);
    margin-bottom: 6px;
  }
  input {
    flex: 1;
    min-width: 0;
    background: var(--bg-3);
    border: 1px solid var(--line);
    border-radius: 5px;
    padding: 6px 10px;
    font-size: 12.5px;
    color: var(--fg);
  }
  input::placeholder {
    color: var(--fg-faint);
  }
  .cnt {
    font-size: 11px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
    flex: none;
  }
  .list {
    max-height: 58vh;
    overflow: auto;
  }
  .row {
    display: block;
    width: 100%;
    text-align: left;
    padding: 10px 8px;
    margin: 0 -8px;
    border-bottom: 1px solid var(--line-soft);
    border-radius: 4px;
    cursor: pointer;
  }
  .row:hover {
    background: var(--bg-3);
  }
  .top {
    display: flex;
    align-items: baseline;
    gap: 10px;
    margin-bottom: 3px;
  }
  .tm {
    font-family: var(--font-doc);
    font-size: 15px;
    font-weight: 600;
    color: var(--fg);
  }
  .row:hover .tm {
    color: var(--mark-bg);
  }
  .meta {
    font-size: 10.5px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
  .df {
    font-family: var(--font-doc);
    font-size: 13px;
    line-height: 1.8;
    color: var(--fg-dim);
  }
</style>
