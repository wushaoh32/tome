<script lang="ts">
  import { app } from '../state.svelte'
  import { loadRecent } from '../storage'

  let recent = $state(loadRecent())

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
      <div class="sect books" class:grow={!!app.lib}>
        <div class="hd"><span>书库</span><em>{app.lib.books.length}</em></div>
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
        {#if app.lib.skipped > 0}
          <div class="note">{app.lib.skipped} 个文件无文字层，已跳过</div>
        {/if}
        <button class="link" onclick={() => { app.clearLibrary(); refreshRecent() }}>换一个文件夹</button>
      </div>

      <div class="sect">
        <div class="hd"><span>分析</span></div>
        <button class="item" onclick={() => (app.modal = 'terms')}>
          <span>术语表</span><em>自动提取</em>
        </button>
        <button class="item" onclick={() => (app.modal = 'dups')}>
          <span>重文检测</span><em>跨书对照</em>
        </button>
      </div>

      <div class="sect">
        <div class="hd"><span>学习</span></div>
        <button class="item" onclick={() => (app.modal = 'stats')}>
          <span>学习记录</span><em>统计</em>
        </button>
        <button class="item" onclick={() => (app.modal = 'quiz')}>
          <span>自测</span><em>选择题</em>
        </button>
        <button class="item" onclick={() => (app.modal = 'cards')}>
          <span>抽认卡</span><em>间隔重复</em>
        </button>
        <button class="item" onclick={() => (app.modal = 'excerpt')}>
          <span>摘录本</span><em>{app.excerptCount}</em>
        </button>
      </div>

      <div class="sect">
        <button class="item" onclick={() => (app.modal = 'export')}>
          <span>导出文本</span><em>Markdown</em>
        </button>
      </div>
    {:else}
      <div class="sect books">
        <div class="hd"><span>最近</span></div>
        {#if recent.length === 0}
          <div class="note">还没有记录</div>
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
  .sect.books.grow {
    flex: 1;
    min-height: 0;
    overflow: auto;
  }
  .hd {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 3px 16px 5px;
    font-size: 10.5px;
    letter-spacing: 0.14em;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
  .hd em {
    font-style: normal;
    color: var(--fg-faint);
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
  /* 用圆点代替复选框，更贴这套视觉 */
  .dot {
    width: 6px;
    height: 6px;
    flex: none;
    border-radius: 50%;
    border: 1px solid var(--fg-faint);
  }
  .dot.on {
    background: var(--accent-dim);
    border-color: var(--accent-dim);
    box-shadow: 0 0 0 2px rgba(205, 174, 116, 0.15);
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
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
  .note {
    padding: 5px 16px 2px;
    font-size: 10.5px;
    color: var(--fg-faint);
    line-height: 1.7;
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
    color: var(--accent);
    border-bottom-color: var(--accent);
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
    color: var(--accent);
  }
  .ver {
    margin-left: auto;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
</style>
