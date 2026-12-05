import type { TermDef } from './terms'

export interface TermEdge {
  /** 被定义的术语 */
  from: string
  /** 它的定义里提到的另一个术语 */
  to: string
}

export interface TermNode {
  term: string
  def: string
  book: string
  page: number
  /** 被多少个术语在定义里引用 —— 越高越基础 */
  inDegree: number
  /** 它自己的定义引用了几个术语 —— 越高越派生 */
  outDegree: number
  /** 它依赖的术语名 */
  depends: string[]
}

/**
 * 从定义句里抽「术语 → 术语」的依赖关系。
 *
 * 「相神者，辅用神而成格者也」  ⟹  相神 依赖 用神、格局
 *
 * 这比「共现」精确：共现只说明一起出现，而出现在**定义句**里，
 * 说明这个概念要靠那个概念才解释得清楚 —— 那就是认知上的先后。
 */
export function buildTermGraph(terms: TermDef[]): TermNode[] {
  const names = new Set(terms.map((t) => t.term).filter((n) => n.length >= 2))
  const edges: TermEdge[] = []

  for (const t of terms) {
    if (t.term.length < 2) continue
    for (const other of names) {
      if (other === t.term) continue
      // 定义里提到了它
      if (t.def.includes(other)) edges.push({ from: t.term, to: other })
    }
  }

  const outMap = new Map<string, string[]>()
  const inCount = new Map<string, number>()
  for (const e of edges) {
    const arr = outMap.get(e.from) ?? []
    if (!arr.includes(e.to)) arr.push(e.to)
    outMap.set(e.from, arr)
    inCount.set(e.to, (inCount.get(e.to) ?? 0) + 1)
  }

  return terms
    .filter((t) => t.term.length >= 2)
    .map((t) => {
      const depends = outMap.get(t.term) ?? []
      return {
        term: t.term,
        def: t.def,
        book: t.book,
        page: t.page,
        inDegree: inCount.get(t.term) ?? 0,
        outDegree: depends.length,
        depends,
      }
    })
    // 被引用得越多越基础，排前面；同分看自己的定义引用了几何
    .sort((a, b) => b.inDegree - a.inDegree || a.outDegree - b.outDegree || a.term.localeCompare(b.term, 'zh'))
}

/** 只留下有连接关系的节点，避免列表里全是孤立词 */
export function connectedOnly(nodes: TermNode[]): TermNode[] {
  return nodes.filter((n) => n.inDegree > 0 || n.outDegree > 0)
}

/**
 * 给出一份「先学什么」的次序：
 * 无依赖的先学，然后逐层往上。
 * 简化做法：按「依赖深度」分层，同层按被引用数排。
 */
export function learningOrder(nodes: TermNode[]): Array<{ depth: number; terms: TermNode[] }> {
  const byName = new Map(nodes.map((n) => [n.term, n]))
  const depth = new Map<string, number>()

  function calc(name: string, seen: Set<string>): number {
    if (depth.has(name)) return depth.get(name)!
    if (seen.has(name)) return 0 // 循环依赖，就地截断
    seen.add(name)
    const node = byName.get(name)
    if (!node || node.depends.length === 0) {
      depth.set(name, 0)
      return 0
    }
    let max = 0
    for (const d of node.depends) {
      if (byName.has(d)) max = Math.max(max, calc(d, seen) + 1)
    }
    depth.set(name, max)
    return max
  }

  for (const n of nodes) calc(n.term, new Set())

  const layers = new Map<number, TermNode[]>()
  for (const n of nodes) {
    const d = depth.get(n.term) ?? 0
    const arr = layers.get(d) ?? []
    arr.push(n)
    layers.set(d, arr)
  }

  return [...layers.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([d, list]) => ({
      depth: d,
      terms: list.sort((a, b) => b.inDegree - a.inDegree || a.term.localeCompare(b.term, 'zh')),
    }))
}
