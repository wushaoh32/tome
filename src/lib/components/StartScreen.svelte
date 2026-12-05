<script lang="ts">
  import { app } from '../state.svelte'
  import { loadRecent } from '../storage'

  let { onPick }: { onPick: (files: FileList) => void } = $props()
  let recent = $state(loadRecent())

  function changed(e: Event) {
    const el = e.currentTarget as HTMLInputElement
    if (el.files && el.files.length) onPick(el.files)
  }
</script>

<div class="start">
  <div class="card">
    <h1>选一个书库开始</h1>
    <p>指向一个存放 PDF 的文件夹，本机建索引，离线全文检索</p>
    <label class="pick">
      选择文件夹
      <input type="file" webkitdirectory multiple onchange={changed} />
    </label>
    <div class="tip">不联网 · 不上传 · 解析结果缓存在本机</div>

    {#if recent.length}
      <div class="recent">
        <div class="rh">最近打开</div>
        {#each recent.slice(0, 5) as r (r.name)}
          <button class="ri" onclick={() => app.openRecent(r.name)} title="点开（有缓存可直达）">
            <span class="rn">{r.name}</span>
            <span class="rm">
              {#if r.books}{r.books} 个文件{/if}
              {#if r.pages} · {r.pages} 页{/if}
            </span>
          </button>
        {/each}
        <div class="rn2">以前搜过的书库可以直接点开；没有缓存的，需用「选择文件夹」重新选中一次。</div>
      </div>
    {/if}
  </div>
</div>

<style>
  .start {
    flex: 1;
    display: grid;
    place-items: center;
    padding: 40px 24px;
    overflow: auto;
  }
  .card {
    text-align: center;
    width: min(520px, 100%);
  }
  h1 {
    font-size: 22px;
    font-weight: 600;
    letter-spacing: 0.04em;
    margin: 0 0 8px;
  }
  p {
    color: var(--fg-dim);
    font-size: 13px;
    margin: 0 0 28px;
  }
  .pick {
    display: inline-block;
    padding: 10px 30px;
    border: 1px solid var(--fg-dim);
    border-radius: 6px;
    cursor: pointer;
    font-size: 13px;
    transition: 0.15s;
  }
  .pick:hover {
    background: var(--fg);
    color: var(--bg);
    border-color: var(--fg);
  }
  .pick input {
    display: none;
  }
  .tip {
    margin-top: 14px;
    font-size: 11.5px;
    color: var(--fg-faint);
  }
  .recent {
    margin-top: 44px;
    text-align: left;
  }
  .rh {
    font-size: 11px;
    letter-spacing: 0.08em;
    color: var(--fg-faint);
    text-transform: uppercase;
    margin-bottom: 8px;
  }
  .ri {
    display: flex;
    align-items: baseline;
    gap: 10px;
    width: 100%;
    padding: 9px 8px;
    margin: 0 -8px;
    border-bottom: 1px solid var(--line-soft);
    border-radius: 4px;
    text-align: left;
    cursor: pointer;
  }
  .ri:hover {
    background: var(--bg-hover);
  }
  .ri:hover .rn {
    color: var(--fg);
  }
  .rn {
    font-size: 12.5px;
    color: var(--fg-dim);
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .rm {
    font-size: 11px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
    flex: none;
  }
  .rn2 {
    margin-top: 12px;
    font-size: 11px;
    color: var(--fg-faint);
    line-height: 1.8;
  }
</style>
