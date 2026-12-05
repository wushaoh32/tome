/** 学习记录：每天练了多少、对了多少、哪些词老出错 */

const KEY = 'gsearch.study'

export interface DayLog {
  /** YYYY-MM-DD（本地时区） */
  date: string
  /** 抽认卡答题数 */
  cards: number
  /** 自测题数 */
  quiz: number
  /** 答对次数（两种练习合计） */
  right: number
  /** 答错次数 */
  wrong: number
}

export interface StudyData {
  days: Record<string, DayLog>
  /** 术语 -> 答错次数 */
  wrongTerms: Record<string, number>
}

export function todayStr(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${dd}`
}

export function loadStudy(): StudyData {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<StudyData>
    return { days: raw.days ?? {}, wrongTerms: raw.wrongTerms ?? {} }
  } catch {
    return { days: {}, wrongTerms: {} }
  }
}

function save(data: StudyData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    /* 配额满则放弃持久化，不影响当前会话 */
  }
}

/** 记一笔。kind 区分抽认卡与自测，term 用于错题统计 */
export function logAnswer(kind: 'card' | 'quiz', correct: boolean, term?: string): void {
  const data = loadStudy()
  const d = todayStr()
  const day = data.days[d] ?? { date: d, cards: 0, quiz: 0, right: 0, wrong: 0 }

  if (kind === 'card') day.cards++
  else day.quiz++

  if (correct) day.right++
  else {
    day.wrong++
    if (term) data.wrongTerms[term] = (data.wrongTerms[term] ?? 0) + 1
  }

  data.days[d] = day
  save(data)
}

export interface Summary {
  streak: number
  todayCount: number
  todayAccuracy: number | null
  weekCards: number
  weekQuiz: number
  weekAccuracy: number | null
  totalCards: number
  totalQuiz: number
  totalAccuracy: number | null
  /** 最近 14 天，按日期升序 */
  recent: Array<{ date: string; count: number }>
  topWrong: Array<{ term: string; count: number }>
}

/** 连续学习天数：从今天（或昨天）往前数，中间断一天就停 */
function computeStreak(days: Record<string, DayLog>): number {
  const t = new Date()
  let streak = 0
  // 今天没学但昨天学了，仍算连着——避免早上打开就显示 0
  if (!days[todayStr(t)]) t.setDate(t.getDate() - 1)
  for (;;) {
    const d = todayStr(t)
    const rec = days[d]
    if (!rec) break
    const n = rec.cards + rec.quiz
    if (n === 0) break
    streak++
    t.setDate(t.getDate() - 1)
    if (streak > 3650) break
  }
  return streak
}

export function summarize(): Summary {
  const data = loadStudy()
  const all = Object.values(data.days)
  const t = todayStr()
  const today = data.days[t]

  // 本周（近 7 天，含今天）
  const week: DayLog[] = []
  const cur = new Date()
  for (let i = 0; i < 7; i++) {
    const rec = data.days[todayStr(cur)]
    if (rec) week.push(rec)
    cur.setDate(cur.getDate() - 1)
  }

  const sum = (arr: DayLog[], k: keyof DayLog) => arr.reduce((s, x) => s + (x[k] as number), 0)
  const acc = (r: number, w: number) => (r + w === 0 ? null : r / (r + w))

  const recent: Array<{ date: string; count: number }> = []
  const c2 = new Date()
  for (let i = 13; i >= 0; i--) {
    const d = new Date(c2)
    d.setDate(d.getDate() - i)
    const key = todayStr(d)
    const rec = data.days[key]
    recent.push({ date: key, count: rec ? rec.cards + rec.quiz : 0 })
  }

  return {
    streak: computeStreak(data.days),
    todayCount: today ? today.cards + today.quiz : 0,
    todayAccuracy: today ? acc(today.right, today.wrong) : null,
    weekCards: sum(week, 'cards'),
    weekQuiz: sum(week, 'quiz'),
    weekAccuracy: acc(sum(week, 'right'), sum(week, 'wrong')),
    totalCards: sum(all, 'cards'),
    totalQuiz: sum(all, 'quiz'),
    totalAccuracy: acc(sum(all, 'right'), sum(all, 'wrong')),
    recent,
    topWrong: Object.entries(data.wrongTerms)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([term, count]) => ({ term, count })),
  }
}

export function clearStudy(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {}
}
