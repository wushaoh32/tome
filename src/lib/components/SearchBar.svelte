<script lang="ts">
  import { app } from '../state.svelte'
  import { buildReport } from '../report'
  import { downloadText } from '../storage'

  let qEl = $state<HTMLInputElement | null>(null)
  let showHist = $state(false)
  let hist = $state<string[]>([])

  function onInput(e: Event) {
    app.query = (e.currentTarget as HTMLInputElement).value
    app.runSearch()
  }
  function onKey(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      app.query = ''
      app.runSearch()
      ;(e.currentTarget as HTMLInputElement).blur()
    }
  }
  function focus() {
    hist = JSON.parse(localStorage.getItem('gsearch.queries') || '[]')
    showHist = hist.length > 0
  }
  function pickHist(w: string) {
    app.query = w
    app.runSearch()
    showHist = false
    qEl?.focus()
  }

  /** 把这次检索导出成可直接用的写作素材 */
  function exportReport() {
    if (!app.lib || !app.hits.length) return
    const md = buildReport(app.lib, app.query, app.hits, app.terms)
    const safe = app.query.replace(/[\\/:*?"<>|]/g, '_').slice(0, 40)
    downloadText(`检索报告_${safe}.md`, md)
    app.showToast('已导出：' + app.hits.length + ' 页命中，带书名与页码')
  }
</script>

<div class="bar">
  <div class="inputwrap">
    <svg class="mag" viewBox="0 0 16 16"><circle cx="7" cy="7" r="4.2" /><line x1="10.3" y1="10.3" x2="13.6" y2="13.6" /></svg>
    <input
      id="q"
      bind:this={qEl}
      value={app.query}
      placeholder="输入关键词…"
      autocomplete="off"
      oninput={onInput}
      onkeydown={onKey}
      onfocus={focus}
      onblur={() => setTimeout(() => (showHist = false), 150)}
    />
    {#if app.query}
      <button class="clr" title="清空" onclick={() => { app.query = ''; app.runSearch(); qEl?.focus() }}>✕</button>
    {/if}
    {#if showHist}
      <div class="hist">
        {#each hist as w (w)}
          <button onmousedown={(e) => { e.preventDefault(); pickHist(w) }}>{w}</button>
        {/each}
      </div>
    {/if}
  </div>

  <div class="stat">
    {#if app.query && app.terms.length}
      命中 <b>{app.hits.length}</b> 页 / 共 <b>{app.hits.reduce((s, h) => s + h.n, 0)}</b> 处 ·
      <b>{app.elapsed.toFixed(1)}</b> ms
      {#if app.cooc.length >= 3}
        · <button class="lnk" onclick={() => (app.modal = 'graph')}>概念图</button>
      {/if}
      {#if app.hits.length}
        · <button class="lnk" onclick={() => (app.modal = 'lenses')}>各家之说</button>
      {/if}
      {#if app.pinned.length >= 2}
        · <button class="lnk" onclick={() => (app.modal = 'compare')}>并排对照</button>
      {/if}
      · <button class="lnk exp" onclick={exportReport} title="整理成带出处的 Markdown，写论文时直接用">导出报告</button>
    {:else if app.lib}
      <span class="dim">试试搜</span>
      {#each ['用神', '相神', '格局', '调候'] as w (w)}
        <button class="try" onclick={() => { app.query = w; app.runSearch() }}>{w}</button>
      {/each}
      <span class="dim sep2">空格=同时包含 · 引号"短语" · -词 排除 · 书:名 限定</span>
    {/if}
  </div>

  {#if app.dist.length >= 2}
    <div class="dist">
      {#each app.dist.slice(0, 6) as d (d.b)}
        <div class="row">
          <span class="nm">{app.lib?.books[d.b]?.name ?? ''}</span>
          <span class="track"><i style="width:{Math.round((d.n / app.dist[0].n) * 100)}%"></i></span>
          <span class="num">{d.n}</span>
        </div>
      {/each}
    </div>
  {/if}

  {#if app.cooc.length >= 3}
    <div class="cooc">
      <span class="cl">常一起出现</span>
      {#each app.cooc as c (c.word)}
        <button onclick={() => { app.query = c.word; app.runSearch() }} title="出现 {c.count} 次">{c.word}</button>
      {/each}
    </div>
  {/if}
</div>

<style>
  .bar {
    position: sticky;
    top: 0;
    z-index: 20;
    background: var(--bg);
    padding: 16px 24px 12px;
    border-bottom: 1px solid var(--line-soft);
  }
  /* 内部元素与结果列表对齐在同一列宽上 */
  .bar > * {
    max-width: var(--read-w);
    margin-left: auto;
    margin-right: auto;
  }
  .inputwrap {
    position: relative;
    display: flex;
    align-items: center;
    gap: 8px;
    border: 1px solid var(--line);
    border-radius: 6px;
    padding: 0 10px;
    background: var(--bg-2);
    transition: border-color 0.15s;
  }
  .inputwrap:focus-within {
    border-color: var(--zhu-dim);
    box-shadow: 0 0 0 3px var(--zhu-glow);
  }
  .mag {
    width: 14px;
    height: 14px;
    flex: none;
    fill: none;
    stroke: var(--fg-faint);
    stroke-width: 1.4;
    stroke-linecap: round;
  }
  input {
    flex: 1;
    min-width: 0;
    padding: 12px 0;
    font-size: 15px;
    font-family: var(--font-doc);
    color: var(--fg);
  }
  input::placeholder {
    color: var(--fg-faint);
    font-family: var(--font-ui);
    font-size: 13px;
  }
  .clr {
    color: var(--fg-faint);
    font-size: 11px;
    padding: 4px;
  }
  .clr:hover {
    color: var(--fg);
  }
  .hist {
    position: absolute;
    left: 0;
    right: 0;
    top: 100%;
    margin-top: 3px;
    background: var(--bg-3);
    border: 1px solid var(--line);
    border-radius: 6px;
    padding: 4px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
    z-index: 30;
  }
  .hist button {
    display: block;
    width: 100%;
    text-align: left;
    padding: 6px 9px;
    border-radius: 4px;
    font-size: 12.5px;
    color: var(--fg-dim);
  }
  .hist button:hover {
    background: var(--sel-bg);
    color: var(--fg);
  }
  .stat {
    margin-top: 8px;
    font-size: 11.5px;
    color: var(--fg-faint);
    min-height: 17px;
  }
  .stat b {
    color: var(--zhu);
    font-weight: 600;
    font-family: var(--font-mono);
    font-size: 13px;
    letter-spacing: 0.02em;
  }
  .dim {
    color: var(--fg-faint);
  }
  .sep2 {
    margin-left: 10px;
    opacity: 0.75;
  }
  /* 示例词：空状态里给一个可以直接点的起点 */
  .try {
    margin: 0 6px 0 4px;
    padding: 1px 7px;
    border: 1px solid var(--line);
    border-radius: 3px;
    font-size: 11px;
    font-family: var(--font-doc);
    color: var(--fg-dim);
    transition: 0.12s;
  }
  .try:hover {
    border-color: var(--zhu-dim);
    color: var(--zhu);
    background: rgba(194, 90, 72, 0.07);
  }
  .exp {
    font-weight: 600;
  }
  .lnk {
    color: var(--zhu);
    font-size: 11.5px;
    opacity: 0.9;
  }
  .lnk:hover {
    text-decoration: underline;
  }
  .dist {
    margin-top: 10px;
  }
  .dist .row {
    display: flex;
    align-items: center;
    gap: 10px;
    height: 19px;
    font-size: 10.5px;
  }
  .dist .nm {
    width: 168px;
    flex: none;
    color: var(--fg-faint);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .track {
    flex: 1;
    max-width: 280px;
    height: 2px;
    background: var(--line-soft);
    border-radius: 2px;
    overflow: hidden;
  }
  .track i {
    display: block;
    height: 100%;
    background: linear-gradient(90deg, var(--zhu-dim), var(--zhu));
    border-radius: 2px;
  }
  .dist .num {
    color: var(--fg-faint);
    font-family: var(--font-mono);
    flex: none;
  }
  .cooc {
    margin-top: 9px;
    font-size: 11.5px;
    line-height: 1.9;
  }
  .cl {
    color: var(--fg-faint);
    margin-right: 6px;
  }
  .cooc button {
    color: var(--fg-dim);
    margin-right: 10px;
    border-bottom: 1px dotted var(--line);
  }
  .cooc button:hover {
    color: var(--bg);
    background: var(--mark-bg);
    border-bottom-color: transparent;
  }
</style>
