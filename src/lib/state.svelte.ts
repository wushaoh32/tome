import type { Hit, Library } from './types'
import { aggregateByBook, parseQuery, search } from './search'
import { findCooccurring, type CooccurItem } from './cooccur'
import { loadExcerpts, pushQuery } from './storage'
import { extractTerms, type TermDef } from './terms'
import { findCacheByName } from './cache'

type ModalKind = 'none' | 'excerpt' | 'compare' | 'help' | 'about' | 'graph' | 'lenses' | 'palette' | 'terms' | 'dups' | 'export' | 'cards' | 'quiz' | 'stats' | 'dictation' | 'termgraph' | 'failed' | 'variants'

class AppState {
  lib = $state<Library | null>(null)
  loading = $state(false)
  progress = $state({ done: 0, total: 0, current: '' })

  query = $state('')
  terms = $state<string[]>([])
  hits = $state<Hit[]>([])
  active = $state<Set<number>>(new Set())
  elapsed = $state(0)
  dist = $state<Array<{ b: number; n: number }>>([])
  cooc = $state<CooccurItem[]>([])

  excerptCount = $state(loadExcerpts().length)
  modal = $state<ModalKind>('none')
  sidebarOpen = $state(true)
  light = $state(false)
  pinned = $state<Hit[]>([])
  toast = $state('')
  /** 划词浮层：选中的词与屏幕坐标 */
  sel = $state<{ text: string; x: number; y: number; b: number; p: number } | null>(null)
  /** 术语索引（懒加载，用于划词即查） */
  termIndex = $state<Map<string, TermDef> | null>(null)
  private toastTimer: ReturnType<typeof setTimeout> | null = null

  /** 书索引 -> File，用于渲染原页；来自缓存时为空 */
  fileMap = new Map<number, File>()

  /** 取术语索引；第一次调用时才扫全书 */
  ensureTermIndex(): Map<string, TermDef> | null {
    if (!this.lib) return null
    if (!this.termIndex) {
      const list = extractTerms(this.lib, 500)
      this.termIndex = new Map(list.map((t) => [t.term, t]))
    }
    return this.termIndex
  }

  /** 在全书里数一个词出现多少次（用于划词浮层） */
  countInLibrary(word: string): number {
    if (!this.lib || !word) return 0
    let n = 0
    for (const p of this.lib.pages) {
      let i = 0
      while ((i = p.t.indexOf(word, i)) >= 0) {
        n++
        i += word.length
        if (n > 9999) return n
      }
    }
    return n
  }

  showToast(msg: string): void {
    this.toast = msg
    if (this.toastTimer) clearTimeout(this.toastTimer)
    this.toastTimer = setTimeout(() => (this.toast = ''), 5000)
  }

  /** 点最近记录：有缓存就直接进（可搜可读，原图需重选文件） */
  async openRecent(name: string): Promise<boolean> {
    const lib = await findCacheByName(name)
    if (!lib) {
      this.showToast(`「${name}」还没有索引缓存。请点「选择文件夹」重新选中它一次，之后就能直接点开了。`)
      return false
    }
    this.setLibrary({ ...lib, name, fromCache: true, noFiles: true })
    return true
  }

  get hasLib(): boolean {
    return this.lib !== null
  }

  setLibrary(lib: Library, fileMap?: Map<number, File>): void {
    this.lib = lib
    this.active = new Set(lib.books.map((_, i) => i))
    this.fileMap = fileMap ?? new Map()
    this.query = ''
    this.hits = []
    this.terms = []
    this.dist = []
    this.cooc = []
    this.pinned = []
    this.termIndex = null
    this.sel = null
  }

  clearLibrary(): void {
    this.lib = null
    this.fileMap = new Map()
    this.query = ''
    this.hits = []
    this.terms = []
    this.dist = []
    this.cooc = []
    this.pinned = []
  }

  toggleBook(i: number): void {
    const next = new Set(this.active)
    if (next.has(i)) next.delete(i)
    else next.add(i)
    this.active = next
    this.runSearch()
  }

  runSearch(): void {
    if (!this.lib) return
    const q = parseQuery(this.query)
    this.terms = q.terms
    if (!q.terms.length) {
      this.hits = []
      this.dist = []
      this.cooc = []
      this.elapsed = 0
      return
    }
    const t0 = performance.now()
    const hits = search(this.lib, q, this.active)
    this.elapsed = performance.now() - t0
    this.hits = hits
    this.dist = aggregateByBook(hits)
    this.cooc = findCooccurring(hits, q.terms)
    if (hits.length) pushQuery(this.query.trim())
  }

  togglePin(hit: Hit): void {
    const book = this.lib?.books[hit.b]?.name ?? ''
    const i = this.pinned.findIndex((x) => x.b === hit.b && x.p === hit.p)
    if (i >= 0) {
      this.pinned = this.pinned.filter((_, k) => k !== i)
      return
    }
    const next = [...this.pinned, hit]
    this.pinned = next.length > 2 ? next.slice(next.length - 2) : next
  }

  isPinned(hit: Hit): boolean {
    return this.pinned.some((x) => x.b === hit.b && x.p === hit.p)
  }
}

export const app = new AppState()
