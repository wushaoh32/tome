import { describe, it, expect } from 'vitest'
import { countTerm, normalize, snippet, splitHighlight } from '../text'

describe('normalize：康熙部首还原', () => {
  it('把康熙部首区的「⽤」还原成常用汉字「用」', () => {
    // U+2F64 是康熙部首「用」，肉眼与 U+7528 完全一样
    expect(normalize('\u2F64\u795E')).toBe('用神')
  })

  it('全角字母数字转半角', () => {
    expect(normalize('ＡＢＣ１２３')).toBe('ABC123')
  })

  it('中文全角标点必须保留，不能转成半角', () => {
    expect(normalize('相神者，辅用神而成格者也。')).toBe('相神者，辅用神而成格者也。')
    expect(normalize('《子平真诠》曰：「用神」。')).toBe('《子平真诠》曰：「用神」。')
  })

  it('不改变已是正常的汉字', () => {
    expect(normalize('相神者，辅用神而成格者也')).toBe('相神者，辅用神而成格者也')
  })
})

describe('countTerm：不重叠计数', () => {
  it('统计普通出现次数', () => {
    expect(countTerm('相神用神相神', '相神')).toBe(2)
  })

  it('重叠字符不重复计（aaa 里的 aa 只算 1 次）', () => {
    expect(countTerm('aaaa', 'aa')).toBe(2)
  })

  it('空词返回 0，不陷入死循环', () => {
    expect(countTerm('相神', '')).toBe(0)
  })

  it('找不到返回 0', () => {
    expect(countTerm('相神', '调候')).toBe(0)
  })
})

describe('splitHighlight：高亮分段', () => {
  it('无关键词时整段不命中', () => {
    expect(splitHighlight('相神者', [])).toEqual([{ text: '相神者', hit: false }])
  })

  it('单个词命中，切成三段', () => {
    const segs = splitHighlight('八字用神，专求月令', ['用神'])
    expect(segs).toEqual([
      { text: '八字', hit: false },
      { text: '用神', hit: true },
      { text: '，专求月令', hit: false },
    ])
  })

  it('多个词各自命中', () => {
    const segs = splitHighlight('相神辅用神', ['相神', '用神'])
    expect(segs.filter((s) => s.hit).map((s) => s.text)).toEqual(['相神', '用神'])
  })

  it('重叠区间要合并，不能重复切', () => {
    // 「相神」与「神者」在「相神者」上重叠于「神」
    const segs = splitHighlight('相神者', ['相神', '神者'])
    expect(segs).toHaveLength(1)
    expect(segs[0]).toEqual({ text: '相神者', hit: true })
  })

  it('分段拼回去必须与原文完全一致（不能吞字）', () => {
    const src = '八字用神，专求月令，以日干配月令地支，而生克不同，格局分焉。'
    const segs = splitHighlight(src, ['用神', '月令', '格局'])
    expect(segs.map((s) => s.text).join('')).toBe(src)
  })

  it('关键词含正则特殊字符时按字面处理', () => {
    const segs = splitHighlight('a.b', ['.'])
    expect(segs.filter((s) => s.hit).map((s) => s.text)).toEqual(['.'])
  })
})

describe('snippet：取上下文', () => {
  it('中间命中时两端加省略号', () => {
    const s = snippet('一二三四五六七八九十', 5, 2, 2)
    expect(s.startsWith('…')).toBe(true)
    expect(s.endsWith('…')).toBe(true)
  })

  it('开头命中时前面不加省略号', () => {
    const s = snippet('相神者辅用神', 0, 5, 3)
    expect(s.startsWith('…')).toBe(false)
  })

  it('换行被压成空格', () => {
    expect(snippet('上行\n下行', 1, 5, 5)).not.toContain('\n')
  })
})
