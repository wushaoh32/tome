<script lang="ts">
  import { tick } from 'svelte'
  import { app } from '../state.svelte'
  import type { Hit } from '../types'
  import { snippet, splitHighlight, buildFrags } from '../text'
  import { toggleExcerpt } from '../storage'
  import { getDocumentOptions, getPdfjs } from '../pdfjs'

  let { hit, index = 0 }: { hit: Hit; index?: number } = $props()

  let open = $state(false)
  let fullEl = $state<HTMLElement | null>(null)
  let canvasEl = $state<HTMLCanvasElement | null>(null)
  let showCanvas = $state(false)
  let rendering = $state(false)
  let errMsg = $state('')
  let starred = $state(false)
  let ready = $state(false)

  const bookName = $derived(app.lib?.books[hit.b]?.name ?? '')
  let showAll = $state(false)

  /** 展开时聚焦命中处：只显示命中前后一段，避免每次从头读到尾 */
  const focus = $derived.by(() => {
    const t = hit.t
    if (t.length <= 700) return { text: t, trimmedHead: false, trimmedTail: false }
    const start = Math.max(0, hit.pos - 300)
    const end = Math.min(t.length, hit.pos + 460)
    return { text: t.slice(start, end), trimmedHead: start > 0, trimmedTail: end < t.length }
  })

  const shownText = $derived(showAll ? hit.t : focus.text)
  const segs = $derived(splitHighlight(shownText, app.terms))
  const snipSegs = $derived(splitHighlight(snippet(hit.t, hit.pos), app.terms))

  /** 折叠态：把这一页里各处命中的上下文都列出来 */
  const frags = $derived(buildFrags(hit.t, app.terms, 3))
  const fragSegs = $derived(
    frags.map((f) => ({ ...f, segs: splitHighlight(f.text, app.terms) })),
  )
  const hiddenFragCount = $derived(hit.n - frags.reduce((s2, f) => s2 + f.n, 0))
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

<article class="hit" class:pinned={isPinned} style="animation-delay:{Math.min(index, 12) * 28}ms">
  <div class="meta">
    <span class="bk" title={bookName}>{bookName}</span>
    <span class="pg">第 {hit.p} 页</span>
    <span class="cnt">{hit.n} 处</span>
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
    {#if frags.length > 1}
      {#each fragSegs as f, fi (f.pos)}
        <span class="frag" class:first={fi === 0}>
          {#if fi > 0}<span class="fn">{fi + 1}</span>{/if}
          {#each f.segs as s}{#if s.hit}<mark>{s.text}</mark>{:else}{s.text}{/if}{/each}
        </span>
      {/each}
      {#if hiddenFragCount > 0}
        <span class="morec">另有 {hiddenFragCount} 处，展开看全页</span>
      {/if}
    {:else}
      {#each snipSegs as s}{#if s.hit}<mark>{s.text}</mark>{:else}{s.text}{/if}{/each}
    {/if}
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
    position: relative;
    animation: hitIn 0.32s ease-out both;
    margin: 0 14px 4px;
    padding: 15px 16px 15px 20px;
    border-radius: var(--radius);
    border: 1px solid transparent;
    transition: background 0.14s, border-color 0.14s;
  }
  @keyframes hitIn {
    from {
      opacity: 0;
      transform: translateY(7px);
    }
  }

  /* 书脊线：一条极淡的竖线，像翻开的一页 */
  .hit::before {
    content: '';
    position: absolute;
    left: 7px;
    top: 14px;
    bottom: 14px;
    width: 2px;
    border-radius: 1px;
    background: var(--line);
    transition: background 0.14s;
  }
  .hit:hover::before {
    background: var(--zhu-dim);
  }
  .hit:hover {
    background: var(--bg-2);
    border-color: var(--line);
  }
  .hit.pinned {
    border-color: var(--zhu-dim);
    background: rgba(209, 85, 63, 0.05);
  }
  .meta {
    display: flex;
    align-items: baseline;
    gap: 10px;
    font-size: 11px;
    color: var(--fg-faint);
    margin-bottom: 7px;
    letter-spacing: 0.02em;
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
  /* 命中数是排序依据，给足视觉重量 */
  .cnt {
    color: var(--zhu);
    font-family: var(--font-mono);
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.02em;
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
    color: var(--zhu);
  }
  .act.pin {
    color: var(--zhu);
  }
  .frag {
    display: block;
    position: relative;
    padding-left: 0;
  }
  /* 第二片起换行并加序号，让人看清「这页从几个地方讲到它」 */
  .frag:not(.first) {
    margin-top: 5px;
    padding-left: 18px;
  }
  .fn {
    position: absolute;
    left: 0;
    top: 2px;
    font-family: var(--font-mono);
    font-size: 9px;
    color: var(--zhu);
    opacity: 0.7;
  }
  .morec {
    display: inline-block;
    margin-top: 5px;
    font-family: var(--font-ui);
    font-size: 10.5px;
    color: var(--fg-faint);
  }
  .snip {
    font-family: var(--font-doc);
    font-size: 15.5px;
    line-height: 1.95;
    color: var(--fg);
    cursor: pointer;
  }
  .snip:hover {
    color: var(--accent);
  }
  .more {
    display: block;
    width: 100%;
    margin: 2px 0 4px;
    padding: 4px;
    font-size: 10.5px;
    color: var(--fg-faint);
    border-radius: 3px;
    text-align: center;
  }
  .more:hover {
    color: var(--zhu);
    background: var(--bg-3);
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
