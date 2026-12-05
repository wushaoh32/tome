import type { Excerpt, RecentFolder } from './types'

const EX_KEY = 'gsearch.excerpts'
const RECENT_KEY = 'gsearch.recent'
const QUERY_KEY = 'gsearch.queries'

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write(key: string, val: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(val))
  } catch {
    /* 隐私模式或配额满，降级为不持久化 */
  }
}

/* ---------- 摘录本 ---------- */

export function loadExcerpts(): Excerpt[] {
  return read<Excerpt[]>(EX_KEY, []).filter((x) => x && x.book && x.page)
}

export function saveExcerpts(list: Excerpt[]): void {
  write(EX_KEY, list.slice(0, 500))
}

/** 用「书名 + 页码」定位，换文件夹后文件下标会变，不能用下标 */
export function toggleExcerpt(ex: Excerpt): boolean {
  const list = loadExcerpts()
  const i = list.findIndex((x) => x.book === ex.book && x.page === ex.page)
  if (i >= 0) {
    list.splice(i, 1)
    saveExcerpts(list)
    return false
  }
  list.unshift(ex)
  saveExcerpts(list)
  return true
}

export function removeExcerpt(index: number): void {
  const list = loadExcerpts()
  list.splice(index, 1)
  saveExcerpts(list)
}

export function exportMarkdown(list: Excerpt[]): string {
  return (
    '# 摘录本\n\n' +
    list
      .map((x) => `> ${x.text.replace(/\n/g, ' ')}\n\n—— 《${x.book}》第 ${x.page} 页\n`)
      .join('\n')
  )
}

export function downloadText(filename: string, content: string, mime = 'text/markdown;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

/* ---------- 最近打开 ---------- */

export function loadRecent(): RecentFolder[] {
  const raw = read<Array<RecentFolder | string>>(RECENT_KEY, [])
  return raw.map((x) => (typeof x === 'string' ? { name: x } : x)).filter((x) => x?.name)
}

export function pushRecent(rec: RecentFolder): void {
  const list = loadRecent().filter((x) => x.name !== rec.name)
  list.unshift(rec)
  write(RECENT_KEY, list.slice(0, 8))
}

/* ---------- 搜索历史 ---------- */

export function loadQueries(): string[] {
  return read<string[]>(QUERY_KEY, [])
}

export function pushQuery(q: string): void {
  if (!q) return
  const list = loadQueries().filter((x) => x !== q)
  list.unshift(q)
  write(QUERY_KEY, list.slice(0, 10))
}
