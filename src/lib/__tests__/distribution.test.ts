import { describe, expect, it } from 'vitest'
import { buildDistribution } from '../distribution'
import type { Hit } from '../types'

const mkHit = (b: number, p: number, n = 1): Hit => ({
  b,
  p,
  t: '',
  pos: 0,
  n,
  score: 0,
})

describe('buildDistribution：词在书中的分布', () => {
  it('空命中返回空数组', () => {
    expect(buildDistribution([])).toEqual([])
  })

  it('按书分组', () => {
    const r = buildDistribution([mkHit(0, 10), mkHit(1, 20), mkHit(0, 30)])
    expect(r).toHaveLength(2)
    expect(r.map((x) => x.b).sort()).toEqual([0, 1])
  })

  it('命中多的书排前面', () => {
    const r = buildDistribution([mkHit(0, 10, 1), mkHit(1, 20, 9)])
    expect(r[0].b).toBe(1)
  })

  it('总命中数统计正确', () => {
    const r = buildDistribution([mkHit(0, 10, 3), mkHit(0, 20, 2)])
    expect(r[0].totalHits).toBe(5)
  })

  it('找到命中最集中的那一页', () => {
    const r = buildDistribution([mkHit(0, 10, 1), mkHit(0, 50, 8), mkHit(0, 90, 2)])
    expect(r[0].peakPage).toBe(50)
    expect(r[0].peakCount).toBe(8)
  })

  it('分箱数在合理范围内', () => {
    const hits = Array.from({ length: 40 }, (_, i) => mkHit(0, i * 10, 1))
    const r = buildDistribution(hits, 36)
    expect(r[0].bins.length).toBeLessThanOrEqual(36)
    expect(r[0].bins.length).toBeGreaterThanOrEqual(8)
  })

  it('bins 与 pages 长度一致', () => {
    const r = buildDistribution([mkHit(0, 10), mkHit(0, 100)])
    expect(r[0].bins.length).toBe(r[0].pages.length)
  })

  it('页码区间覆盖命中范围', () => {
    const r = buildDistribution([mkHit(0, 100, 1), mkHit(0, 200, 1)])
    expect(Math.min(...r[0].pages)).toBeGreaterThanOrEqual(100)
    expect(Math.max(...r[0].pages)).toBeLessThanOrEqual(200)
  })

  it('单页命中也能分箱，不除零', () => {
    const r = buildDistribution([mkHit(0, 55, 4)])
    expect(r[0].bins.length).toBeGreaterThan(0)
    expect(r[0].bins.reduce((s, v) => s + v, 0)).toBe(4)
  })

  it('所有命中数之和等于 totalHits', () => {
    const r = buildDistribution([mkHit(0, 10, 2), mkHit(0, 40, 3), mkHit(0, 90, 5)])
    expect(r[0].bins.reduce((s, v) => s + v, 0)).toBe(r[0].totalHits)
  })
})
