<script lang="ts">
  import { app } from '../state.svelte'

  const failed = $derived(app.lib?.failed ?? [])
  const noText = $derived(failed.filter((f) => f.reason.includes('文字层')))
  const broken = $derived(failed.filter((f) => !f.reason.includes('文字层')))
</script>

<div class="wrap">
  {#if failed.length === 0}
    <div class="ok">
      全部解析成功。
      <div class="sm">这一批 PDF 的文字层都能读出来。</div>
    </div>
  {:else}
    <div class="lead">
      共 <b>{failed.length}</b> 个文件没有进入索引，所以搜不到它们的内容。
    </div>

    {#if noText.length}
      <div class="group">
        <div class="gh">
          <span class="gt">扫描件（没有文字层）</span>
          <span class="gc">{noText.length}</span>
        </div>
        <div class="why">
          这类 PDF 每一页都是图片，浏览器读不出字。需要先用 OCR 工具
          （ABBYY、Acrobat、或 <code>ocrmypdf</code>）处理一遍，再放回来解析。
        </div>
        {#each noText as f (f.name)}
          <div class="row">{f.name}</div>
        {/each}
      </div>
    {/if}

    {#if broken.length}
      <div class="group">
        <div class="gh">
          <span class="gt">无法打开</span>
          <span class="gc">{broken.length}</span>
        </div>
        {#each broken as f (f.name)}
          <div class="row">
            <span class="rn">{f.name}</span>
            <span class="rr">{f.reason}</span>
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
  .ok {
    padding: 30px 0;
    text-align: center;
    color: var(--fg-dim);
    font-size: 13px;
  }
  .sm {
    margin-top: 8px;
    font-size: 11.5px;
    color: var(--fg-faint);
  }
  .lead {
    font-size: 12.5px;
    color: var(--fg-dim);
    line-height: 1.8;
    margin-bottom: 16px;
  }
  .lead b {
    color: var(--zhu);
    font-family: var(--font-mono);
  }
  .group {
    margin-bottom: 18px;
  }
  .gh {
    display: flex;
    align-items: baseline;
    gap: 8px;
    padding-bottom: 6px;
    border-bottom: 1px solid var(--line);
    margin-bottom: 8px;
  }
  .gt {
    font-size: 12px;
    color: var(--fg);
  }
  .gc {
    font-size: 10.5px;
    color: var(--zhu);
    font-family: var(--font-mono);
  }
  .why {
    font-size: 11.5px;
    line-height: 1.85;
    color: var(--fg-faint);
    margin-bottom: 8px;
  }
  .why code {
    font-family: var(--font-mono);
    font-size: 10.5px;
    padding: 1px 4px;
    border-radius: 3px;
    background: var(--bg-3);
    color: var(--fg-dim);
  }
  .row {
    display: flex;
    gap: 10px;
    align-items: baseline;
    padding: 5px 8px;
    margin: 0 -8px;
    border-radius: 4px;
    font-size: 12px;
    color: var(--fg-dim);
  }
  .row:hover {
    background: var(--bg-3);
  }
  .rn {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .rr {
    flex: none;
    font-size: 10.5px;
    color: var(--fg-faint);
  }
</style>
