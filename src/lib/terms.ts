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

/**
 * 取某术语在原文里的用例句。
 * 卡片背面只有释义时，人知道它「是什么」，但不知道「怎么用」。
 * 从书中挑两句含该词、长度适中的句子，作为用法样例。
 */
export function findExamples(lib: Library, term: string, limit = 2): string[] {
  const out: string[] = []
  if (term.length < 2) return out

  for (const pg of lib.pages) {
    let i = pg.t.indexOf(term)
    while (i >= 0) {
      // 向前找句子的起点（句号 / 换行）
      let start = 0
      for (let k = i - 1; k >= Math.max(0, i - 120); k--) {
        if (pg.t[k] === '。' || pg.t[k] === '\n' || pg.t[k] === '；') {
          start = k + 1
          break
        }
      }
      // 向后找句子的终点
      let end = pg.t.length
      for (let k = i; k < Math.min(pg.t.length, i + 120); k++) {
        if (pg.t[k] === '。' || pg.t[k] === '\n' || pg.t[k] === '；') {
          end = k + 1
          break
        }
      }
      let sent = pg.t.slice(start, end).replace(/\s+/g, '').trim()
      // 太短没信息量，太长不适合放卡片
      if (sent.length >= 8 && sent.length <= 76) {
        if (!sent.endsWith('。')) sent += '。'
        if (!out.includes(sent)) out.push(sent)
      }
      if (out.length >= limit) return out
      i = pg.t.indexOf(term, i + term.length)
    }
  }
  return out
}

/* ---------- 同词异解：同一术语在各家书里的定义 ---------- */

export interface TermDefinition {
  book: string
  page: number
  /** 该书对该术语给出的定义 */
  def: string
}

export interface TermVariant {
  term: string
  defs: TermDefinition[]
  /** 出现在几本书里 */
  bookCount: number
  /**
   * 各家定义是否「表述一致」。
   * 只能做字面判断：一方包含另一方或完全相同，就算一致。
   * 措辞不同不一定矛盾 —— 这里不下「矛盾」的结论，只提示「表述不同」。
   */
  consistent: boolean
}

/** 解析一句，若是定义句就返回术语与释义；否则 null。逻辑与 extractTerms 保持一致 */
function parseDefSentence(s: string): { term: string; def: string } | null {
  if (s.length < 6 || s.length > 90) return null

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
    return null
  }

  if (NOISE.has(term)) return null
  if (/^[一是二三四五六七八九十]/.test(term)) return null
  def = def.replace(/[也矣耳焉乎哉兮]$/, '').replace(/[，,]\s*$/, '').trim()
  if (def.length < 4) return null

  return { term, def }
}

/**
 * 找出「同一个术语在不同书里的不同定义」。
 * 只保留出现在 2 本以上书里的术语 —— 单书里定义再准，也谈不上「异解」。
 * 排序把「表述不同」的放前面，因为那才是值得追究的。
 */
export function buildTermVariants(lib: Library, limit = 60): TermVariant[] {
  const map = new Map<string, TermDefinition[]>()

  for (const pg of lib.pages) {
    const book = lib.books[pg.b]?.name ?? ''
    for (const raw of pg.t.split(/[。；;！!？?\n]/)) {
      const p = parseDefSentence(raw.trim())
      if (!p) continue
      const arr = map.get(p.term) ?? []
      const i = arr.findIndex((x) => x.book === book)
      if (i >= 0) {
        // 同一本书里只留最长的那条定义
        if (p.def.length > arr[i].def.length) arr[i] = { book, page: pg.p, def: p.def }
      } else {
        arr.push({ book, page: pg.p, def: p.def })
      }
      map.set(p.term, arr)
    }
  }

  const out: TermVariant[] = []
  for (const [term, defs] of map) {
    if (defs.length < 2) continue
    const consistent = defs.every((d) =>
      defs.every((e) => d.def === e.def || d.def.includes(e.def) || e.def.includes(d.def)),
    )
    out.push({ term, defs, bookCount: defs.length, consistent })
  }

  return out
    .sort((a, b) => {
      if (a.consistent !== b.consistent) return a.consistent ? 1 : -1
      return b.bookCount - a.bookCount || a.term.localeCompare(b.term, 'zh')
    })
    .slice(0, limit)
}
