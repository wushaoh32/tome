// pdf.js 在 file:// 下无法 fetch 外部文件，因此：
//   1) worker 源码以字符串内联，运行时转 Blob URL
//   2) CMap 映射表以内联 base64 提供，走自定义 CMapReaderFactory
// 少了 CMap，PyMuPDF / OCR 工具生成的 CID 文字层会一个字都读不出来。
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.js'
// @ts-ignore —— ?raw 由 Vite 处理
import workerCode from 'pdfjs-dist/legacy/build/pdf.worker.min.js?raw'
import { CMAPS } from './cmaps-data'

let initialized = false

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

/** 从内联数据读取 .bcmap（二进制压缩格式，compressionType = 1） */
class InlineCMapReaderFactory {
  // pdf.js 会 new 这个类并传入 { baseUrl, isCompressed }
  constructor(_opts?: unknown) {}
  async fetch({ name }: { name: string }) {
    const data = CMAPS[name]
    if (!data) throw new Error('CMap 缺失: ' + name)
    return { cMapData: base64ToBytes(data), compressionType: 1 }
  }
}

export function getPdfjs(): typeof pdfjsLib {
  if (!initialized) {
    const blob = new Blob([workerCode as string], { type: 'text/javascript' })
    pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(blob)
    initialized = true
  }
  return pdfjsLib
}

export function getDocumentOptions(data: Uint8Array) {
  return {
    data,
    useSystemFonts: true,
    // @ts-ignore —— 内部参数，但源码中确实读取 src.CMapReaderFactory
    CMapReaderFactory: InlineCMapReaderFactory,
  }
}
