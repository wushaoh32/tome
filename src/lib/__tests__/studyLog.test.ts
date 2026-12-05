import { beforeEach, describe, expect, it, vi } from 'vitest'

// 本地没有 localStorage，先造一个
const store = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
})

const { clearStudy, logAnswer, summarize, todayStr } = await import('../studyLog')

beforeEach(() => {
  store.clear()
})

describe('todayStr：日期格式', () => {
  it('补零到两位', () => {
    expect(todayStr(new Date(2026, 0, 5))).toBe('2026-01-05')
    expect(todayStr(new Date(2026, 11, 31))).toBe('2026-12-31')
  })
})

describe('logAnswer：记录答题', () => {
  it('抽认卡与自测分开计数', () => {
    logAnswer('card', true, '相神')
    logAnswer('card', false, '用神')
    logAnswer('quiz', true, '格局')
    const s = summarize()
    expect(s.todayCount).toBe(3)
    expect(s.totalCards).toBe(2)
    expect(s.totalQuiz).toBe(1)
  })

  it('答错会记进错题本', () => {
    logAnswer('quiz', false, '相神')
    logAnswer('quiz', false, '相神')
    logAnswer('quiz', false, '调候')
    const s = summarize()
    expect(s.topWrong[0]).toEqual({ term: '相神', count: 2 })
    expect(s.topWrong.find((w) => w.term === '调候')?.count).toBe(1)
  })

  it('答对不增加错题计数', () => {
    logAnswer('card', true, '相神')
    expect(summarize().topWrong).toHaveLength(0)
  })

  it('正确率按对错比例算', () => {
    logAnswer('card', true, 'a')
    logAnswer('card', true, 'b')
    logAnswer('card', false, 'c')
    logAnswer('card', false, 'd')
    expect(summarize().totalAccuracy).toBe(0.5)
  })

  it('没有记录时正确率为 null（不是 0）', () => {
    expect(summarize().totalAccuracy).toBeNull()
    expect(summarize().todayAccuracy).toBeNull()
  })
})

describe('summarize：汇总', () => {
  it('今天有记录则连续天数为 1', () => {
    logAnswer('card', true, 'a')
    expect(summarize().streak).toBe(1)
  })

  it('今天没学但昨天学了，连续天数仍算 1（早上打开不显示 0）', () => {
    const y = new Date()
    y.setDate(y.getDate() - 1)
    store.set(
      'gsearch.study',
      JSON.stringify({
        days: { [todayStr(y)]: { date: todayStr(y), cards: 5, quiz: 0, right: 3, wrong: 2 } },
        wrongTerms: {},
      }),
    )
    expect(summarize().streak).toBe(1)
  })

  it('中间断一天，连续天数就断', () => {
    const d1 = new Date()
    d1.setDate(d1.getDate() - 2)
    store.set(
      'gsearch.study',
      JSON.stringify({
        days: { [todayStr(d1)]: { date: todayStr(d1), cards: 5, quiz: 0, right: 5, wrong: 0 } },
        wrongTerms: {},
      }),
    )
    expect(summarize().streak).toBe(0)
  })

  it('最近 14 天固定返回 14 项，无记录处补 0', () => {
    const r = summarize().recent
    expect(r).toHaveLength(14)
    expect(r[13].count).toBe(0)
  })

  it('连续两天都有记录，streak 为 2', () => {
    const y = new Date()
    y.setDate(y.getDate() - 1)
    logAnswer('card', true, 'a')
    store.set(
      'gsearch.study',
      JSON.stringify({
        days: {
          [todayStr()]: { date: todayStr(), cards: 1, quiz: 0, right: 1, wrong: 0 },
          [todayStr(y)]: { date: todayStr(y), cards: 1, quiz: 0, right: 1, wrong: 0 },
        },
        wrongTerms: {},
      }),
    )
    expect(summarize().streak).toBe(2)
  })
})

describe('clearStudy：清空', () => {
  it('清空后各项归零', () => {
    logAnswer('card', true, 'a')
    clearStudy()
    const s = summarize()
    expect(s.totalCards).toBe(0)
    expect(s.streak).toBe(0)
    expect(s.topWrong).toHaveLength(0)
  })
})
