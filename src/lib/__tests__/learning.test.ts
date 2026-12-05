import { describe, it, expect } from 'vitest'
import { buildQueue, newState, review, stats, type CardState } from '../srs'
import { buildQuiz } from '../quiz'
import type { TermDef } from '../terms'

const DAY = 86400000

describe('review：间隔重复算法', () => {
  it('首次答对：间隔 1 天，连对 1', () => {
    const s = review(newState(), 3)
    expect(s.interval).toBe(1)
    expect(s.reps).toBe(1)
  })

  it('连续答对间隔递增：1 → 3 → 8', () => {
    let s = newState()
    s = review(s, 3)
    expect(s.interval).toBe(1)
    s = review(s, 3)
    expect(s.interval).toBe(3)
    s = review(s, 3)
    expect(s.interval).toBeGreaterThanOrEqual(7)
  })

  it('「完全忘了」立刻回到 10 分钟后，连对归零', () => {
    let s = newState()
    s = review(s, 3)
    s = review(s, 3)
    const before = s.reps
    s = review(s, 0)
    expect(s.reps).toBe(0)
    expect(s.lapses).toBe(1)
    expect(s.interval).toBeLessThan(0.02)
    expect(s.due - Date.now()).toBeLessThan(20 * 60 * 1000)
    expect(before).toBeGreaterThan(0)
  })

  it('「有点印象」回到 1 天，连对归零', () => {
    let s = review(newState(), 3)
    s = review(s, 1)
    expect(s.interval).toBe(1)
    expect(s.reps).toBe(0)
  })

  it('难度系数有下限 1.3，不会跌破', () => {
    let s = newState()
    for (let i = 0; i < 30; i++) s = review(s, 0)
    expect(s.ease).toBeGreaterThanOrEqual(1.3)
  })

  it('难度系数有上限 3.0，不会无限膨胀', () => {
    let s = newState()
    for (let i = 0; i < 40; i++) s = review(s, 3)
    expect(s.ease).toBeLessThanOrEqual(3.0)
  })

  it('到期时间 = 当前时间 + 间隔', () => {
    const now = Date.now()
    const s = review(newState(), 3)
    expect(Math.abs(s.due - (now + DAY))).toBeLessThan(2000)
  })

  it('不改动传入的状态（纯函数）', () => {
    const orig = newState()
    const copy: CardState = { ...orig }
    review(orig, 3)
    expect(orig).toEqual(copy)
  })
})

describe('buildQueue / stats：队列与统计', () => {
  const terms = ['相神', '用神', '格局']

  it('全部未学时全进队列', () => {
    expect(buildQueue(terms, {})).toHaveLength(3)
  })

  it('未学过的排在已到期之前', () => {
    const states: Record<string, CardState> = {
      相神: { ...newState(), reps: 2, due: Date.now() - DAY },
    }
    const q = buildQueue(terms, states)
    expect(q[0]).not.toBe('相神')
    expect(q).toContain('相神')
  })

  it('未到期的卡不进队列', () => {
    const states: Record<string, CardState> = {
      相神: { ...newState(), reps: 1, due: Date.now() + 5 * DAY },
    }
    expect(buildQueue(['相神'], states)).toEqual([])
  })

  it('统计区分已掌握与未学', () => {
    const states: Record<string, CardState> = {
      相神: { ...newState(), reps: 3, due: Date.now() + DAY },
    }
    const s = stats(terms, states)
    expect(s.total).toBe(3)
    expect(s.learned).toBe(1)
    expect(s.fresh).toBe(2)
    expect(s.due).toBe(2)
  })
})

describe('buildQuiz：出题', () => {
  const mk = (n: number): TermDef[] =>
    Array.from({ length: n }, (_, i) => ({
      term: `词${i}`,
      def: `这是第${i}个释义内容`,
      book: i % 2 === 0 ? '书甲' : '书乙',
      page: i + 1,
      count: 1,
    }))

  it('术语不足 4 个时不出题', () => {
    expect(buildQuiz(mk(3))).toEqual([])
  })

  it('每题四个选项，且包含正确答案', () => {
    const qs = buildQuiz(mk(8))
    expect(qs.length).toBeGreaterThan(0)
    for (const q of qs) {
      expect(q.options).toHaveLength(4)
      expect(q.options).toContain(q.answer)
    }
  })

  it('选项不重复', () => {
    for (const q of buildQuiz(mk(10))) {
      expect(new Set(q.options).size).toBe(4)
    }
  })

  it('两种题型都会出现（释义→术语 / 术语→释义）', () => {
    const qs = buildQuiz(mk(10))
    const asks = new Set(qs.map((q) => q.ask))
    expect(asks.size).toBe(2)
  })

  it('题干里的提示语与题型对应', () => {
    for (const q of buildQuiz(mk(6))) {
      if (q.ask === '这是哪个术语？') {
        expect(q.options).toContain(q.answer)
        expect(q.options.every((o) => !o.includes('释义'))).toBe(true)
      }
    }
  })

  it('保留出处，便于回原文核对', () => {
    const qs = buildQuiz(mk(6))
    expect(qs.every((q) => q.page > 0 && q.book)).toBe(true)
  })
})
