import type { Library } from './types'

const DB_NAME = 'generic-doc-search'
const STORE = 'libs'
const VERSION = 1

interface CacheRecord {
  key: string
  val: Library
  ts: number
}

let dbPromise: Promise<IDBDatabase> | null = null

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'key' })
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  return dbPromise
}

/**
 * 缓存键：文件夹名 + 索引格式版本 + 文件名哈希。
 * 同名但内容不同的文件夹不会误命中；文本归一化规则变了就 bump 版本，
 * 让旧缓存自动失效、重建一次。
 */
export function cacheKey(folder: string, files: File[]): string {
  const sig = files.map((f) => f.name).join('~')
  let h = 0
  for (let i = 0; i < sig.length; i++) h = (h * 31 + sig.charCodeAt(i)) | 0
  return `${folder}|v2|${h}`
}

export async function cacheGet(key: string): Promise<Library | null> {
  try {
    const db = await openDB()
    return await new Promise((resolve) => {
      const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(key)
      req.onsuccess = () => resolve((req.result as CacheRecord | undefined)?.val ?? null)
      req.onerror = () => resolve(null)
    })
  } catch {
    return null
  }
}

export async function cachePut(key: string, lib: Library): Promise<void> {
  try {
    const db = await openDB()
    const rec: CacheRecord = { key, val: lib, ts: Date.now() }
    db.transaction(STORE, 'readwrite').objectStore(STORE).put(rec)
  } catch {
    /* 存储失败不影响使用 */
  }
}

/** 按文件夹名找最近一次缓存（用于「最近打开」直接进入） */
export async function findCacheByName(folder: string): Promise<Library | null> {
  try {
    const db = await openDB()
    const all = await new Promise<CacheRecord[]>((resolve) => {
      const req = db.transaction(STORE, 'readonly').objectStore(STORE).getAll()
      req.onsuccess = () => resolve((req.result as CacheRecord[]) ?? [])
      req.onerror = () => resolve([])
    })
    const hit = all
      .filter((r) => r.val?.name === folder)
      .sort((a, b) => (b.ts || 0) - (a.ts || 0))[0]
    return hit?.val ?? null
  } catch {
    return null
  }
}
