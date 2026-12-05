import { describe, it, expect } from 'vitest'
import { aggregateByBook, parseQuery, search } from '../search'
import type { Library } from '../types'

const lib: Library = {
  name: '测试书库',
  books: [{ name: '子平真诠' }, { name: '三命通会' }, { name: '滴天髓' }],
  pages: [
    { b: 0, p: 139, t: '八字用神，专求月令。用神既主月令矣，然月令所藏不一，而用神遂有变化。' },
    { b: 0, p: 140, t: '相神者，辅用神而成格者也。用神无相神则孤而无用。' },
    { b: 1, p: 756, t: '论用神：凡看命，先看月令，月令为用神。用神有力则贵。' },
    { b: 2, p: 436, t: '调候者，取用神之一法耳。' },
    { b: 2, p: 437, t: '谦虚谨慎，方能长久。' },
  ],
  skipped: 0,
  total: 3,
}

const all = new Set([0, 1, 2])

describe('parseQuery：查询语法', () => {
  it('空格分隔 = 同时包含', () => {
    expect(parseQuery('用神 月令').terms).toEqual(['用神', '月令'])
  })

  it('引号表示短语，整体作为一个词', () => {
    expect(parseQuery('"辅用神而成格"').terms).toEqual(['辅用神而成格'])
  })

  it('-前缀表示排除，不进入 terms', () => {
    const q = parseQuery('用神 -女命')
    expect(q.terms).toEqual(['用神'])
    expect(q.excludes).toEqual(['女命'])
  })

  it('书:名 提取为限定条件，并从词里移除', () => {
    const q = parseQuery('书:真诠 用神')
    expect(q.bookFilter).toBe('真诠')
    expect(q.terms).toEqual(['用神'])
  })

  it('中文全角冒号也认', () => {
    expect(parseQuery('书：真诠 用神').bookFilter).toBe('真诠')
  })

  it('查询词也做 NFKC 归一化（康熙部首能匹配）', () => {
    expect(parseQuery('\u2F64\u795E').terms).toEqual(['用神'])
  })

  it('空串得到空查询', () => {
    const q = parseQuery('   ')
    expect(q.terms).toEqual([])
  })
})

describe('search：检索', () => {
  it('单词命中并按命中数降序', () => {
    const hits = search(lib, parseQuery('用神'), all)
    expect(hits.length).toBe(4)
    // p139 出现 3 次，应排在最前
    expect(hits[0].p).toBe(139)
    expect(hits[0].n).toBe(3)
  })

  it('多词要求同时包含（AND 语义）', () => {
    const hits = search(lib, parseQuery('用神 相神'), all)
    expect(hits.map((h) => h.p)).toEqual([140])
  })

  it('排除词生效', () => {
    const hits = search(lib, parseQuery('用神 -相神'), all)
    expect(hits.some((h) => h.t.includes('相神'))).toBe(false)
  })

  it('书:名 只在该书里搜', () => {
    const hits = search(lib, parseQuery('书:滴天髓 用神'), all)
    expect(hits.every((h) => h.b === 2)).toBe(true)
    expect(hits).toHaveLength(1)
  })

  it('未勾选的书不参与（active 集合生效）', () => {
    const hits = search(lib, parseQuery('用神'), new Set([0]))
    expect(hits.every((h) => h.b === 0)).toBe(true)
  })

  it('无关键词返回空数组', () => {
    expect(search(lib, parseQuery(''), all)).toEqual([])
  })

  it('查不到时返回空数组而不是报错', () => {
    expect(search(lib, parseQuery('不存在的词'), all)).toEqual([])
  })

  it('pos 指向第一次出现的位置', () => {
    const hits = search(lib, parseQuery('月令'), all)
    const h = hits.find((x) => x.p === 139)!
    expect(h.t.slice(h.pos, h.pos + 2)).toBe('月令')
  })
})

describe('aggregateByBook：命中分布', () => {
  it('按书汇总并降序', () => {
    const hits = search(lib, parseQuery('用神'), all)
    const agg = aggregateByBook(hits)
    expect(agg[0].b).toBe(0) // 子平真诠两页都命中，次数最多
    expect(agg.reduce((s, x) => s + x.n, 0)).toBe(hits.reduce((s, h) => s + h.n, 0))
  })

  it('空命中返回空数组', () => {
    expect(aggregateByBook([])).toEqual([])
  })
})
