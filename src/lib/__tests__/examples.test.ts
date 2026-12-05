import { describe, expect, it } from 'vitest'
import { findExamples } from '../terms'
import type { Library } from '../types'

const lib: Library = {
  name: 't',
  books: [{ name: '书甲' }],
  pages: [
    {
      b: 0,
      p: 1,
      t: '相神者，辅用神而成格者也。有用神必有相神，用神无相神则孤而无用。若相神得力，则格局可成。',
    },
    { b: 0, p: 2, t: '此处通篇论调候，不言他事。春木用火，夏火用水，皆调候之法也。' },
  ],
  skipped: 0,
  total: 1,
}

describe('findExamples：取原文用例句', () => {
  it('能取到含该词的完整句子', () => {
    const ex = findExamples(lib, '相神', 2)
    expect(ex.length).toBeGreaterThan(0)
    expect(ex.every((e) => e.includes('相神'))).toBe(true)
  })

  it('句子以句号收尾', () => {
    const ex = findExamples(lib, '相神', 2)
    expect(ex.every((e) => e.endsWith('。'))).toBe(true)
  })

  it('不超过限制数量', () => {
    expect(findExamples(lib, '相神', 2).length).toBeLessThanOrEqual(2)
  })

  it('去掉空白，适合放进卡片', () => {
    const ex = findExamples(lib, '相神', 4)
    expect(ex.every((e) => !/\s/.test(e))).toBe(true)
  })

  it('句长在合理区间（8~76 字）', () => {
    for (const e of findExamples(lib, '相神', 4)) {
      expect(e.length).toBeGreaterThanOrEqual(8)
      expect(e.length).toBeLessThanOrEqual(76)
    }
  })

  it('不会重复返回同一句', () => {
    const ex = findExamples(lib, '相神', 4)
    expect(new Set(ex).size).toBe(ex.length)
  })

  it('词在书里不存在时返回空数组', () => {
    expect(findExamples(lib, '不存在的术语', 2)).toEqual([])
  })

  it('单字不取例句（噪音太大）', () => {
    expect(findExamples(lib, '神', 2)).toEqual([])
  })

  it('能取到另一页的句子', () => {
    const ex = findExamples(lib, '调候', 2)
    expect(ex.some((e) => e.includes('调候'))).toBe(true)
  })
})
