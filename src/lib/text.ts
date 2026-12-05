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
