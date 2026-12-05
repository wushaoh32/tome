<script lang="ts">
  import { app } from '../state.svelte'
  import { extractTerms } from '../terms'
  import { buildTermGraph, connectedOnly, learningOrder } from '../termGraph'
  import TermTree from './TermTree.svelte'

  let busy = $state(true)
  let nodes = $state<ReturnType<typeof buildTermGraph>>([])
  let mode = $state<'tree' | 'order' | 'list'>('tree')

  $effect(() => {
    const lib = app.lib
    if (!lib || nodes.length) return
    const t = setTimeout(() => {
      nodes = connectedOnly(buildTermGraph(extractTerms(lib, 400)))
      busy = false
    }, 30)
    return () => clearTimeout(t)
  })

  const layers = $derived(learningOrder(nodes))
  const byDegree = $derived([...nodes].sort((a, b) => b.inDegree - a.inDegree).slice(0, 40))

  function jump(term: string) {
    app.query = term
    app.runSearch()
    app.modal = 'none'
  }
</script>

<div class="wrap">
  {#if busy}
    <div class="msg">正在梳理术语之间的引用关系…</div>
  {:else if nodes.length === 0}
    <div class="msg">
      这本书里的术语之间没有明显的「定义里互相引用」关系。<br />
      <span class="sm">谱系只收录「A 的释义里提到 B」这种明确的依赖。</span>
    </div>
  {:else}
    <div class="top">
      <div class="tabs">
        <button class:on={mode === 'tree'} onclick={() => (mode = 'tree')}>谱系图</button>
        <button class:on={mode === 'order'} onclick={() => (mode = 'order')}>分层列表</button>
        <button class:on={mode === 'list'} onclick={() => (mode = 'list')}>按被引排序</button>
      </div>
      <span class="n">{nodes.length} 个术语有连接</span>
    </div>

    {#if mode === 'tree'}
      <div class="hint">
        上面是基础概念，下面是靠它们解释的概念。线表示「下方的释义里引用了上方」。
      </div>
      <TermTree {nodes} onpick={jump} />
    {:else if mode === 'order'}
      <div class="hint">
        同一层里的概念互不依赖，可以先学这一层，再往上一层。
        层次来自「A 的释义里提到 B」这类明确依赖。
      </div>
      {#each layers as layer (layer.depth)}
        <div class="layer">
          <div class="lh">
            <span class="ln">第 {layer.depth + 1} 层</span>
            <i></i>
            <span class="lc">{layer.terms.length} 个</span>
          </div>
          <div class="chips">
            {#each layer.terms as n (n.term)}
              <button class="chip" onclick={() => jump(n.term)} title={n.def}>
                <span class="ct">{n.term}</span>
                {#if n.inDegree > 0}<span class="ci">被引 {n.inDegree}</span>{/if}
              </button>
            {/each}
          </div>
        </div>
      {/each}
    {:else}
      <div class="hint">
        按「被多少个术语在释义里引用」排序 —— 越靠前越基础，别人都得靠它来解释。
      </div>
      <div class="list">
        {#each byDegree as n (n.term)}
          <div class="row">
            <button class="rt" onclick={() => jump(n.term)}>{n.term}</button>
            <span class="rd">{n.def.length > 34 ? n.def.slice(0, 34) + '…' : n.def}</span>
            <span class="rin">被引 {n.inDegree}</span>
          </div>
          {#if n.depends.length}
            <div class="deps">
              依赖：{#each n.depends as d (d)}<button class="dtag" onclick={() => jump(d)}>{d}</button>{/each}
            </div>
          {/if}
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
    margin-bottom: 12px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--line);
  }
  .tabs {
    display: flex;
    gap: 4px;
  }
  .tabs button {
    padding: 4px 12px;
    border-radius: 4px;
    font-size: 11.5px;
    color: var(--fg-faint);
    border: 1px solid transparent;
  }
  .tabs button.on {
    color: var(--zhu);
    border-color: var(--zhu-dim);
    background: rgba(194, 90, 72, 0.07);
  }
  .tabs button:hover {
    color: var(--fg);
  }
  .n {
    font-size: 10.5px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
  .hint {
    font-size: 11px;
    color: var(--fg-faint);
    line-height: 1.9;
    margin-bottom: 14px;
  }

  .layer {
    margin-bottom: 16px;
  }
  .lh {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 8px;
  }
  .ln {
    font-size: 10px;
    letter-spacing: 0.12em;
    color: var(--zhu);
    font-family: var(--font-mono);
  }
  .lh i {
    flex: 1;
    height: 1px;
    background: linear-gradient(90deg, var(--line), transparent);
  }
  .lc {
    font-size: 10px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 7px;
  }
  .chip {
    display: flex;
    align-items: baseline;
    gap: 6px;
    padding: 5px 10px;
    border: 1px solid var(--line);
    border-radius: 5px;
    background: var(--bg-3);
    transition: 0.12s;
  }
  .chip:hover {
    border-color: var(--zhu-dim);
    background: rgba(194, 90, 72, 0.06);
  }
  .ct {
    font-family: var(--font-doc);
    font-size: 12.5px;
    color: var(--fg);
  }
  .chip:hover .ct {
    color: var(--zhu);
  }
  .ci {
    font-size: 9.5px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }

  .list {
    max-height: 56vh;
    overflow: auto;
  }
  .row {
    display: flex;
    align-items: baseline;
    gap: 10px;
    padding: 7px 8px;
    margin: 0 -8px;
    border-radius: 4px;
  }
  .row:hover {
    background: var(--bg-3);
  }
  .rt {
    flex: none;
    width: 64px;
    text-align: left;
    font-family: var(--font-doc);
    font-size: 13.5px;
    color: var(--fg);
  }
  .row:hover .rt {
    color: var(--zhu);
  }
  .rd {
    flex: 1;
    min-width: 0;
    font-size: 11.5px;
    color: var(--fg-faint);
    font-family: var(--font-doc);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .rin {
    flex: none;
    font-size: 10px;
    color: var(--zhu);
    font-family: var(--font-mono);
    opacity: 0.85;
  }
  .deps {
    padding: 0 8px 8px;
    margin-left: 74px;
    font-size: 10.5px;
    color: var(--fg-faint);
  }
  .dtag {
    margin-right: 6px;
    padding: 1px 6px;
    border: 1px solid var(--line);
    border-radius: 3px;
    font-size: 10.5px;
    font-family: var(--font-doc);
    color: var(--fg-dim);
  }
  .dtag:hover {
    border-color: var(--zhu-dim);
    color: var(--zhu);
  }
</style>
