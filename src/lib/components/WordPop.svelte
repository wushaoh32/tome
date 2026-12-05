<script lang="ts">
  import { app } from '../state.svelte'
  import { sfx } from '../sound'

  const info = $derived.by(() => {
    if (!app.sel) return null
    const w = app.sel.text
    const idx = app.termIndex
    const exact = idx?.get(w) ?? null
    // 选中的若是长句，尝试找包含它的术语
    let loose: { term: string; def: string } | null = null
    if (!exact && idx) {
      for (const [k, v] of idx) {
        if (w.includes(k) && k.length >= 2) {
          loose = v
          break
        }
      }
    }
    return { word: w, entry: exact ?? loose, isDef: !!exact }
  })

  const count = $derived(app.sel ? app.countInLibrary(app.sel.text) : 0)

  function searchIt() {
    if (!app.sel) return
    app.query = app.sel.text
    app.sel = null
    app.runSearch()
  }

  /** 拼成可直接粘进论文的引用格式 */
  function citation(): string {
    if (!app.sel) return ''
    const bk = app.sel.b >= 0 ? app.lib?.books[app.sel.b]?.name ?? '' : ''
    const pg = app.sel.p >= 0 ? app.sel.p : 0
    const src = bk ? `《${bk}》第 ${pg} 页` : ''
    const body = app.sel.text
    return src ? `${src}：“${body}”` : `“${body}”`
  }

  async function copyCite() {
    const text = citation()
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      app.showToast('已复制：' + text.slice(0, 40) + (text.length > 40 ? '…' : ''))
    } catch {
      // 剪贴板被拒（非 https 或未授权），退回到选中文本让人手动复制
      app.showToast('浏览器不允许直接写剪贴板，已把引用放到下面，请手动复制：' + text)
    }
    app.sel = null
  }

  function speakIt() {
    if (!app.sel) return
    const t = app.sel.text
    app.sel = null
    if (!window.speechSynthesis) return
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(t)
    u.lang = 'zh-CN'
    u.rate = 0.85
    window.speechSynthesis.speak(u)
  }
</script>

{#if app.sel && info}
  <div
    class="pop"
    style="left:{Math.min(Math.max(app.sel.x, 12), window.innerWidth - 300)}px; top:{app.sel.y + 8}px"
  >
    <div class="head">
      <span class="w">{info.word.length > 14 ? info.word.slice(0, 14) + '…' : info.word}</span>
      <span class="n">全书 {count} 处</span>
    </div>

    {#if app.sel.b >= 0 && app.lib}
      <div class="src">《{app.lib.books[app.sel.b]?.name}》第 {app.sel.p} 页</div>
    {/if}

    {#if info.entry}
      <div class="def">
        {#if !info.isDef}<em>{info.entry.term}</em> · {/if}{info.entry.def}
      </div>
    {:else if info.word.length > 1}
      <div class="def muted">术语表里没有这个词，可以查它在全书出现的地方。</div>
    {/if}

    <div class="acts">
      <button class="cite" onclick={copyCite}>复制引用</button>
      <button onclick={searchIt}>全书查阅</button>
      <button onclick={speakIt}>读一遍</button>
      <button class="close" onclick={() => (app.sel = null)}>✕</button>
    </div>
  </div>
{/if}

<style>
  .pop {
    position: fixed;
    z-index: 600;
    width: 306px;
    background: var(--bg-3);
    border: 1px solid rgba(205, 174, 116, 0.35);
    border-radius: 7px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.45);
    padding: 10px 12px 8px;
    animation: popIn 0.12s ease-out;
  }
  @keyframes popIn {
    from {
      opacity: 0;
      transform: translateY(-4px);
    }
  }
  .head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 6px;
  }
  .w {
    font-family: var(--font-doc);
    font-size: 15px;
    font-weight: 600;
    color: var(--accent);
    letter-spacing: 0.04em;
  }
  .n {
    flex: none;
    font-size: 10px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
  .def {
    font-family: var(--font-doc);
    font-size: 12.5px;
    line-height: 1.8;
    color: var(--fg);
    max-height: 110px;
    overflow: auto;
  }
  .def.muted {
    color: var(--fg-faint);
    font-family: var(--font-ui);
    font-size: 11.5px;
  }
  .def em {
    font-style: normal;
    color: var(--accent-dim);
  }
  .cite {
    color: var(--zhu) !important;
    border-bottom-color: var(--zhu-dim) !important;
  }
  .src {
    font-size: 10px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
    margin: -2px 0 6px;
  }
  .acts {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-top: 8px;
    padding-top: 7px;
    border-top: 1px solid var(--line);
  }
  .acts button {
    font-size: 11.5px;
    color: var(--fg-dim);
    border-bottom: 1px solid var(--line);
  }
  .acts button:hover {
    color: var(--accent);
    border-bottom-color: var(--accent);
  }
  .acts .close {
    margin-left: auto;
    border: none;
    color: var(--fg-faint);
  }
  .acts .close:hover {
    color: var(--fg);
  }
</style>
