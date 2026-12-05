import type { Hit, Library, Query } from './types'
import { countTerm, normalize } from './text'

/**
 * 解析查询语法：
 *   「空格」同时包含
 *   "短语"   精确匹配
 *   -词      排除
 *   书:名    限定文件
 */
export function parseQuery(raw: string): Query {
  let s = raw
  const terms: string[] = []
  const excludes: string[] = []
  let bookFilter: string | null = null

  const bm = s.match(/书\s*[:：]\s*(\S+)/)
  if (bm) {
    bookFilter = normalize(bm[1])
    s = s.replace(bm[0], ' ')
  }

  const re = /"([^"]+)"|(\S+)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(s)) !== null) {
    const quoted = m[1]
    const plain = m[2]
    const t = normalize(quoted || plain || '')
    if (!t) continue
    if (!quoted && t.length > 1 && (t[0] === '-' || t[0] === '－')) {
      excludes.push(t.slice(1))
    } else {
      terms.push(t)
    }
  }
  return { terms, excludes, bookFilter }
}

/**
 * 相关度打分：命中次数为主，叠加密度的和「靠前出现」的加分。
 * 目的不是学理严谨，而是让「讲得最透的那一页」浮到最上面。
 */
function score(cnt: number, density: number, firstPos: number): number {
  return cnt * 6 + density * 8 + (firstPos < 60 ? 6 : 0)
}

export function search(lib: Library, q: Query, active: Set<number>): Hit[] {
  const { terms, excludes, bookFilter } = q
  if (!terms.length) return []

  const hits: Hit[] = []
  for (const d of lib.pages) {
    if (!active.has(d.b)) continue
    const bookName = lib.books[d.b]?.name ?? ''
    if (bookFilter && !bookName.includes(bookFilter)) continue

    let pos = -1
    let cnt = 0
    let ok = true
    for (const t of terms) {
      const i = d.t.indexOf(t)
      if (i < 0) {
        ok = false
        break
      }
      if (pos < 0 || i < pos) pos = i
      cnt += countTerm(d.t, t)
    }
    if (!ok) continue

    if (excludes.some((x) => d.t.includes(x))) continue

    const density = cnt / Math.max(d.t.length / 600, 1)
    hits.push({ b: d.b, p: d.p, t: d.t, pos, n: cnt, score: score(cnt, density, pos) })
  }

  hits.sort((a, b) => b.score - a.score)
  return hits
}

/** 按书聚合命中次数，用于分布条 */
export function aggregateByBook(hits: Hit[]): Array<{ b: number; n: number }> {
  const agg = new Map<number, number>()
  for (const h of hits) agg.set(h.b, (agg.get(h.b) ?? 0) + h.n)
  return [...agg.entries()]
    .map(([b, n]) => ({ b, n }))
    .sort((x, y) => y.n - x.n)
}
