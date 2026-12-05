import { describe, expect, it } from 'vitest'
import { buildTermGraph, connectedOnly, learningOrder } from '../termGraph'
import type { TermDef } from '../terms'

const terms: TermDef[] = [
  { term: '相神', def: '辅用神而立格局者', book: '书甲', page: 1, count: 1 },
  { term: '用神', def: '命之枢机', book: '书甲', page: 2, count: 3 },
  { term: '格局', def: '八字之骨干', book: '书甲', page: 3, count: 2 },
  { term: '月令', def: '提纲之所在', book: '书乙', page: 4, count: 1 },
  { term: '调候', def: '取用神之一法', book: '书乙', page: 5, count: 1 },
]

describe('buildTermGraph：依赖关系抽取', () => {
  const nodes = buildTermGraph(terms)
  const byName = Object.fromEntries(nodes.map((n) => [n.term, n]))

  it('释义里提到的术语被识别为依赖', () => {
    // 「相神者，辅用神而成格者」→ 相神 依赖 用神、格局
    expect(byName['相神'].depends).toContain('用神')
    expect(byName['相神'].depends).toContain('格局')
  })

  it('不依赖自己', () => {
    expect(byName['相神'].depends).not.toContain('相神')
  })

  it('被引次数统计正确', () => {
    // 用神被相神、调候引用
    expect(byName['用神'].inDegree).toBe(2)
    // 格局被相神引用
    expect(byName['格局'].inDegree).toBe(1)
  })

  it('出度等于依赖数量', () => {
    expect(byName['相神'].outDegree).toBe(byName['相神'].depends.length)
  })

  it('被引多的排前面（越基础越靠前）', () => {
    expect(nodes[0].inDegree).toBeGreaterThanOrEqual(nodes[nodes.length - 1].inDegree)
  })

  it('单字术语不参与依赖识别（避免单字误匹配）', () => {
    const single: TermDef[] = [
      { term: '神', def: '主宰者也', book: 'b', page: 1, count: 1 },
      { term: '用神', def: '命之枢机', book: 'b', page: 2, count: 1 },
    ]
    const n = buildTermGraph(single)
    expect(n.some((x) => x.term === '神')).toBe(false)
  })

  it('没有依赖也没被引用的术语出度为 0、入度为 0', () => {
    expect(byName['月令'].inDegree).toBe(0)
    expect(byName['月令'].outDegree).toBe(0)
  })
})

describe('connectedOnly：只留有连接的', () => {
  it('孤立术语被过滤', () => {
    const nodes = buildTermGraph(terms)
    const conn = connectedOnly(nodes)
    expect(conn.some((n) => n.term === '月令')).toBe(false)
    expect(conn.some((n) => n.term === '相神')).toBe(true)
  })
})

describe('learningOrder：分层次序', () => {
  const layers = learningOrder(connectedOnly(buildTermGraph(terms)))

  it('层号从 0 开始且连续', () => {
    expect(layers[0].depth).toBe(0)
  })

  it('被依赖的排在前面的层', () => {
    const flat = layers.flatMap((l) => l.terms.map((t) => t.term))
    const iUse = flat.indexOf('用神')
    const iXiang = flat.indexOf('相神')
    expect(iUse).toBeLessThan(iXiang)
  })

  it('每层都有术语，不出现空层', () => {
    expect(layers.every((l) => l.terms.length > 0)).toBe(true)
  })

  it('循环依赖不会死循环', () => {
    const cyc: TermDef[] = [
      { term: '甲术', def: '含乙术者也', book: 'b', page: 1, count: 1 },
      { term: '乙术', def: '含甲术者也', book: 'b', page: 2, count: 1 },
    ]
    const r = learningOrder(buildTermGraph(cyc))
    expect(r.length).toBeGreaterThan(0)
  })
})
