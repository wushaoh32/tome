import type { Library } from './types'

export interface TermDef {
  term: string
  def: string
  book: string
  page: number
  count: number
}

/** 文言里大量「X者，……也」「所谓X者」的定义句式，这些虚词组合不是术语 */
const NOISE = new Set(
  (
    '是故 是以 所以 若夫 至于 至於 何谓 何謂 所谓 所謂 此其 然则 然則 虽然 雖然 ' +
    '夫何 今夫 且夫 故曰 此者 彼者 或曰 又曰 其一 其二 其三 此之 若此 如此 如是 ' +
    '盖以 蓋以 何以 何为 何為 不特 非特 唯其 惟其 其唯 有若 无若 無若'
  ).split(/\s+/),
)

/**
 * 从全库提取「术语 → 定义」。
 * 只认三种明确句式，宁可漏，不要误：
 *   1) X者，……也 / 矣
 *   2) 所谓X者，……
 *   3) X者，谓……
 */
export function extractTerms(lib: Library, limit = 120): TermDef[] {
  const found = new Map<string, TermDef>()

  for (const pg of lib.pages) {
    const book = lib.books[pg.b]?.name ?? ''
    // 粗分句：句号、分号、换行
    const chunks = pg.t.split(/[。；;！!？?\n]/)

    for (const raw of chunks) {
      const s = raw.trim()
      if (s.length < 6 || s.length > 90) continue

      let term = ''
      let def = ''

      const m1 = s.match(/^(?:所谓|所謂)?([\u4e00-\u9fa5]{2,5})者[，,]\s*(.{5,70}?)(?:也|矣)?$/)
      const m2 = s.match(/^([\u4e00-\u9fa5]{2,5})者[，,]?\s*谓(.{4,60})$/)

      if (m1) {
        term = m1[1]
        def = m1[2]
      } else if (m2) {
        term = m2[1]
        def = '谓' + m2[2]
      } else {
        continue
      }

      if (NOISE.has(term)) continue
      if (/^[一是二三四五六七八九十]/.test(term)) continue // 「一者」「二者」这类
      def = def.replace(/[也矣耳焉乎哉兮]$/, '').replace(/[，,]\s*$/, '').trim()
      // 剥掉虚词后 4 字也算合格（如「命之枢机」），门槛放在 3 字以下才丢
      if (def.length < 4) continue

      const old = found.get(term)
      if (!old) {
        found.set(term, { term, def, book, page: pg.p, count: 1 })
      } else {
        old.count++
        // 定义取更完整的那条
        if (def.length > old.def.length) {
          old.def = def
          old.book = book
          old.page = pg.p
        }
      }
    }
  }

  return [...found.values()].sort((a, b) => b.count - a.count || a.term.localeCompare(b.term, 'zh')).slice(0, limit)
}
