import type { TermDef } from './terms'

export interface Question {
  /** 题干 */
  prompt: string
  /** 题干说明，如「这是哪个术语？」 */
  ask: string
  /** 正确答案 */
  answer: string
  /** 四个选项（已打乱） */
  options: string[]
  book: string
  page: number
  /** 题目所考的术语原名，用于错题统计 */
  term: string
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/**
 * 出题。
 * 干扰项优先取「同一本书里」的其他术语——同一本书的术语往往同属一个体系，
 * 比随机抓一个更像真的，逼迫学习者分辨细微差别。
 */
export function buildQuiz(terms: TermDef[], count = 10): Question[] {
  const valid = terms.filter((t) => t.term.length >= 2 && t.def.length >= 5)
  if (valid.length < 4) return []

  const picked = shuffle(valid).slice(0, Math.min(count, valid.length))
  const out: Question[] = []

  picked.forEach((t, i) => {
    // 一半考「释义 → 术语」，一半考「术语 → 释义」
    const askTerm = i % 2 === 0

    const pool = valid.filter((x) => x.term !== t.term)
    const sameBook = pool.filter((x) => x.book === t.book)
    const distractors = shuffle(sameBook.length >= 3 ? sameBook : pool).slice(0, 3)

    if (askTerm) {
      const options = shuffle([t.term, ...distractors.map((d) => d.term)])
      out.push({
        prompt: t.def,
        ask: '这是哪个术语？',
        answer: t.term,
        options,
        book: t.book,
        page: t.page,
        term: t.term,
      })
    } else {
      const options = shuffle([t.def, ...distractors.map((d) => d.def)])
      out.push({
        prompt: t.term,
        ask: '它是什么意思？',
        answer: t.def,
        options,
        book: t.book,
        page: t.page,
        term: t.term,
      })
    }
  })

  return out
}
