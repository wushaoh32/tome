import type { Book, Library, Page } from './types'
import { normalize } from './text'
import { getDocumentOptions } from './pdfjs'

/**
 * 把 pdf.js 的 TextItem 还原成带换行的文本。
 * PDF 里的 item 是按内容流顺序给的，不一定等于阅读顺序，
 * 所以按 y 聚成行（容差 4pt），行内按 x 排序。
 */
export function itemsToText(items: Array<{ str: string; transform: number[] }>): string {
  const rows: Array<{ y: number; parts: Array<{ x: number; s: string }> }> = []

  for (const it of items) {
    if (!it.str || !it.str.trim()) continue
    const y = it.transform[5]
    const x = it.transform[4]
    let row = rows.find((r) => Math.abs(r.y - y) <= 4)
    if (!row) {
      row = { y, parts: [] }
      rows.push(row)
    }
    row.parts.push({ x, s: it.str })
  }

  rows.sort((a, b) => b.y - a.y)
  const raw = rows
    .map((r) =>
      r.parts
        .sort((a, b) => a.x - b.x)
        .map((o) => o.s)
        .join(''),
    )
    .join('\n')

  return normalize(raw)
}

export interface ParseProgress {
  done: number
  total: number
  current: string
}

/** 解析单个 PDF，返回它的所有非空页 */
async function parseOne(
  pdfjs: typeof import('pdfjs-dist'),
  file: File,
): Promise<Array<{ p: number; t: string }>> {
  const buf = await file.arrayBuffer()
  const doc = await pdfjs.getDocument(getDocumentOptions(new Uint8Array(buf)) as never).promise
  try {
    const out: Array<{ p: number; t: string }> = []
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p)
      const tc = await page.getTextContent()
      const text = itemsToText(tc.items as Array<{ str: string; transform: number[] }>).trim()
      if (text.length > 3) out.push({ p, t: text })
    }
    return out
  } finally {
    await doc.destroy()
  }
}

/**
 * 并发解析整个文件夹。
 * pdf.js 每个文档开一个独立 worker，多文档并行是真并行；
 * 但并发太高会吃内存，按核数取 1–3。
 */
export async function parseFolder(
  pdfjs: typeof import('pdfjs-dist'),
  files: File[],
  onProgress: (p: ParseProgress) => void,
): Promise<{ lib: Library; fileMap: Map<number, File> } | null> {
  const pdfs = files
    .filter((f) => /\.pdf$/i.test(f.name))
    .sort((a, b) => a.name.localeCompare(b.name, 'zh'))

  if (!pdfs.length) return null

  const results: Array<Array<{ p: number; t: string }> | null> = new Array(pdfs.length).fill(null)
  // 记下每个失败的文件和原因 —— 只报「跳过 N 个」等于没说，
  // 用户真正要知道的是「哪一本、为什么」
  const failures: Array<{ name: string; reason: string }> = []
  const concurrency = Math.min(3, Math.max(1, ((navigator.hardwareConcurrency || 4) | 0) - 1))
  let done = 0
  let next = 0

  const runner = async () => {
    for (;;) {
      const i = next++
      if (i >= pdfs.length) return
      onProgress({ done, total: pdfs.length, current: pdfs[i].name })
      try {
        results[i] = await parseOne(pdfjs, pdfs[i])
      } catch (e) {
        console.warn('解析失败', pdfs[i].name, e)
        const msg = ((e as Error)?.message || String(e) || '').toLowerCase()
        let reason = '文件损坏或格式不受支持'
        if (msg.includes('password')) reason = '需要密码，已跳过'
        else if (msg.includes('invalid pdf')) reason = '不是有效的 PDF'
        else if (msg.includes('cmap')) reason = '缺少字符映射表'
        failures.push({ name: pdfs[i].name, reason })
        results[i] = null
      }
      done++
      onProgress({ done, total: pdfs.length, current: pdfs[i].name })
    }
  }
  await Promise.all(Array.from({ length: concurrency }, runner))

  const books: Book[] = []
  const pages: Page[] = []
  const fileMap = new Map<number, File>()
  let skipped = 0

  for (let i = 0; i < pdfs.length; i++) {
    const parsed = results[i]
    if (!parsed || !parsed.length) {
      skipped++
      // 解析过程没抛错、但一页文字都没抽到 —— 多半是扫描件
      if (parsed && !parsed.length && !failures.some((x) => x.name === pdfs[i].name)) {
        failures.push({ name: pdfs[i].name, reason: '没有文字层（可能是扫描件，需先做 OCR）' })
      }
      continue
    }
    const b = books.length
    books.push({ name: pdfs[i].name.replace(/\.pdf$/i, ''), fi: i })
    fileMap.set(b, pdfs[i])
    for (const it of parsed) pages.push({ b, p: it.p, t: it.t })
  }

  return {
    lib: { name: '', books, pages, skipped, total: pdfs.length, failed: failures },
    fileMap,
  }
}
