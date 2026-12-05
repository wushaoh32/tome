<script lang="ts">
  import { tick } from 'svelte'
  import { app } from '../state.svelte'
  import type { Hit } from '../types'
  import { snippet, splitHighlight } from '../text'
  import { toggleExcerpt } from '../storage'
  import { getDocumentOptions, getPdfjs } from '../pdfjs'

  let { hit }: { hit: Hit } = $props()

  let open = $state(false)
  let fullEl = $state<HTMLElement | null>(null)
  let canvasEl = $state<HTMLCanvasElement | null>(null)
  let showCanvas = $state(false)
  let rendering = $state(false)
  let errMsg = $state('')
  let starred = $state(false)
  let ready = $state(false)

  const bookName = $derived(app.lib?.books[hit.b]?.name ?? '')
  const segs = $derived(splitHighlight(hit.t, app.terms))
  const snipSegs = $derived(splitHighlight(snippet(hit.t, hit.pos), app.terms))
  const isPinned = $derived(app.isPinned(hit))

  $effect(() => {
    if (!ready) {
      starred = app.excerptCount >= 0 && hasExcerpt()
      ready = true
    }
  })

  function hasExcerpt(): boolean {
    const raw = localStorage.getItem('gsearch.excerpts')
    if (!raw) return false
    try {
      const list = JSON.parse(raw) as Array<{ book: string; page: number }>
      return list.some((x) => x.book === bookName && x.page === hit.p)
    } catch {
      return false
    }
  }

  function toggleOpen() {
    open = !open
    if (open) {
      requestAnimationFrame(() => {
        if (!fullEl) return
        const m = fullEl.querySelector('mark') as HTMLElement | null
        if (m) fullEl.scrollTop = Math.max(0, m.offsetTop - fullEl.clientHeight * 0.35)
      })
    }
  }

  function onStar(e: MouseEvent) {
    e.stopPropagation()
    const s = Math.max(0, hit.pos - 60)
    const quote = hit.t.slice(s, hit.pos + 140).replace(/\n/g, ' ')
    const added = toggleExcerpt({ book: bookName, page: hit.p, text: quote, ts: Date.now() })
    starred = added
    app.excerptCount = added ? app.excerptCount + 1 : Math.max(0, app.excerptCount - 1)
  }

  function onSpeak(e: MouseEvent) {
    e.stopPropagation()
    if (!window.speechSynthesis) return
    window.speechSynthesis.cancel()
    const s = Math.max(0, hit.pos - 40)
    const u = new SpeechSynthesisUtterance(hit.t.slice(s, hit.pos + 220).replace(/\n/g, '，'))
    u.lang = 'zh-CN'
    u.rate = 0.9
    window.speechSynthesis.speak(u)
  }

  const docCache = new Map<number, any>()

  async function renderPage(e: MouseEvent) {
    e.stopPropagation()
    if (showCanvas) {
      showCanvas = false
      return
    }
    const f = app.fileMap.get(hit.b)
    if (!f) {
      errMsg = '这是缓存的索引，要看原图请重新选择文件夹'
      showCanvas = true
      return
    }
    errMsg = ''
    showCanvas = true
    await tick()
    if (!canvasEl) return
    const cv = canvasEl
    rendering = true
    try {
      const pdfjs = getPdfjs()
      let doc = docCache.get(hit.b)
      if (!doc) {
        const buf = await f.arrayBuffer()
        doc = await pdfjs.getDocument(getDocumentOptions(new Uint8Array(buf)) as never).promise
        if (docCache.size >= 3) {
          const k = docCache.keys().next().value as number
          try {
            await docCache.get(k).destroy()
          } catch {}
          docCache.delete(k)
        }
        docCache.set(hit.b, doc)
      }
      if (hit.p < 1 || hit.p > doc.numPages) {
        errMsg = `页码超出范围（该文件共 ${doc.numPages} 页）`
        return
      }
      const page = await doc.getPage(hit.p)
      const w0 = page.getViewport({ scale: 1 }).width
      const scale = Math.min(2, Math.min(window.innerWidth - 320, 880) / w0)
      const vp = page.getViewport({ scale })
      cv.width = vp.width
      cv.height = vp.height
      await page.render({ canvasContext: cv.getContext('2d')!, viewport: vp }).promise
    } catch (e2) {
      errMsg = '渲染失败：' + (e2 as Error).message
    } finally {
      rendering = false
    }
  }
</script>

<article class="hit" class:pinned={isPinned}>
  <div class="meta">
    <span class="bk" title={bookName}>{bookName}</span>
    <span class="pg">第 {hit.p} 页</span>
    <span class="cnt">本页 {hit.n} 处</span>
    <span class="acts">
      <button class="act" class:on={starred} title="摘录这一处" onclick={onStar}>{starred ? '★' : '☆'}</button>
      <button class="act" title="朗读这一处" onclick={onSpeak}>读</button>
      <button
        class="act"
        class:pin={isPinned}
        title="钉住，用于左右对照"
        onclick={(e) => { e.stopPropagation(); app.togglePin(hit) }}
      >⇄</button>
    </span>
  </div>

  <div class="snip" role="button" tabindex="0" onclick={toggleOpen} onkeydown={(e) => e.key === 'Enter' && toggleOpen()}>
    {#each snipSegs as s}{#if s.hit}<mark>{s.text}</mark>{:else}{s.text}{/if}{/each}
  </div>

  {#if open}
    <pre class="full" bind:this={fullEl}>{#each segs as s}{#if s.hit}<mark>{s.text}</mark>{:else}{s.text}{/if}{/each}</pre>
    <div class="foot">
      <span>本页到此为止 · 共 {hit.t.length} 字</span>
      <button class="link" onclick={renderPage}>{showCanvas ? '收起原页' : '看这一页原图 ↗'}</button>
    </div>
    {#if showCanvas}
      <div class="cvwrap">
        {#if errMsg}
          <div class="err">{errMsg}</div>
        {:else if rendering}
          <div class="err">正在渲染…</div>
        {/if}
        <canvas bind:this={canvasEl} style:display={errMsg || rendering ? 'none' : 'block'}></canvas>
      </div>
    {/if}
  {/if}
</article>

<style>
  .hit {
    padding: 13px 24px 13px 26px;
    border-bottom: 1px solid var(--line-soft);
    border-left: 2px solid transparent;
  }
  .hit:hover {
    background: var(--bg-2);
  }
  .hit.pinned {
    border-left-color: var(--mark-bg);
  }
  .meta {
    display: flex;
    align-items: baseline;
    gap: 10px;
    font-size: 11.5px;
    color: var(--fg-faint);
    margin-bottom: 5px;
  }
  .bk {
    color: var(--fg-dim);
    max-width: 46%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .pg {
    border: 1px solid var(--line);
    border-radius: 3px;
    padding: 0 6px;
    color: var(--fg-dim);
    cursor: default;
  }
  .cnt {
    color: var(--fg-faint);
  }
  .acts {
    margin-left: auto;
    display: flex;
    gap: 2px;
  }
  .act {
    min-width: 22px;
    height: 20px;
    border-radius: 3px;
    font-size: 12px;
    color: var(--fg-faint);
    line-height: 1;
  }
  .act:hover {
    background: var(--bg-3);
    color: var(--fg);
  }
  .act.on {
    color: var(--mark-bg);
  }
  .act.pin {
    color: var(--mark-bg);
  }
  .snip {
    font-family: var(--font-doc);
    font-size: 14.5px;
    line-height: 1.85;
    color: var(--fg);
    cursor: pointer;
  }
  .snip:hover {
    color: var(--accent);
  }
  .full {
    margin: 10px 0 0;
    padding: 12px 14px;
    max-height: 54vh;
    overflow: auto;
    background: var(--bg-2);
    border-left: 2px solid var(--line);
    border-radius: 0 4px 4px 0;
    white-space: pre-wrap;
    font-family: var(--font-doc);
    font-size: 13.5px;
    line-height: 1.9;
    color: var(--fg);
    position: relative;
  }
  .foot {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    margin-top: 7px;
    font-size: 11.5px;
    color: var(--fg-faint);
  }
  .link {
    color: var(--fg-dim);
    border-bottom: 1px solid var(--line);
  }
  .link:hover {
    color: var(--accent);
    border-bottom-color: var(--accent);
  }
  .cvwrap {
    margin-top: 10px;
    text-align: center;
  }
  .cvwrap canvas {
    max-width: 100%;
    border: 1px solid var(--line);
    background: #fff;
  }
  .err {
    font-size: 12px;
    color: var(--warn-fg);
    background: var(--warn-bg);
    border-left: 2px solid var(--warn-line);
    padding: 9px 12px;
    text-align: left;
  }
</style>
