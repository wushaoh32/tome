import type { Segment } from './types'

/** 中文语境必须保留的全角标点，不能被转成半角 */
const KEEP_FULLWIDTH = new Set('，。、；：！？（）〔〕【】《》〈〉「」『』—…·　'.split(''))

/**
 * 归一化：为了「搜得到」，而不是「改写成别的样子」。
 *
 * 两件事必须做：
 *   1) 康熙部首还原 —— 部分 PDF 的 ToUnicode 会把汉字映射到部首区
 *      （⽤ U+2F64 ≠ 用 U+7528），肉眼一样但 indexOf 匹配不到
 *   2) 全角字母数字转半角 —— OCR 常把 1 识别成 １
 *
 * 一件绝对不能做：
 *   把全角中文标点转成半角。NFKC 会这么做，但中文正文里「，」变「,」
 *   既不美观也不合排版规范，所以这里逐字处理，不用 NFKC 整串转。
 */
export function normalize(s: string): string {
  let out = ''
  for (const ch of s) {
    const c = ch.charCodeAt(0)
    // 康熙部首区 U+2F00–U+2FD5：单字 NFKC 还原成常用汉字
    if (c >= 0x2f00 && c <= 0x2fd5) {
      out += ch.normalize('NFKC')
      continue
    }
    // 全角 ASCII 区 U+FF01–U+FF5E：转半角，但保留中文标点
    if (c >= 0xff01 && c <= 0xff5e) {
      out += KEEP_FULLWIDTH.has(ch) ? ch : String.fromCharCode(c - 0xfee0)
      continue
    }
    out += ch
  }
  return out
}

/** 统计 term 在 t 中出现的次数（不重叠） */
export function countTerm(t: string, term: string): number {
  if (!term) return 0
  let n = 0
  let i = 0
  while ((i = t.indexOf(term, i)) >= 0) {
    n++
    i += term.length
  }
  return n
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * 把文本切成「命中 / 非命中」的分段，交给模板逐个渲染。
 * 走分段而不是 innerHTML，天然免疫注入，也不用做 HTML 转义。
 */
export function splitHighlight(text: string, terms: string[]): Segment[] {
  const valid = terms.filter((t) => t.length > 0)
  if (!valid.length) return [{ text, hit: false }]

  // 找出所有命中区间，再合并重叠部分
  const ranges: Array<[number, number]> = []
  for (const t of valid) {
    const re = new RegExp(escapeRe(t), 'g')
    let m: RegExpExecArray | null
    while ((m = re.exec(text)) !== null) {
      ranges.push([m.index, m.index + t.length])
      if (m.index === re.lastIndex) re.lastIndex++
    }
  }
  if (!ranges.length) return [{ text, hit: false }]

  ranges.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const merged: Array<[number, number]> = [ranges[0]]
  for (let i = 1; i < ranges.length; i++) {
    const last = merged[merged.length - 1]
    const cur = ranges[i]
    if (cur[0] <= last[1]) last[1] = Math.max(last[1], cur[1])
    else merged.push(cur)
  }

  const out: Segment[] = []
  let cursor = 0
  for (const [s, e] of merged) {
    if (s > cursor) out.push({ text: text.slice(cursor, s), hit: false })
    out.push({ text: text.slice(s, e), hit: true })
    cursor = e
  }
  if (cursor < text.length) out.push({ text: text.slice(cursor), hit: false })
  return out
}

/** 取命中位置前后的一段上下文，作为结果摘要 */
export function snippet(text: string, pos: number, before = 45, after = 110): string {
  const s = Math.max(0, pos - before)
  const e = Math.min(text.length, pos + after)
  return (s > 0 ? '…' : '') + text.slice(s, e).replace(/\s*\n\s*/g, ' ') + (e < text.length ? '…' : '')
}

/* ---------- 一页多处命中：把散落各处的上下文都取出来 ---------- */

export interface Frag {
  /** 首个命中在本页文本中的位置 */
  pos: number
  /** 这一段上下文（已去掉换行） */
  text: string
  /** 这一片里出现了几次 */
  n: number
}

/**
 * 一页里同一个词可能出现好几次，分散在不同段落。
 * 只展示第一处的上下文，等于把其余几处的语境全丢了 ——
 * 而这页到底从哪些角度讲这个字，恰恰要靠那几段才看得出来。
 *
 * 做法：找出所有出现位置 → 取上下文 → 相邻重叠的合并 → 最多留 limit 片。
 */
export function buildFrags(text: string, terms: string[], limit = 3, ctx = 48): Frag[] {
  if (!text || !terms.length) return []

  const positions: number[] = []
  for (const t of terms) {
    if (!t) continue
    let i = text.indexOf(t)
    while (i >= 0) {
      positions.push(i)
      i = text.indexOf(t, i + Math.max(1, t.length))
    }
  }
  if (!positions.length) return []

  positions.sort((a, b) => a - b)

  const spans: Array<{ start: number; end: number; pos: number; n: number }> = []
  for (const p of positions) {
    const start = Math.max(0, p - ctx)
    const end = Math.min(text.length, p + ctx * 1.8)
    const last = spans[spans.length - 1]
    // 与前一片重叠就并进去，避免出现两段几乎一样的文字
    if (last && start < last.end) {
      last.end = Math.max(last.end, end)
      last.n++
    } else {
      if (spans.length >= limit) break
      spans.push({ start, end, pos: p, n: 1 })
    }
  }

  return spans.map((s) => ({
    pos: s.pos,
    n: s.n,
    text: text.slice(s.start, s.end).replace(/\s*\n\s*/g, ' ').trim(),
  }))
}
