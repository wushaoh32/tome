<script lang="ts">
  import { app } from '../state.svelte'
  import { downloadText } from '../storage'

  function bookText(b: number): string {
    const lib = app.lib
    if (!lib) return ''
    const name = lib.books[b]?.name ?? ''
    const pages = lib.pages.filter((p) => p.b === b)
    const head = `# ${name}\n\n> 共 ${pages.length} 页 · 由「通用文档检索」导出\n\n`
    return head + pages.map((p) => `## 第 ${p.p} 页\n\n${p.t}\n`).join('\n')
  }

  function bookChars(b: number): number {
    return app.lib?.pages.filter((p) => p.b === b).reduce((s, p) => s + p.t.length, 0) ?? 0
  }

  function bookPages(b: number): number {
    return app.lib?.pages.filter((p) => p.b === b).length ?? 0
  }

  function exportOne(b: number) {
    const name = app.lib?.books[b]?.name ?? 'book'
    downloadText(`${name}.md`, bookText(b))
  }

  function exportAll() {
    const lib = app.lib
    if (!lib) return
    const parts = lib.books.map((_, b) => bookText(b))
    downloadText(
      `${lib.name}_全文.md`,
      `# ${lib.name}\n\n> ${lib.books.length} 个文件 · ${lib.pages.length} 页\n\n---\n\n` + parts.join('\n\n---\n\n'),
    )
  }

  const total = $derived(app.lib?.books.reduce((s, _, i) => s + bookChars(i), 0) ?? 0)
</script>

<div class="wrap">
  <div class="hd">
    <span>导出会把文字整理成 Markdown：每本书一节，每页一个小标题。</span>
    <button class="all" onclick={exportAll}>导出全库（{(total / 10000).toFixed(1)} 万字）</button>
  </div>

  <div class="list">
    {#each app.lib?.books ?? [] as bk, i (i)}
      <div class="row">
        <span class="nm" title={bk.name}>{bk.name}</span>
        <span class="meta">{bookPages(i)} 页 · {(bookChars(i) / 10000).toFixed(1)} 万字</span>
        <button class="dl" onclick={() => exportOne(i)}>导出</button>
      </div>
    {/each}
  </div>

  <div class="tip">
    导出的文件不含图片和排版，只有文字。想保留版式，请直接分发 PDF。
  </div>
</div>

<style>
  .wrap {
    text-align: left;
  }
  .hd {
    display: flex;
    align-items: center;
    gap: 14px;
    font-size: 11.5px;
    color: var(--fg-faint);
    line-height: 1.8;
    padding-bottom: 12px;
    border-bottom: 1px solid var(--line);
  }
  .hd span {
    flex: 1;
    min-width: 0;
  }
  .all {
    flex: none;
    font-size: 12px;
    color: var(--fg);
    border: 1px solid var(--line);
    border-radius: 4px;
    padding: 5px 10px;
    white-space: nowrap;
  }
  .all:hover {
    background: var(--bg-3);
    border-color: var(--fg-dim);
  }
  .list {
    max-height: 52vh;
    overflow: auto;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 9px 0;
    border-bottom: 1px solid var(--line-soft);
  }
  .nm {
    flex: 1;
    min-width: 0;
    font-size: 12.5px;
    color: var(--fg);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .meta {
    flex: none;
    font-size: 10.5px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
  .dl {
    flex: none;
    font-size: 11.5px;
    color: var(--fg-dim);
    border-bottom: 1px solid var(--line);
  }
  .dl:hover {
    color: var(--accent);
    border-bottom-color: var(--accent);
  }
  .tip {
    margin-top: 12px;
    font-size: 11px;
    color: var(--fg-faint);
    line-height: 1.8;
  }
</style>
