import type { Hit } from './types'

export interface BookCurve {
  b: number
  book: string
  /** 各箱的命中数，按页码从前往后 */
  bins: number[]
  /** 每箱对应的页码区间（用于点击跳转） */
  pages: number[]
  /** 命中最多的一页 */
  peakPage: number
  peakCount: number
  totalHits: number
}

/**
 * 把命中按书、按页码位置分箱，做出「这个词在书中分布在哪」的曲线。
 *
 * 用途很直接：峰值处就是作者集中讨论这个概念的段落，
 * 比「命中页数」更能看出论述重心 —— 一本书讲 3 页，可能是零散提及，
 * 也可能是同一处连续讲透。
 *
 * 分箱按「页序号在本书中的相对位置」，而不是绝对页码 ——
 * 这样不同厚度的书可以横向对齐比较。
 */
export function buildDistribution(hits: Hit[], bins = 36): BookCurve[] {
  if (!hits.length) return []

  const byBook = new Map<number, Hit[]>()
  for (const h of hits) {
    const arr = byBook.get(h.b) ?? []
    arr.push(h)
    byBook.set(h.b, arr)
  }

  const out: BookCurve[] = []

  for (const [b, list] of byBook) {
    const pages = list.map((h) => h.p)
    const minP = Math.min(...pages)
    const maxP = Math.max(...pages)
    const span = Math.max(1, maxP - minP)
    const n = Math.min(bins, Math.max(8, span + 1))

    const counts = new Array(n).fill(0) as number[]
    const binPages: number[] = []

    for (let i = 0; i < n; i++) {
      // 该箱代表的页码（取箱中点，用于点击跳转）
      binPages.push(Math.round(minP + (span * (i + 0.5)) / n))
    }
    for (const h of list) {
      const idx = Math.min(n - 1, Math.max(0, Math.floor(((h.p - minP) / span) * n)))
      counts[idx] += h.n
    }

    let peakIdx = 0
    for (let i = 1; i < n; i++) if (counts[i] > counts[peakIdx]) peakIdx = i

    const peakHit = list.reduce((a, c) => (c.n > a.n ? c : a), list[0])

    out.push({
      b,
      book: '',
      bins: counts,
      pages: binPages,
      peakPage: peakHit.p,
      peakCount: peakHit.n,
      totalHits: list.reduce((s, h) => s + h.n, 0),
    })
  }

  return out.sort((a, b) => b.totalHits - a.totalHits)
}
