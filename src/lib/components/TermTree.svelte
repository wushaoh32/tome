<script lang="ts">
  import { app } from '../state.svelte'
  import type { TermNode } from '../termGraph'
  import { learningOrder } from '../termGraph'

  let { nodes, onpick }: { nodes: TermNode[]; onpick: (t: string) => void } = $props()

  const LAYER_H = 96
  const NODE_H = 28
  const GAP_X = 18
  const PAD = 26

  let hovered = $state<string | null>(null)

  /** 每层内部均匀排布，整层水平居中 */
  const layout = $derived.by(() => {
    const layers = learningOrder(nodes)
    const items: Array<{ node: TermNode; x: number; y: number; w: number }> = []

    // 先量出每层总宽，取最宽的决定画布宽度
    const widths = layers.map((l) => {
      return (
        l.terms.reduce((s, t) => s + Math.max(58, t.term.length * 14 + 20), 0) +
        GAP_X * Math.max(0, l.terms.length - 1)
      )
    })
    const H = Math.max(200, layers.length * LAYER_H + PAD * 2)

    // 重心排序：本层节点的顺序，按它依赖的上一层节点的平均位置排
    // 这样连线不会互相穿插（图上「剪不断理还乱」的根源就是没做这步）
    const prevX = new Map<string, number>()
    const ordered: Array<Array<{ node: TermNode; w: number }>> = []

    for (let li = 0; li < layers.length; li++) {
      const withW = layers[li].terms.map((t) => ({
        node: t,
        w: Math.max(58, t.term.length * 14 + 20),
      }))
      if (li > 0) {
        const bary = (t: TermNode) => {
          const xs = t.depends.map((d) => prevX.get(d)).filter((v): v is number => v !== undefined)
          return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : Number.MAX_SAFE_INTEGER
        }
        withW.sort((a, b) => bary(a.node) - bary(b.node) || a.node.term.localeCompare(b.node.term, 'zh'))
      }
      ordered.push(withW)
    }

    // 量出排序后的各层宽度
    const rowWidths = ordered.map(
      (row) => row.reduce((s, it) => s + it.w, 0) + GAP_X * Math.max(0, row.length - 1),
    )
    const W2 = Math.max(820, Math.max(...rowWidths) + PAD * 2)

    ordered.forEach((row, li) => {
      let cursor = (W2 - rowWidths[li]) / 2
      const y = PAD + li * LAYER_H + NODE_H / 2
      for (const it of row) {
        const x = cursor + it.w / 2
        items.push({ node: it.node, x, y, w: it.w })
        prevX.set(it.node.term, x)
        cursor += it.w + GAP_X
      }
    })


    const posOf = new Map(items.map((it) => [it.node.term, it]))
    const edges: Array<{ x1: number; y1: number; x2: number; y2: number; from: string; to: string }> = []
    for (const it of items) {
      for (const dep of it.node.depends) {
        const target = posOf.get(dep)
        if (!target) continue
        // 从依赖方（下层）指向被依赖方（上层）——实际画成上层到下层更符合阅读
        const upper = target.y <= it.y ? target : it
        const lower = target.y <= it.y ? it : target
        edges.push({
          x1: upper.x,
          y1: upper.y + NODE_H / 2,
          x2: lower.x,
          y2: lower.y - NODE_H / 2,
          from: upper.node.term,
          to: lower.node.term,
        })
      }
    }

    return { W: W2, H, items, edges }
  })

  function active(term: string): boolean {
    if (!hovered) return false
    if (hovered === term) return true
    return layout.edges.some(
      (e) => (e.from === hovered && e.to === term) || (e.to === hovered && e.from === term),
    )
  }
</script>

<div class="canvas">
  <svg viewBox="0 0 {layout.W} {layout.H}" style="width:{layout.W}px;height:{layout.H}px">
    <!-- 连接线 -->
    {#each layout.edges as e, i (i)}
      {@const on = !hovered || e.from === hovered || e.to === hovered}
      <path
        d="M {e.x1} {e.y1} C {e.x1} {e.y1 + 40}, {e.x2} {e.y2 - 40}, {e.x2} {e.y2}"
        class:dim={!on}
        class:lit={hovered && on}
      />
    {/each}

    <!-- 节点 -->
    {#each layout.items as it (it.node.term)}
      {@const on = active(it.node.term)}
      <g
        class="node"
        class:dim={hovered && !on}
        role="button"
        tabindex="0"
        onmouseenter={() => (hovered = it.node.term)}
        onmouseleave={() => (hovered = null)}
        onclick={() => onpick(it.node.term)}
        onkeydown={(e) => e.key === 'Enter' && onpick(it.node.term)}
      >
        <rect
          x={it.x - it.w / 2}
          y={it.y - NODE_H / 2}
          width={it.w}
          height={NODE_H}
          rx="6"
          class:base={it.node.inDegree >= 2}
        />
        <text x={it.x} y={it.y + 4} text-anchor="middle">{it.node.term}</text>
        {#if it.node.inDegree > 0}
          <text class="badge" x={it.x + it.w / 2 - 3} y={it.y - NODE_H / 2 + 2} text-anchor="end">
            {it.node.inDegree}
          </text>
        {/if}
      </g>
    {/each}
  </svg>
</div>

<div class="legend">
  <span><i class="lg-base"></i>核心概念（被 2 个以上引用）</span>
  <span><i class="lg-line"></i>依赖（下方靠上方解释）</span>
  <span class="tip">鼠标移上去可高亮关系，点节点直接检索</span>
</div>

<style>
  .canvas {
    overflow: auto;
    max-height: 58vh;
    padding-bottom: 6px;
  }
  svg {
    display: block;
    margin: 0 auto;
  }

  path {
    fill: none;
    stroke: var(--line);
    stroke-width: 1;
    transition: stroke 0.15s, opacity 0.15s;
  }
  path.lit {
    stroke: var(--zhu);
    stroke-width: 1.4;
    opacity: 0.9;
  }
  path.dim {
    opacity: 0.18;
  }

  .node {
    cursor: pointer;
  }
  .node rect {
    fill: var(--bg-3);
    stroke: var(--line);
    stroke-width: 1;
    transition: 0.15s;
  }
  .node rect.base {
    stroke: var(--zhu-dim);
    fill: rgba(194, 90, 72, 0.07);
  }
  .node:hover rect {
    stroke: var(--zhu);
    fill: rgba(194, 90, 72, 0.12);
  }
  .node.dim {
    opacity: 0.32;
  }
  .node text {
    fill: var(--fg);
    font-family: var(--font-doc);
    font-size: 13px;
    user-select: none;
  }
  .node:hover text {
    fill: var(--zhu);
  }
  .node .badge {
    fill: var(--zhu);
    font-size: 8px;
    font-family: var(--font-mono);
    opacity: 0.75;
  }

  .legend {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-top: 10px;
    padding-top: 10px;
    border-top: 1px solid var(--line-soft);
    font-size: 10px;
    color: var(--fg-faint);
  }
  .legend span {
    display: flex;
    align-items: center;
    gap: 5px;
  }
  .lg-base {
    width: 10px;
    height: 10px;
    border-radius: 3px;
    border: 1px solid var(--zhu-dim);
    background: rgba(194, 90, 72, 0.1);
  }
  .lg-line {
    width: 14px;
    height: 1px;
    background: var(--line);
  }
  .tip {
    margin-left: auto;
  }
</style>
