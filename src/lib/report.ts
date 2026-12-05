import type { Hit, Library } from './types'
import { snippet } from './text'

/**
 * 把一次检索的结果整理成 Markdown。
 * 用途很直接：写论文/综述时，搜完一个概念，导出就是现成素材，
 * 每段都带书名和页码，不必回头再找。
 */
export function buildReport(
  lib: Library,
  query: string,
  hits: Hit[],
  terms: string[],
): string {
  const today = new Date()
  const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate(),
  ).padStart(2, '0')}`

  const pages = new Set(hits.map((h) => h.b + ':' + h.p)).size
  const total = hits.reduce((s, h) => s + h.n, 0)

  const byBook = new Map<number, Hit[]>()
  for (const h of hits) {
    const arr = byBook.get(h.b) ?? []
    arr.push(h)
    byBook.set(h.b, arr)
  }

  const lines: string[] = []
  lines.push(`# 「${query}」检索报告`)
  lines.push('')
  lines.push(`> 书库：${lib.name}　·　生成于 ${date}`)
  lines.push(`> 共命中 **${pages}** 页、**${total}** 处，分布在 ${byBook.size} 种书里`)
  lines.push('')
  lines.push('---')
  lines.push('')

  const sortedBooks = [...byBook.entries()].sort(
    (a, b) => b[1].reduce((s, h) => s + h.n, 0) - a[1].reduce((s, h) => s + h.n, 0),
  )

  for (const [b, list] of sortedBooks) {
    const bookName = lib.books[b]?.name ?? `第 ${b + 1} 本`
    const bookTotal = list.reduce((s, h) => s + h.n, 0)
    lines.push(`## ${bookName}（${bookTotal} 处 / ${list.length} 页）`)
    lines.push('')

    for (const h of [...list].sort((x, y) => x.p - y.p)) {
      lines.push(`### 第 ${h.p} 页　命中 ${h.n} 处`)
      lines.push('')
      // 取命中位置周围的上下文，太长反而不好用
      lines.push('> ' + snippet(h.t, h.pos, 60, 220).replace(/^…/, '').replace(/…$/, ''))
      lines.push('')
      lines.push(`*出处：《${bookName}》第 ${h.p} 页*`)
      lines.push('')
    }
  }

  if (terms.length) {
    lines.push('---')
    lines.push('')
    lines.push(`## 附：本次检索的关键词`)
    lines.push('')
    lines.push(terms.map((t) => `\`${t}\``).join('　'))
    lines.push('')
  }

  return lines.join('\n')
}
