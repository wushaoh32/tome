import { describe, it, expect } from 'vitest'
import { detectDuplicates } from '../dups'
import { extractTerms } from '../terms'
import { findCooccurring } from '../cooccur'
import type { Library } from '../types'

describe('extractTerms：术语与定义提取', () => {
  const lib: Library = {
    name: 't',
    books: [{ name: '书甲' }, { name: '书乙' }],
    pages: [
      { b: 0, p: 1, t: '相神者，辅用神而成格者也。用神者，命之枢机也。' },
      { b: 1, p: 2, t: '是故，天下之理，不可执一。格局者，八字之骨干也，不可不辨。' },
      { b: 0, p: 3, t: '一者，天地之始也。二者，阴阳之象也。调候者，取用神之一法耳。' },
    ],
    skipped: 0,
    total: 2,
  }

  const terms = extractTerms(lib)
  const names = terms.map((t) => t.term)

  it('提取出标准定义句里的术语', () => {
    expect(names).toContain('相神')
    expect(names).toContain('用神')
    expect(names).toContain('格局')
    expect(names).toContain('调候')
  })

  it('排除「是故」这类虚词组合', () => {
    expect(names).not.toContain('是故')
  })

  it('排除「一者」「二者」这类序数', () => {
    expect(names).not.toContain('一者')
    expect(names.some((n) => /^[一二三四五六七八九十]/.test(n))).toBe(false)
  })

  it('剥掉句末文言虚词「也」', () => {
    const yong = terms.find((t) => t.term === '用神')!
    expect(yong.def).toBe('命之枢机')
    expect(yong.def.endsWith('也')).toBe(false)
  })

  it('释义不含句末标点', () => {
    for (const t of terms) {
      expect(/[，,。；;\s]$/.test(t.def)).toBe(false)
    }
  })

  it('记录出处（书名 + 页码）', () => {
    const shen = terms.find((t) => t.term === '相神')!
    expect(shen.book).toBe('书甲')
    expect(shen.page).toBe(1)
  })

  it('非定义句不产生术语', () => {
    expect(names).not.toContain('天下之理')
  })
})

describe('detectDuplicates：重文检测', () => {
  const same = '相神者辅用神而成格者也何谓相神如正官格财印皆为相神盖用神有相神则格成用神无相神则孤而无用故看命先定格局'
  const lib: Library = {
    name: 't',
    books: [{ name: '甲' }, { name: '乙' }, { name: '丙' }],
    pages: [
      { b: 0, p: 1, t: same },
      { b: 1, p: 2, t: same },
      { b: 2, p: 3, t: '调候者取用神之一法耳春木用火夏火用水此以月令调候为用神者也调候与格局二者不可偏废' },
      { b: 2, p: 4, t: '之乎者也而以于为则其所以之乎者也而以于为则其所以之乎者也而以于为则其所以之乎者也' },
    ],
    skipped: 0,
    total: 3,
  }

  const pairs = detectDuplicates(lib)

  it('完全相同两页判为 100% 重文', () => {
    const hit = pairs.find(
      (d) => (d.a.b === 0 && d.c.b === 1) || (d.a.b === 1 && d.c.b === 0),
    )
    expect(hit).toBeTruthy()
    expect(hit!.ratio).toBeGreaterThan(0.95)
  })

  it('给出共同片段作为证据', () => {
    expect(pairs[0].sample.length).toBe(10)
  })

  it('全虚词的页面不参与比对（零误报）', () => {
    const involvesStopPage = pairs.some(
      (d) => (d.a.b === 2 && d.a.p === 4) || (d.c.b === 2 && d.c.p === 4),
    )
    expect(involvesStopPage).toBe(false)
  })

  it('内容不同且无长段重合的页不报', () => {
    const involvesOther = pairs.some(
      (d) => (d.a.b === 2 && d.a.p === 3) || (d.c.b === 2 && d.c.p === 3),
    )
    expect(involvesOther).toBe(false)
  })
})

describe('findCooccurring：共现词', () => {
  const hits = [
    { b: 0, p: 1, t: '用神专求月令，月令为用神，格局分焉。相神辅用神而成格。', pos: 0, n: 2, score: 1 },
    { b: 0, p: 2, t: '用神有力则贵，月令格局相神，皆看用神。', pos: 0, n: 1, score: 1 },
    { b: 1, p: 3, t: '取用神以月令为主，格局相神为辅。', pos: 0, n: 1, score: 1 },
    { b: 1, p: 4, t: '用神者月令也，月令格局定用神。', pos: 0, n: 1, score: 1 },
  ]

  const co = findCooccurring(hits, ['用神'])
  const words = co.map((c) => c.word)

  it('能捞出反复出现的术语', () => {
    expect(words.some((w) => w.includes('月令') || w.includes('格局'))).toBe(true)
  })

  it('不会把搜索词本身当共现词', () => {
    expect(words).not.toContain('用神')
  })

  it('结果按出现次数降序', () => {
    for (let i = 1; i < co.length; i++) {
      expect(co[i - 1].count).toBeGreaterThanOrEqual(co[i].count)
    }
  })

  it('命中太少时不返回（避免噪声）', () => {
    expect(findCooccurring(hits.slice(0, 2), ['用神'])).toEqual([])
  })
})
