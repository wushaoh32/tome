<script lang="ts">
  import { app } from '../state.svelte'
  import { downloadText, exportMarkdown, loadExcerpts, removeExcerpt, saveExcerpts } from '../storage'
  import type { Excerpt } from '../types'

  let list = $state<Excerpt[]>(loadExcerpts())

  function del(i: number) {
    removeExcerpt(i)
    list = loadExcerpts()
    app.excerptCount = list.length
  }
  function clearAll() {
    if (!list.length) return
    if (confirm('清空全部摘录？')) {
      saveExcerpts([])
      list = []
      app.excerptCount = 0
    }
  }
  function exportMd() {
    if (!list.length) return
    downloadText(`摘录_${new Date().toISOString().slice(0, 10)}.md`, exportMarkdown(list))
  }
</script>

{#if list.length === 0}
  <div class="none">还没有摘录。在搜索结果里点 ☆ 就能收藏这一处。</div>
{:else}
  {#each list as ex, i (ex.book + ex.page + i)}
    <div class="ex">
      <div class="hd">
        <span class="bk">{ex.book}</span>
        <span class="pg">第 {ex.page} 页</span>
        <button class="del" onclick={() => del(i)}>删除</button>
      </div>
      <div class="tx">{ex.text}</div>
    </div>
  {/each}
{/if}

<div class="foot">
  <button onclick={exportMd} disabled={!list.length}>导出 Markdown</button>
  <button onclick={clearAll} disabled={!list.length}>清空</button>
</div>

<style>
  .none {
    padding: 40px 0;
    text-align: center;
    color: var(--fg-faint);
    font-size: 12.5px;
  }
  .ex {
    padding: 12px 0;
    border-bottom: 1px solid var(--line-soft);
  }
  .hd {
    display: flex;
    align-items: baseline;
    gap: 10px;
    font-size: 11.5px;
    color: var(--fg-faint);
    margin-bottom: 5px;
  }
  .bk {
    color: var(--fg-dim);
  }
  .del {
    margin-left: auto;
    color: var(--fg-faint);
    font-size: 11px;
  }
  .del:hover {
    color: #e06c75;
  }
  .tx {
    font-family: var(--font-doc);
    font-size: 14px;
    line-height: 1.85;
    color: var(--fg);
  }
  .foot {
    display: flex;
    gap: 18px;
    padding-top: 14px;
    border-top: 1px solid var(--line);
    margin-top: 10px;
  }
  .foot button {
    font-size: 12.5px;
    color: var(--fg-dim);
    border-bottom: 1px solid var(--line);
    padding-bottom: 1px;
  }
  .foot button:hover:not(:disabled) {
    color: var(--accent);
    border-bottom-color: var(--accent);
  }
  .foot button:disabled {
    color: var(--fg-faint);
    cursor: default;
    border-bottom-color: transparent;
  }
</style>
