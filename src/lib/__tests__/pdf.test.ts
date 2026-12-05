import { describe, expect, it } from 'vitest'
import { itemsToText } from '../pdf'

/** 造一个 pdf.js 的 TextItem：transform = [a,b,c,d,x,y,...] */
const item = (str: string, x: number, y: number) => ({ str, transform: [1, 0, 0, 1, x, y, 0, 0] })

describe('itemsToText：把 TextItem 还原成阅读顺序', () => {
  it('同一行的碎片按 x 从左到右拼', () => {
    const t = itemsToText([item('者', 80, 700), item('相神', 40, 700)])
    expect(t).toBe('相神者')
  })

  it('不同 y 分成不同行，且从上到下', () => {
    const t = itemsToText([item('第二行', 40, 680), item('第一行', 40, 700)])
    expect(t.split('\n')).toEqual(['第一行', '第二行'])
  })

  it('y 相差 4pt 以内算同一行（防抖动）', () => {
    const t = itemsToText([item('甲', 40, 700), item('乙', 60, 697)])
    expect(t).toBe('甲乙')
  })

  it('y 相差超过 4pt 就分行', () => {
    const t = itemsToText([item('甲', 40, 700), item('乙', 60, 690)])
    expect(t.split('\n')).toHaveLength(2)
  })

  it('空白碎片被丢弃', () => {
    const t = itemsToText([item('相神', 40, 700), item('   ', 60, 700), item('者', 70, 700)])
    expect(t).toBe('相神者')
  })

  it('全空输入返回空串，不报错', () => {
    expect(itemsToText([])).toBe('')
    expect(itemsToText([item('', 0, 0)])).toBe('')
  })

  it('康熙部首会被归一化（否则搜不到）', () => {
    // U+2F64 是部首「用」，与常用字「用」U+7528 肉眼相同
    const t = itemsToText([item('\u2F64\u795E', 40, 700)])
    expect(t).toBe('用神')
  })

  it('中文全角标点保留，不转半角', () => {
    const t = itemsToText([item('相神者，辅用神而成格者也。', 40, 700)])
    expect(t).toBe('相神者，辅用神而成格者也。')
  })
})
