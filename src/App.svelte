<script lang="ts">
  import TopBar from './lib/components/TopBar.svelte'
  import SideBar from './lib/components/SideBar.svelte'
  import StartScreen from './lib/components/StartScreen.svelte'
  import SearchBar from './lib/components/SearchBar.svelte'
  import ResultItem from './lib/components/ResultItem.svelte'
  import Modal from './lib/components/Modal.svelte'
  import ExcerptBody from './lib/components/ExcerptBody.svelte'
  import CompareBody from './lib/components/CompareBody.svelte'
  import ConceptGraph from './lib/components/ConceptGraph.svelte'
  import LensesView from './lib/components/LensesView.svelte'
  import CommandPalette from './lib/components/CommandPalette.svelte'
  import TermList from './lib/components/TermList.svelte'
  import DupList from './lib/components/DupList.svelte'
  import ExportBody from './lib/components/ExportBody.svelte'
  import Flashcards from './lib/components/Flashcards.svelte'
  import Quiz from './lib/components/Quiz.svelte'
  import WordPop from './lib/components/WordPop.svelte'
  import Dashboard from './lib/components/Dashboard.svelte'
  import Dictation from './lib/components/Dictation.svelte'
  import TermGraph from './lib/components/TermGraph.svelte'
  import FailedList from './lib/components/FailedList.svelte'
  import TermVariants from './lib/components/TermVariants.svelte'
  import Distribution from './lib/components/Distribution.svelte'

  import { app } from './lib/state.svelte'
  import { getPdfjs } from './lib/pdfjs'
  import { parseFolder } from './lib/pdf'
  import { cacheGet, cacheKey, cachePut } from './lib/cache'
  import { pushRecent } from './lib/storage'

  const LIMIT = 300

  async function loadFiles(fileList: FileList) {
    const files = [...fileList]
    const folder = files[0]?.webkitRelativePath?.split('/')[0] || '所选文件夹'
    if (!files.some((f) => /\.pdf$/i.test(f.name))) {
      alert('这个文件夹里没有 PDF 文件')
      return
    }

    app.loading = true
    app.progress = { done: 0, total: files.length, current: '' }

    const key = cacheKey(folder, files)
    const pdfs = files
      .filter((f) => /\.pdf$/i.test(f.name))
      .sort((a, b) => a.name.localeCompare(b.name, 'zh'))

    let lib = await cacheGet(key)
    const map = new Map<number, File>()

    if (lib) {
      // 缓存里没有 File 对象，按 fi 回填；不能用顺序猜，有文件被跳过会错位
      lib.books.forEach((bk, i) => {
        const f = pdfs[bk.fi ?? i]
        if (f) map.set(i, f)
      })
      lib = { ...lib, name: folder, fromCache: true, noFiles: false }
    } else {
      const r = await parseFolder(getPdfjs(), files, (p) => (app.progress = p))
      if (!r) {
        app.loading = false
        return
      }
      lib = { ...r.lib, name: folder }
      for (const [k, v] of r.fileMap) map.set(k, v)
      await cachePut(key, lib)
    }

    app.setLibrary(lib, map)
    app.loading = false
    pushRecent({ name: folder, books: lib.books.length, pages: lib.pages.length, ts: Date.now() })
  }

  function jumpMark(dir: number) {
    const full = document.querySelector('.full') as HTMLElement | null
    if (!full) return
    const marks = [...full.querySelectorAll('mark')] as HTMLElement[]
    if (!marks.length) return
    let idx = Number(full.dataset.idx ?? '0')
    idx += dir
    if (idx < 0) idx = marks.length - 1
    if (idx >= marks.length) idx = 0
    full.dataset.idx = String(idx)
    marks.forEach((m) => m.classList.remove('cur'))
    marks[idx].classList.add('cur')
    full.scrollTop = Math.max(0, marks[idx].offsetTop - full.clientHeight / 2)
  }

  let sel = -1
  function moveSel(dir: number) {
    const hits = [...document.querySelectorAll('.hit')] as HTMLElement[]
    if (!hits.length) return
    sel = sel < 0 ? 0 : Math.max(0, Math.min(hits.length - 1, sel + dir))
    hits.forEach((h) => h.classList.remove('sel'))
    hits[sel].classList.add('sel')
    hits[sel].scrollIntoView({ block: 'nearest' })
  }

  function onKeydown(e: KeyboardEvent) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      app.modal = app.modal === 'palette' ? 'none' : 'palette'
      e.preventDefault()
      return
    }
    const t = e.target as HTMLElement | null
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return
    if (e.key === 'Escape') {
      if (app.modal !== 'none') app.modal = 'none'
      return
    }
    if (app.modal !== 'none') return
    if (e.key === 'n' || e.key === 'N') {
      jumpMark(e.key === 'n' ? 1 : -1)
      e.preventDefault()
      return
    }
    if (e.key === 'j' || e.key === 'k') {
      moveSel(e.key === 'j' ? 1 : -1)
      e.preventDefault()
    }
  }

  /** 划词即查：只对正文（.full）里的选中生效 */
  function onMouseUp() {
    const sel = window.getSelection()
    if (!sel || sel.isCollapsed) {
      return
    }
    const text = sel.toString().trim()
    if (!text || text.length > 24 || /^[\s\p{P}]+$/u.test(text)) return
    const anchor = sel.anchorNode as HTMLElement | null
    const holder = anchor?.nodeType === 1 ? anchor : anchor?.parentElement
    if (!holder || !holder.closest('.full')) return
    const card = holder.closest('.hit') as HTMLElement | null
    const rect = sel.getRangeAt(0).getBoundingClientRect()
    app.ensureTermIndex()   // 首次会扫一遍全书，之后走缓存
    app.sel = {
      text,
      x: rect.left,
      y: rect.bottom,
      b: card ? Number(card.dataset.b) : -1,
      p: card ? Number(card.dataset.p) : -1,
    }
  }

  function onMouseDown(e: MouseEvent) {
    if (!(e.target as HTMLElement)?.closest?.('.pop')) app.sel = null
  }

  $effect(() => {
    document.documentElement.classList.toggle('light', app.light)
  })
</script>

<svelte:window onkeydown={onKeydown} onmouseup={onMouseUp} onmousedown={onMouseDown} />

<TopBar />

<div class="row">
  <SideBar />

  {#if app.loading}
    <div class="loading">
      <div class="ptitle">正在解析 <b>{app.progress.done}</b> / <b>{app.progress.total}</b></div>
      <div class="pbar"><i style="width:{app.progress.total ? (app.progress.done / app.progress.total) * 100 : 0}%"></i></div>
      <div class="pfname">{app.progress.current}</div>
      <div class="pnote">按 CPU 核数并发解析，文件多时请稍候。结果会缓存，下次秒开。</div>
    </div>
  {:else if !app.lib}
    <StartScreen onPick={loadFiles} />
  {:else}
    <main>
      <SearchBar />
      <div class="list">
        <Distribution />
        {#if !app.query}
          <div class="empty">输入关键词开始检索</div>
        {:else if !app.hits.length}
          <div class="empty">没有找到匹配的内容</div>
        {:else}
          {#each app.hits.slice(0, LIMIT) as h, i (h.b + ':' + h.p)}
            <ResultItem hit={h} index={i} />
          {/each}
          {#if app.hits.length > LIMIT}
            <div class="more">…还有 {app.hits.length - LIMIT} 页，请加长关键词缩小范围</div>
          {/if}
        {/if}
      </div>
    </main>
  {/if}
</div>

{#if app.modal === 'excerpt'}
  <Modal title="摘录本（{app.excerptCount}）" onclose={() => (app.modal = 'none')}>
    <ExcerptBody />
  </Modal>
{/if}

{#if app.modal === 'compare'}
  <Modal title="并排对照（{app.pinned.length}）" wide onclose={() => (app.modal = 'none')}>
    <CompareBody />
  </Modal>
{/if}

{#if app.modal === 'graph'}
  <Modal title="概念网络图 — {app.query}" onclose={() => (app.modal = 'none')}>
    <ConceptGraph onPick={(w) => { app.query = w; app.runSearch(); app.modal = 'none' }} />
  </Modal>
{/if}

{#if app.modal === 'lenses'}
  <Modal title="各家之说 — {app.query}" wide onclose={() => (app.modal = 'none')}>
    <LensesView />
  </Modal>
{/if}

{#if app.modal === 'terms'}
  <Modal title="术语表 — 自动提取" onclose={() => (app.modal = 'none')}>
    <TermList />
  </Modal>
{/if}

{#if app.modal === 'dups'}
  <Modal title="重文检测 — 跨书重复段落" wide onclose={() => (app.modal = 'none')}>
    <DupList />
  </Modal>
{/if}

{#if app.modal === 'export'}
  <Modal title="导出文本" onclose={() => (app.modal = 'none')}>
    <ExportBody />
  </Modal>
{/if}

{#if app.modal === 'cards'}
  <Modal title="术语抽认卡 — 间隔重复" onclose={() => (app.modal = 'none')}>
    <Flashcards />
  </Modal>
{/if}

{#if app.modal === 'quiz'}
  <Modal title="自测 — 十道选择题" onclose={() => (app.modal = 'none')}>
    <Quiz />
  </Modal>
{/if}

{#if app.modal === 'stats'}
  <Modal title="学习记录" onclose={() => (app.modal = 'none')}>
    <Dashboard />
  </Modal>
{/if}

{#if app.modal === 'dictation'}
  <Modal title="默写 — 补全术语" onclose={() => (app.modal = 'none')}>
    <Dictation />
  </Modal>
{/if}

{#if app.modal === 'variants'}
  <Modal title="同词异解 — 各家怎么讲" wide onclose={() => (app.modal = 'none')}>
    <TermVariants />
  </Modal>
{/if}

{#if app.modal === 'failed'}
  <Modal title="未进入索引的文件" onclose={() => (app.modal = 'none')}>
    <FailedList />
  </Modal>
{/if}

{#if app.modal === 'termgraph'}
  <Modal title="术语谱系 — 先学哪个" wide onclose={() => (app.modal = 'none')}>
    <TermGraph />
  </Modal>
{/if}

{#if app.modal === 'help'}
  <Modal title="语法与快捷键" onclose={() => (app.modal = 'none')}>
    <div class="help">
      <h3>搜索语法</h3>
      <table>
        <tbody>
        <tr><td>空格</td><td>同时包含</td><td><code>伤官 制煞</code></td></tr>
        <tr><td>"引号"</td><td>精确短语</td><td><code>"伤官配印"</code></td></tr>
        <tr><td>-词</td><td>排除含此词的页</td><td><code>谦虚 -女命</code></td></tr>
        <tr><td>书:名</td><td>只在指定文件里搜</td><td><code>书:真诠 用神</code></td></tr>
      </tbody>
      </table>
      <h3>快捷键</h3>
      <table>
        <tbody>
        <tr><td><code>j</code> / <code>k</code></td><td>上下移动选中结果</td></tr>
        <tr><td><code>Enter</code></td><td>展开 / 收起选中项</td></tr>
        <tr><td><code>n</code> / <code>N</code></td><td>页内下一处 / 上一处命中</td></tr>
        <tr><td><code>Esc</code></td><td>清空搜索 / 关闭弹窗</td></tr>
      </tbody>
      </table>
      <h3>说明</h3>
      <p>结果按相关度排序：某页命中越多、越靠前出现，排得越前。</p>
      <p>可搜的只有带文字层的 PDF。扫描件、图片型 PDF 会被跳过（浏览器与桌面端都无法直接 OCR）。</p>
    </div>
  </Modal>
{/if}

{#if app.modal === 'about'}
  <Modal title="关于" onclose={() => (app.modal = 'none')}>
    <div class="help">
      <h3>通用文档检索</h3>
      <p>一个完全离线的本地 PDF 全文检索工具。不上传任何内容，不联网。</p>
      <p>检索在内存中完成，百万字量级约 1 毫秒。索引缓存在本机数据库，二次打开同一书库可直接使用。</p>
      <h3>技术</h3>
      <p>Svelte 5 + TypeScript + Vite，PDF 解析用 pdf.js（Mozilla）。</p>
      <p>对提取文本做了 Unicode NFKC 归一化，解决部分 PDF 把汉字映射成康熙部首（⽤ ≠ 用）导致搜不到的问题。</p>
    </div>
  </Modal>
{/if}

{#if app.modal === 'palette'}
  <CommandPalette />
{/if}

{#if app.toast}
  <div class="toast">{app.toast}</div>
{/if}

<WordPop />

<style>
  .row {
    flex: 1;
    display: flex;
    min-height: 0;
  }
  main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .list {
    flex: 1;
    overflow: auto;
    padding-bottom: 60px;
  }
  /* 正文限宽：一行太长眼睛跑得累，阅读工具必须收窄 */
  .list :global(.hit) {
    max-width: var(--read-w);
    margin-left: auto;
    margin-right: auto;
  }
  .empty {
    padding: 70px 24px;
    text-align: center;
    color: var(--fg-faint);
    font-size: 13px;
  }
  .more {
    padding: 20px;
    text-align: center;
    color: var(--fg-faint);
    font-size: 11.5px;
  }
  .loading {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
  }
  .ptitle {
    font-size: 14px;
  }
  .ptitle b {
    font-family: var(--font-mono);
    color: var(--fg);
  }
  .pbar {
    width: min(440px, 70vw);
    height: 2px;
    background: var(--line);
    margin: 14px 0 12px;
    overflow: hidden;
  }
  .pbar i {
    display: block;
    height: 100%;
    background: var(--fg);
    transition: width 0.2s;
  }
  .pfname {
    font-size: 11.5px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
    max-width: 70vw;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .pnote {
    margin-top: 26px;
    font-size: 11.5px;
    color: var(--fg-faint);
    max-width: 420px;
    text-align: center;
    line-height: 1.9;
  }
  .toast {
    position: fixed;
    left: 50%;
    bottom: 28px;
    transform: translateX(-50%);
    max-width: min(560px, 88vw);
    padding: 11px 18px;
    background: var(--warn-bg);
    color: var(--warn-fg);
    border-left: 2px solid var(--warn-line);
    border-radius: 4px;
    font-size: 12.5px;
    line-height: 1.7;
    box-shadow: 0 8px 28px rgba(0, 0, 0, 0.45);
    z-index: 500;
  }
  .help h3 {
    font-size: 12px;
    color: var(--fg-dim);
    margin: 18px 0 8px;
    font-weight: 600;
  }
  .help h3:first-child {
    margin-top: 0;
  }
  .help table {
    border-collapse: collapse;
    width: 100%;
    font-size: 12.5px;
  }
  .help td {
    padding: 5px 10px 5px 0;
    color: var(--fg-dim);
    vertical-align: top;
  }
  .help td:first-child {
    width: 96px;
    color: var(--fg);
  }
  .help code {
    font-family: var(--font-mono);
    font-size: 11.5px;
    background: var(--bg-3);
    padding: 1px 5px;
    border-radius: 3px;
  }
  .help p {
    font-size: 12.5px;
    color: var(--fg-dim);
    line-height: 1.9;
    margin: 6px 0;
  }
</style>
