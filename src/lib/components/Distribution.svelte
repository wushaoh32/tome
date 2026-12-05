<script lang="ts">
  import { app } from '../state.svelte'
  import { buildDistribution } from '../distribution'

  const curves = $derived.by(() => {
    if (!app.hits.length) return []
    const c = buildDistribution(app.hits)
    return c.map((x) => ({ ...x, book: app.lib?.books[x.b]?.name ?? '' }))
  })

  const maxBin = $derived(Math.max(1, ...curves.flatMap((c) => c.bins)))

  function jump(b: number, page: number) {
    app.active = new Set([b])
    app.query = `${app.query}`
    app.runSearch()
    const el = document.querySelector(`[data-b="${b}"][data-p="${page}"]`)
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
</script>

{#if curves.length}
  <div class="wrap">
    <div class="hd">
      <span>词在书中的分布</span>
      <span class="tip">峰越高，说明作者在那几页讲得越集中</span>
    </div>
    {#each curves as c (c.b)}
      <div class="row">
        <button class="name" onclick={() => jump(c.b, c.peakPage)} title="跳到讲得最集中的那页">
          {c.book}
        </button>
        <div class="curve">
          {#each c.bins as v, i (i)}
            <button
              class="bar"
              class:zero={v === 0}
              style="height:{v === 0 ? 2 : Math.max(8, (v / maxBin) * 100)}%;animation-delay:{i * 12}ms"
              onclick={() => jump(c.b, c.pages[i])}
              title="{c.book} 第 {c.pages[i]} 页附近：命中 {v} 处"
            ></button>
          {/each}
        </div>
        <span class="pk">{c.peakCount > 0 ? '峰 ' + c.peakPage : ''}</span>
      </div>
    {/each}
  </div>
{/if}

<style>
  .wrap {
    max-width: var(--read-w);
    margin: 8px auto 0;
    padding: 8px 14px 4px;
    border-bottom: 1px solid var(--line-soft);
  }
  .hd {
    display: flex;
    align-items: baseline;
    gap: 10px;
    margin-bottom: 6px;
    font-size: 10px;
    color: var(--fg-faint);
    letter-spacing: 0.1em;
  }
  .tip {
    letter-spacing: 0;
    opacity: 0.75;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 26px;
  }
  .name {
    flex: none;
    width: 74px;
    text-align: left;
    font-size: 10.5px;
    color: var(--fg-faint);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .name:hover {
    color: var(--zhu);
  }
  .curve {
    flex: 1;
    display: flex;
    align-items: flex-end;
    gap: 0;
    height: 20px;
    /* 一条底下极淡的基线，把柱子串起来，像波形而不是散点 */
    border-bottom: 1px solid var(--line-soft);
  }
  .bar {
    flex: 1;
    min-width: 1px;
    background: linear-gradient(180deg, var(--zhu), var(--zhu-dim));
    border-radius: 0;
    opacity: 0.75;
    transform-origin: bottom;
    animation: grow 0.3s ease-out both;
  }
  .bar:hover {
    border-radius: 1px 1px 0 0;
  }
  .bar:hover {
    opacity: 1;
    background: var(--zhu);
  }
  .bar.zero {
    background: var(--line);
    opacity: 0.35;
  }
  @keyframes grow {
    from {
      transform: scaleY(0);
    }
  }
  .pk {
    flex: none;
    width: 44px;
    text-align: right;
    font-size: 9.5px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
</style>
