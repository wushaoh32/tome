import { describe, expect, it } from 'vitest'
import { buildDictation, judge } from '../dictation'
import type { TermDef } from '../terms'

const mk = (n: number): TermDef[] =>
  Array.from({ length: n }, (_, i) => ({
    term: `术${i}语`,
    def: `这是第${i}个术语的完整释义`,
    book: '书甲',
    page: i + 1,
    count: 1,
  }))

describe('buildDictation：生成默写题', () => {
  it('术语不足 3 个时不出题', () => {
    expect(buildDictation(mk(2))).toEqual([])
  })

  it('题干里术语被挖空', () => {
    const [c] = buildDictation(mk(5), 1)
    expect(c.blanked).toContain('______')
    expect(c.blanked).not.toContain(c.answer)
  })

  it('保留释义内容', () => {
    const cards = buildDictation(mk(5), 5)
    expect(cards.every((c) => c.blanked.includes('的完整释义'))).toBe(true)
  })

  it('提示给首字，其余打码', () => {
    const [c] = buildDictation(mk(5), 1)
    expect(c.hint[0]).toBe(c.answer[0])
    expect(c.hint).toContain('□')
    // 提示里不应出现完整的答案
    expect(c.hint.replace(/[□ ]/g, '')).toBe(c.answer[0])
  })

  it('保留出处', () => {
    const cards = buildDictation(mk(5), 3)
    expect(cards.every((c) => c.book && c.page > 0)).toBe(true)
  })

  it('题数不超过术语数', () => {
    expect(buildDictation(mk(4), 10).length).toBe(4)
  })
})

describe('judge：判分三档', () => {
  it('完全一致判对', () => {
    expect(judge('相神', '相神')).toBe('right')
  })

  it('前后空格不影响', () => {
    expect(judge('  相神  ', '相神')).toBe('right')
  })

  it('空输入判错', () => {
    expect(judge('', '相神')).toBe('wrong')
    expect(judge('   ', '相神')).toBe('wrong')
  })

  it('差一个字判「差一点」（手滑常见）', () => {
    expect(judge('相伸', '相神')).toBe('close')
  })

  it('差一个字的多字术语也判「差一点」', () => {
    expect(judge('用伸', '用神')).toBe('close')
  })

  it('完全不相干判错', () => {
    expect(judge('调候', '相神')).toBe('wrong')
  })

  it('少写或多写一个字的包含关系算「差一点」', () => {
    expect(judge('相神者', '相神')).toBe('close')
    expect(judge('相', '相神')).toBe('close')
  })

  it('长度差很多的直接判错，不做逐字比对', () => {
    expect(judge('这是一段很长的错误输入内容', '相神')).toBe('wrong')
  })
})
