import type { Library } from './types'

export interface DupPair {
  a: { b: number; p: number }
  c: { b: number; p: number }
  /** 共同片段数（每个片段 = 一个 10 字窗口） */
  common: number
  /** 占较短一方总片段的比例 */
  ratio: number
  /** 一个共同片段，作为证据 */
  sample: string
}

/** 全是虚词的窗口没有辨识度，必须剔除，否则满屏「之乎者也」 */
const STOP = new Set('之乎者也而以于於为為则則其所以不无無有是所与與及或但然且故乃即就都还還很更最被把让讓从從对對向在到的一了是我你他她它这這那哪'.split(''))

function stopHeavy(w: string): boolean {
  let n = 0
  for (const ch of w) if (STOP.has(ch)) n++
  return n / w.length > 0.6
}

const WIN = 10
/** 出现超过这个次数的窗口视为通用套语，不参与比对 */
const MAX_FREQ = 60

/**
 * 重文检测：找出不同页之间大段重合的地方。
 *
 * 做法：每页切成 10 字滑窗 → 倒排索引（窗口 → 页列表）→
 * 同一个窗口每出现在两页，就给这对页记一笔 → 按共同窗口数排序。
 *
 * 这比逐对页做编辑距离快几个数量级，1100 页在 1-2 秒内完成。
 */
export function detectDuplicates(lib: Library, limit = 40): DupPair[] {
  const pageStrs: string[] = []
  const pageWin: Array<Set<string>> = []

  for (const pg of lib.pages) {
    const t = pg.t.replace(/\s+/g, '')
    const set = new Set<string>()
    for (let i = 0; i + WIN <= t.length; i++) {
      const w = t.slice(i, i + WIN)
      if (stopHeavy(w)) continue
      set.add(w)
    }
    pageStrs.push(t)
    pageWin.push(set)
  }

  // 倒排：窗口 → 出现的页下标
  const inv = new Map<string, number[]>()
  pageWin.forEach((set, idx) => {
    for (const w of set) {
      const arr = inv.get(w)
      if (arr) arr.push(idx)
      else inv.set(w, [idx])
    }
  })

  // 页对累计
  const pairs = new Map<string, { i: number; j: number; n: number; sample: string }>()
  for (const [w, list] of inv) {
    if (list.length < 2 || list.length > MAX_FREQ) continue
    for (let x = 0; x < list.length; x++) {
      for (let y = x + 1; y < list.length; y++) {
        const i = Math.min(list[x], list[y])
        const j = Math.max(list[x], list[y])
        if (i === j) continue
        const key = i + ':' + j
        const cur = pairs.get(key)
        if (cur) cur.n++
        else pairs.set(key, { i, j, n: 1, sample: w })
      }
    }
  }

  const out: DupPair[] = []
  for (const { i, j, n, sample } of pairs.values()) {
    if (n < 12) continue // 少于 12 个窗口（约 21 字）不算重文
    const base = Math.min(pageWin[i].size, pageWin[j].size) || 1
    const ratio = n / base
    if (ratio < 0.15) continue
    out.push({
      a: { b: lib.pages[i].b, p: lib.pages[i].p },
      c: { b: lib.pages[j].b, p: lib.pages[j].p },
      common: n,
      ratio,
      sample,
    })
  }

  out.sort((x, y) => y.ratio - x.ratio || y.common - x.common)
  return out.slice(0, limit)
}
