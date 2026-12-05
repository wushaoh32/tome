import { describe, expect, it } from 'vitest'
import { buildFrags } from '../text'

describe('buildFrags：一页多处命中的上下文', () => {
  it('单处命中只返回一片', () => {
    const t = '八字用神，专求月令。财官印食，此用神之善者也。煞伤劫刃，逆用之。格局分焉，各不相同。'
    const f = buildFrags(t, ['用神'])
    expect(f).toHaveLength(1)
    expect(f[0].text).toContain('用神')
  })

  it('两处相距远的命中各成一片', () => {
    const far = '甲'.repeat(120)
    const t = `用神在开头。${far}用神在结尾。`
    const f = buildFrags(t, ['用神'], 3, 20)
    expect(f.length).toBe(2)
  })

  it('相距很近的两处会被合并成一片', () => {
    const t = '用神者，辅用神者也。'
    const f = buildFrags(t, ['用神'], 3, 48)
    expect(f).toHaveLength(1)
    expect(f[0].n).toBe(2)
  })

  it('片数不超过 limit', () => {
    const parts = Array.from({ length: 8 }, (_, i) => `第${i}段讲用神的事，另有所指。`)
    const t = parts.join('　'.repeat(40))
    expect(buildFrags(t, ['用神'], 3, 15).length).toBeLessThanOrEqual(3)
  })

  it('返回的片段一定包含查询词', () => {
    const t = '前文铺垫很长很长。用神在此。后面还有话。用神又出现一次。'
    for (const f of buildFrags(t, ['用神'])) {
      expect(f.text).toContain('用神')
    }
  })

  it('换行被压缩成空格（避免摘要里出现硬断行）', () => {
    const t = '用神者\n辅用神\n而成格者也'
    const f = buildFrags(t, ['用神'])
    expect(f[0].text).not.toContain('\n')
  })

  it('多个查询词的位置合在一起排序', () => {
    const t = '用神在此。'.repeat(3) + '　'.repeat(30) + '相神在彼。'.repeat(2)
    const f = buildFrags(t, ['用神', '相神'], 3, 25)
    expect(f.length).toBeGreaterThanOrEqual(1)
    // 位置应递增
    for (let i = 1; i < f.length; i++) expect(f[i].pos).toBeGreaterThan(f[i - 1].pos)
  })

  it('空文本返回空', () => {
    expect(buildFrags('', ['用神'])).toEqual([])
  })

  it('无命中的词返回空', () => {
    expect(buildFrags('这里没有那个词', ['用神'])).toEqual([])
  })

  it('空词表返回空，不崩', () => {
    expect(buildFrags('用神在此', [])).toEqual([])
  })

  it('每片的 n 相加不超过页内总命中数', () => {
    const t = '用神用神随便写用神'.repeat(3)
    const f = buildFrags(t, ['用神'], 3, 10)
    const sum = f.reduce((s, x) => s + x.n, 0)
    expect(sum).toBeLessThanOrEqual(9)
  })
})
