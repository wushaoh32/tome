<script lang="ts">
  import { app } from '../state.svelte'
  import { loadRecent } from '../storage'
  import { loadStates, buildQueue } from '../srs'
  import { extractTerms } from '../terms'

  let recent = $state(loadRecent())
  // 术语数与待复习数异步算，不阻塞首屏
  let termCount = $state<number | null>(null)
  let dueCount = $state(0)

  $effect(() => {
    const lib = app.lib
    if (!lib) {
      termCount = null
      dueCount = 0
      return
    }
    const t = setTimeout(() => {
      const list = extractTerms(lib, 500)
      termCount = list.length
      const st = loadStates()
      dueCount = buildQueue(
        list.map((x) => x.term),
        st,
      ).length
    }, 40)
    return () => clearTimeout(t)
  })

  function hitCount(b: number): number {
    return app.dist.find((d) => d.b === b)?.n ?? 0
  }
  function refreshRecent() {
    recent = loadRecent()
  }
</script>

{#if app.sidebarOpen}
  <aside>
    {#if app.lib}
      <div class="sect books grow">
        <div class="hd"><span>书库</span><em>{app.lib.books.length} 种</em></div>
        <ul>
          {#each app.lib.books as bk, i (i)}
            <li>
              <button class="row" class:off={!app.active.has(i)} onclick={() => app.toggleBook(i)}>
                <span class="dot" class:on={app.active.has(i)}></span>
                <span class="nm" title={bk.name}>{bk.name}</span>
                {#if hitCount(i) > 0}<span class="cnt">{hitCount(i)}</span>{/if}
              </button>
            </li>
          {/each}
        </ul>
        {#if (app.lib.failed?.length ?? 0) > 0}
          <button class="note warn" onclick={() => (app.modal = 'failed')}>
            {app.lib.failed!.length} 个文件没进索引 · 看是哪些 →
          </button>
        {:else if app.lib.skipped > 0}
          <div class="note">{app.lib.skipped} 个文件未解析</div>
        {/if}
        <button class="link" onclick={() => { app.clearLibrary(); refreshRecent() }}>换一个文件夹</button>
      </div>

      <!-- 一条有先后关系的链：提取 → 背 → 考 -->
      <div class="sect flow">
        <div class="hd"><span>从这里往下走</span></div>

        <button class="step" onclick={() => (app.modal = 'terms')}>
          <span class="idx">1</span>
          <span class="body">
            <span class="t">提取术语</span>
            <span class="d">从「X者，Y也」句式挖定义</span>
          </span>
          <span class="st">{termCount === null ? '…' : termCount}</span>
        </button>

        <button class="step sub" onclick={() => (app.modal = 'termgraph')}>
          <span class="idx">＋</span>
          <span class="body">
            <span class="t">术语谱系</span>
            <span class="d">按依赖排出先学次序</span>
          </span>
          <span class="st">看</span>
        </button>

        <button class="step sub" onclick={() => (app.modal = 'variants')}>
          <span class="idx">＋</span>
          <span class="body">
            <span class="t">同词异解</span>
            <span class="d">各家对同一个词怎么讲</span>
          </span>
          <span class="st">比</span>
        </button>

        <button class="step" onclick={() => (app.modal = 'cards')}>
          <span class="idx">2</span>
          <span class="body">
            <span class="t">抽认卡</span>
            <span class="d">间隔重复，把术语背下来</span>
          </span>
          <span class="st" class:warn={dueCount > 0}>{dueCount > 0 ? dueCount : '—'}</span>
        </button>

        <button class="step" onclick={() => (app.modal = 'quiz')}>
          <span class="idx">3</span>
          <span class="body">
            <span class="t">自测</span>
            <span class="d">十道选择题，考分辨力</span>
          </span>
          <span class="st">10</span>
        </button>
      </div>

      <div class="sect">
        <button class="item" onclick={() => (app.modal = 'dups')}>
          <span>重文检测</span><em>查因袭</em>
        </button>
        <button class="item" onclick={() => (app.modal = 'excerpt')}>
          <span>摘录本</span><em>{app.excerptCount}</em>
        </button>
        <button class="item" onclick={() => (app.modal = 'stats')}>
          <span>学习记录</span><em>统计</em>
        </button>
        <button class="item" onclick={() => (app.modal = 'export')}>
          <span>导出文本</span><em>Markdown</em>
        </button>
      </div>
    {:else}
      <div class="sect books">
        <div class="hd"><span>最近</span></div>
        {#if recent.length === 0}
          <div class="empty">
            <div class="eline"></div>
            <p>选一个书库开始<br />解析过的书库会记在这里</p>
          </div>
        {:else}
          <ul>
            {#each recent as r (r.name)}
              <li>
                <button class="row" title="点开（有缓存可直达）" onclick={() => app.openRecent(r.name)}>
                  <span class="dot on"></span>
                  <span class="nm">{r.name}</span>
                  {#if r.pages}<span class="cnt">{r.pages}p</span>{/if}
                </button>
              </li>
            {/each}
          </ul>
        {/if}
      </div>
    {/if}

    <div class="foot">
      <button onclick={() => (app.modal = 'help')}>说明</button>
      <button onclick={() => (app.modal = 'about')}>关于</button>
      <span class="ver">v1.0</span>
    </div>
  </aside>
{/if}

<style>
  aside {
    width: var(--sidebar-w);
    flex: none;
    background: var(--bg-2);
    border-right: 1px solid var(--line);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .sect {
    padding: 9px 0 7px;
    border-bottom: 1px solid var(--line-soft);
  }
  /* 书库限高：书多了会滚，但不能把下面的流程链挤出视野 */
  .sect.books.grow {
    flex: 0 1 auto;
    max-height: 38%;
    min-height: 0;
    overflow: auto;
  }
  .hd {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 3px 16px 6px;
    font-size: 10.5px;
    letter-spacing: 0.12em;
    color: var(--fg-faint);
  }
  .hd em {
    font-style: normal;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 5px 16px;
    text-align: left;
    color: var(--fg);
    font-size: 12.5px;
  }
  .row:hover {
    background: var(--bg-hover);
  }
  .row.off .nm {
    color: var(--fg-faint);
    text-decoration: line-through;
  }
  .dot {
    width: 6px;
    height: 6px;
    flex: none;
    border-radius: 50%;
    border: 1px solid var(--fg-faint);
  }
  .dot.on {
    background: var(--zhu);
    border-color: var(--zhu);
  }
  .nm {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .cnt {
    flex: none;
    font-size: 10px;
    color: var(--zhu);
    font-family: var(--font-mono);
    opacity: 0.9;
  }
  .note {
    display: block;
    width: calc(100% - 32px);
    margin: 5px 16px 2px;
    padding: 0;
    text-align: left;
    font-size: 10.5px;
    color: var(--fg-faint);
    line-height: 1.7;
  }
  .note.warn {
    color: var(--zhu);
    opacity: 0.85;
  }
  .note.warn:hover {
    opacity: 1;
    text-decoration: underline;
  }
  .link {
    display: block;
    margin: 7px 16px 2px;
    font-size: 11px;
    color: var(--fg-faint);
    border-bottom: 1px solid var(--line);
    padding-bottom: 1px;
    text-align: left;
  }
  .link:hover {
    color: var(--zhu);
    border-bottom-color: var(--zhu);
  }

  /* ---- 流程链 ---- */
  .flow {
    padding-bottom: 10px;
  }
  .step {
    position: relative;
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 7px 16px;
    text-align: left;
  }
  .step:hover {
    background: var(--bg-hover);
  }
  /* 附属步骤：视觉上弱一档，不打断主线编号 */
  .step.sub {
    padding-left: 30px;
  }
  .step.sub .idx {
    width: 11px;
    height: 11px;
    font-size: 8px;
  }
  .step.sub .t {
    color: var(--fg-faint);
  }
  .step.sub::after {
    display: none;
  }
  /* 步骤之间的连接线 */
  .step::after {
    content: '';
    position: absolute;
    left: 22px;
    top: 27px;
    bottom: -6px;
    width: 1px;
    background: var(--line);
  }
  .step:last-child::after {
    display: none;
  }
  .idx {
    flex: none;
    position: relative;
    z-index: 1;
    width: 14px;
    height: 14px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    border: 1px solid var(--line);
    background: var(--bg-2);
    font-size: 8.5px;
    font-family: var(--font-mono);
    color: var(--fg-faint);
  }
  .step:hover .idx {
    border-color: var(--zhu-dim);
    color: var(--zhu);
  }
  .body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }
  .t {
    font-size: 12.5px;
    color: var(--fg-dim);
  }
  .step:hover .t {
    color: var(--fg);
  }
  .d {
    font-size: 10px;
    color: var(--fg-faint);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .st {
    flex: none;
    font-size: 10.5px;
    font-family: var(--font-mono);
    color: var(--fg-faint);
  }
  .st.warn {
    color: var(--zhu);
    font-weight: 600;
  }

  .empty {
    padding: 26px 16px;
    text-align: center;
  }
  .eline {
    width: 22px;
    height: 1px;
    margin: 0 auto 14px;
    background: var(--zhu-dim);
    opacity: 0.5;
  }
  .empty p {
    margin: 0;
    font-size: 11px;
    line-height: 2;
    color: var(--fg-faint);
  }
  .item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding: 6px 16px;
    font-size: 12.5px;
    color: var(--fg-dim);
    text-align: left;
  }
  .item:hover {
    background: var(--bg-hover);
    color: var(--fg);
  }
  .item em {
    font-style: normal;
    font-size: 10px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
  .foot {
    margin-top: auto;
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 10px 16px;
    border-top: 1px solid var(--line-soft);
    font-size: 10.5px;
  }
  .foot button {
    color: var(--fg-faint);
  }
  .foot button:hover {
    color: var(--zhu);
  }
  .ver {
    margin-left: auto;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
</style>
