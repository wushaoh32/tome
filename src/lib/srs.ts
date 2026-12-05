/** 简化的 SM-2 间隔重复算法（Anki 用的那套） */

export interface CardState {
  /** 难度系数，越小越难 */
  ease: number
  /** 当前间隔（天） */
  interval: number
  /** 连续答对次数 */
  reps: number
  /** 下次到期时间戳 */
  due: number
  /** 遗忘次数 */
  lapses: number
}

const DAY = 86400000
const KEY = 'gsearch.srs'

export function loadStates(): Record<string, CardState> {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') as Record<string, CardState>
  } catch {
    return {}
  }
}

export function saveStates(s: Record<string, CardState>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* 配额满则不持久化 */
  }
}

export function newState(): CardState {
  return { ease: 2.5, interval: 0, reps: 0, due: 0, lapses: 0 }
}

/**
 * 复习一张卡。
 * quality: 0 = 完全不记得，1 = 有印象但没答上，2 = 想了一会儿答对，3 = 轻松答对
 */
export function review(st: CardState, quality: 0 | 1 | 2 | 3): CardState {
  const s: CardState = { ...st }
  const now = Date.now()

  if (quality === 0) {
    s.reps = 0
    s.lapses += 1
    s.interval = 0.007 // 约 10 分钟后重来（当天再练）
    s.ease = Math.max(1.3, s.ease - 0.2)
    s.due = now + s.interval * DAY
    return s
  }

  if (quality === 1) {
    s.reps = 0
    s.interval = 1
    s.ease = Math.max(1.3, s.ease - 0.15)
    s.due = now + DAY
    return s
  }

  // 答对：按 SM-2 递推
  if (s.reps === 0) s.interval = 1
  else if (s.reps === 1) s.interval = 3
  else s.interval = Math.round(s.interval * s.ease)

  if (quality === 2) s.ease = Math.max(1.3, s.ease - 0.05)
  else s.ease = Math.min(3.0, s.ease + 0.08)

  s.reps += 1
  s.due = now + s.interval * DAY
  return s
}

export interface Stats {
  total: number
  due: number
  learned: number
  fresh: number
}

export function stats(terms: string[], states: Record<string, CardState>): Stats {
  const now = Date.now()
  let due = 0
  let learned = 0
  let fresh = 0
  for (const t of terms) {
    const st = states[t]
    if (!st || st.reps === 0) fresh++
    else learned++
    if (!st || st.due <= now) due++
  }
  return { total: terms.length, due, learned, fresh }
}

/** 下次复习：把到期的和没学过的混在一起，没学过的优先 */
export function buildQueue(terms: string[], states: Record<string, CardState>): string[] {
  const now = Date.now()
  const fresh: string[] = []
  const due: string[] = []
  for (const t of terms) {
    const st = states[t]
    if (!st) fresh.push(t)
    else if (st.due <= now) due.push(t)
  }
  return [...fresh, ...due]
}
