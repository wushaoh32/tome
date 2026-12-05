import type { TermDef } from './terms'

export interface DictationCard {
  /** 完整原文，术语处用 ______ 占位 */
  blanked: string
  /** 正确答案 */
  answer: string
  /** 首字提示 */
  hint: string
  book: string
  page: number
}

/** 从释义里挖掉术语；释义本身不含术语，所以改从「术语 + 释义」拼成整句 */
export function buildDictation(terms: TermDef[], count = 10): DictationCard[] {
  const valid = terms.filter((t) => t.term.length >= 2 && t.def.length >= 5)
  if (valid.length < 3) return []

  const shuffled = [...valid]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }

  return shuffled.slice(0, Math.min(count, shuffled.length)).map((t) => ({
    blanked: `______者，${t.def}${t.def.endsWith('者') ? '也' : ''}`,
    answer: t.term,
    hint: t.term[0] + ' ' + '□'.repeat(t.term.length - 1),
    book: t.book,
    page: t.page,
  }))
}

function editDistance(a: string, b: string): number {
  if (a === b) return 0
  const m = a.length
  const n = b.length
  if (Math.abs(m - n) > 2) return 99
  let prev = Array.from({ length: n + 1 }, (_, j) => j)
  for (let i = 1; i <= m; i++) {
    const cur = [i]
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      )
    }
    prev = cur
  }
  return prev[n]
}

export type Verdict = 'right' | 'close' | 'wrong'

/**
 * 判分三档：
 *   right  完全一致
 *   close  差一个字（手滑、同音、记混了半个），给提示但不判错得太重
 *   wrong  差得多
 *
 * 为什么要有 close：中文输入法打错一个字很常见，
 * 直接判错会挫伤积极性；但也不算全对，否则记不牢。
 */
export function judge(input: string, answer: string): Verdict {
  const a = input.trim().replace(/\s+/g, '')
  const b = answer.trim().replace(/\s+/g, '')
  if (!a) return 'wrong'
  if (a === b) return 'right'
  const d = editDistance(a, b)
  if (d <= 1 && b.length >= 2) return 'close'
  if (b.length >= 3 && d <= 1) return 'close'
  if (a.includes(b) || b.includes(a)) return 'close'
  return 'wrong'
}
