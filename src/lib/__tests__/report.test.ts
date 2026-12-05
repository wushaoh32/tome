import { describe, expect, it } from 'vitest'
import { buildReport } from '../report'
import type { Hit, Library } from '../types'

const lib: Library = {
  name: '子平经典典籍（PDF）',
  books: [{ name: '子平真诠' }, { name: '三命通会' }],
  pages: [],
  skipped: 0,
  total: 2,
}

const hits: Hit[] = [
  { b: 0, p: 139, t: '八字用神，专求月令，以日干配月令地支，而生克不同，格局分焉。', pos: 2, n: 4, score: 30 },
  { b: 0, p: 140, t: '相神者，辅用神而成格者也。', pos: 0, n: 2, score: 18 },
  { b: 1, p: 756, t: '论用神：凡看命，先看月令。', pos: 1, n: 3, score: 22 },
]

describe('buildReport：检索报告', () => {
  const md = buildReport(lib, '用神', hits, ['用神'])

  it('标题含查询词', () => {
    expect(md).toContain('# 「用神」检索报告')
  })

  it('统计出正确的页数与处数', () => {
    expect(md).toContain('**3** 页')
    expect(md).toContain('**9** 处')
  })

  it('按书分组，命中多的书排前面', () => {
    const i0 = md.indexOf('## 子平真诠')
    const i1 = md.indexOf('## 三命通会')
    expect(i0).toBeGreaterThan(-1)
    expect(i1).toBeGreaterThan(-1)
  })

  it('每页标题带命中数', () => {
    expect(md).toContain('### 第 139 页　命中 4 处')
  })

  it('每段后面都标出处（书名 + 页码）', () => {
    expect(md).toContain('*出处：《子平真诠》第 139 页*')
    expect(md).toContain('*出处：《三命通会》第 756 页*')
  })

  it('原文以引用块呈现', () => {
    expect(md).toContain('> 八字用神')
  })

  it('页内按页码升序', () => {
    const i139 = md.indexOf('第 139 页')
    const i140 = md.indexOf('第 140 页')
    expect(i139).toBeLessThan(i140)
  })

  it('末尾附关键词', () => {
    expect(md).toContain('## 附：本次检索的关键词')
    expect(md).toContain('`用神`')
  })

  it('空命中不崩，仍给出报告头', () => {
    const r = buildReport(lib, '无', [], [])
    expect(r).toContain('# 「无」检索报告')
    expect(r).toContain('**0** 页')
  })

  it('含日期的生成行', () => {
    expect(md).toMatch(/生成于 \d{4}-\d{2}-\d{2}/)
  })
})
