<script lang="ts">
  import { app } from '../state.svelte'

  let { onPick }: { onPick: (word: string) => void } = $props()

  const W = 560
  const H = 380
  const cx = W / 2
  const cy = H / 2
  const R = 132

  const items = $derived(app.cooc.slice(0, 10))
  const maxN = $derived(items.length ? items[0].count : 1)

  const nodes = $derived(
    items.map((c, i) => {
      const a = (i / Math.max(items.length, 1)) * Math.PI * 2 - Math.PI / 2
      return {
        word: c.word,
        count: c.count,
        x: cx + Math.cos(a) * R,
        y: cy + Math.sin(a) * R,
        r: 9 + (c.count / maxN) * 11,
        fs: 11 + (c.count / maxN) * 3,
      }
    }),
  )
</script>

{#if items.length < 3}
  <div class="none">共现词太少，画不成网络图。换一个更容易关联的概念试试。</div>
{:else}
  <div class="wrap">
    <svg viewBox="0 0 {W} {H}" role="img" aria-label="概念共现网络">
      {#each nodes as n (n.word)}
        <line x1={cx} y1={cy} x2={n.x} y2={n.y} stroke-width={0.8 + (n.count / maxN) * 2.4} />
      {/each}

      <circle class="core" cx={cx} cy={cy} r="36" />
      <text class="coretx" x={cx} y={cy + 5}>{app.query.length > 6 ? app.query.slice(0, 6) + '…' : app.query}</text>

      {#each nodes as n (n.word)}
        <g class="node" role="button" tabindex="0"
           onclick={() => onPick(n.word)}
           onkeydown={(e) => e.key === 'Enter' && onPick(n.word)}>
          <circle cx={n.x} cy={n.y} r={n.r} />
          <text x={n.x} y={n.y - n.r - 7} style="font-size:{n.fs}px">{n.word}</text>
          <text class="cnt" x={n.x} y={n.y + 4}>{n.count}</text>
        </g>
      {/each}
    </svg>
    <div class="note">圆的半径和连线粗细表示与「{app.query}」一起出现的次数。点任意词可直接检索它。</div>
  </div>
{/if}

<style>
  .wrap {
    text-align: center;
  }
  svg {
    width: 100%;
    max-width: 560px;
    height: auto;
  }
  line {
    stroke: var(--line);
  }
  .core {
    fill: var(--bg-3);
    stroke: var(--fg-dim);
    stroke-width: 1;
  }
  .coretx {
    fill: var(--fg);
    font-size: 14px;
    font-weight: 600;
    text-anchor: middle;
    font-family: var(--font-doc);
  }
  .node circle {
    fill: var(--bg-2);
    stroke: var(--fg-dim);
    stroke-width: 1;
    cursor: pointer;
    transition: fill 0.12s;
  }
  .node:hover circle {
    fill: var(--mark-bg);
  }
  .node text {
    fill: var(--fg-dim);
    text-anchor: middle;
    cursor: pointer;
    user-select: none;
  }
  .node:hover text {
    fill: var(--fg);
  }
  .node .cnt {
    fill: var(--fg-faint);
    font-size: 9px;
    font-family: var(--font-mono);
  }
  .note {
    margin-top: 10px;
    font-size: 11.5px;
    color: var(--fg-faint);
    line-height: 1.8;
  }
  .none {
    padding: 40px 0;
    text-align: center;
    color: var(--fg-faint);
    font-size: 12.5px;
  }
</style>
