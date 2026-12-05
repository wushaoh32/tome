<script lang="ts">
  import { app } from '../state.svelte'

  let q = $state('')
  let idx = $state(0)
  let inputEl = $state<HTMLInputElement | null>(null)

  interface Cmd {
    label: string
    hint?: string
    run: () => void
  }

  const all: Cmd[] = [
    { label: '切换侧边栏', hint: '窗口', run: () => (app.sidebarOpen = !app.sidebarOpen) },
    { label: '切换深色 / 浅色主题', hint: '窗口', run: () => (app.light = !app.light) },
    { label: '概念网络图', hint: '视图', run: () => (app.modal = 'graph') },
    { label: '各家之说', hint: '视图', run: () => (app.modal = 'lenses') },
    { label: '学习记录（统计与错题）', hint: '学习', run: () => (app.modal = 'stats') },
    { label: '默写（补全术语）', hint: '学习', run: () => (app.modal = 'dictation') },
    { label: '自测（十道选择题）', hint: '学习', run: () => (app.modal = 'quiz') },
    { label: '抽认卡（背术语，间隔重复）', hint: '学习', run: () => (app.modal = 'cards') },
    { label: '术语表（自动提取定义）', hint: '视图', run: () => (app.modal = 'terms') },
    { label: '术语谱系（先学哪个）', hint: '视图', run: () => (app.modal = 'termgraph') },
    { label: '同词异解（各家定义对比）', hint: '视图', run: () => (app.modal = 'variants') },
    { label: '重文检测（跨书重复段落）', hint: '视图', run: () => (app.modal = 'dups') },
    { label: '并排对照', hint: '视图', run: () => (app.modal = 'compare') },
    { label: '导出文本（单本 / 全库）', hint: '编辑', run: () => (app.modal = 'export') },
    { label: '打开摘录本', hint: '编辑', run: () => (app.modal = 'excerpt') },
    { label: '清空搜索', hint: '编辑', run: () => { app.query = ''; app.runSearch() } },
    { label: '重新搜索', hint: '编辑', run: () => app.runSearch() },
    { label: '语法与快捷键', hint: '帮助', run: () => (app.modal = 'help') },
    { label: '关于本工具', hint: '帮助', run: () => (app.modal = 'about') },
    { label: '更换文件夹', hint: '书库', run: () => app.clearLibrary() },
  ]

  const list = $derived(
    q.trim() ? all.filter((c) => c.label.includes(q.trim())) : all,
  )

  $effect(() => {
    inputEl?.focus()
  })

  function pick(c: Cmd | undefined) {
    if (!c) return
    app.modal = 'none'
    setTimeout(() => c.run(), 0)
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      idx = Math.min(idx + 1, list.length - 1)
      e.preventDefault()
    } else if (e.key === 'ArrowUp') {
      idx = Math.max(idx - 1, 0)
      e.preventDefault()
    } else if (e.key === 'Enter') {
      pick(list[idx])
      e.preventDefault()
    }
  }
</script>

<div class="palette" role="dialog" aria-label="命令面板">
  <input
    bind:this={inputEl}
    bind:value={q}
    placeholder="输入命令…"
    onkeydown={onKey}
    oninput={() => (idx = 0)}
  />
  <ul>
    {#each list as c, i (c.label)}
      <li>
        <button class:on={i === idx} onmouseenter={() => (idx = i)} onclick={() => pick(c)}>
          <span>{c.label}</span>
          {#if c.hint}<em>{c.hint}</em>{/if}
        </button>
      </li>
    {/each}
    {#if list.length === 0}
      <li class="none">没有匹配的命令</li>
    {/if}
  </ul>
</div>

<style>
  .palette {
    position: fixed;
    top: 18vh;
    left: 50%;
    transform: translateX(-50%);
    width: min(520px, 90vw);
    background: var(--bg-3);
    border: 1px solid var(--line);
    border-radius: 8px;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.55);
    overflow: hidden;
    z-index: 400;
  }
  input {
    width: 100%;
    padding: 14px 16px;
    font-size: 14px;
    color: var(--fg);
    border-bottom: 1px solid var(--line);
  }
  input::placeholder {
    color: var(--fg-faint);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 6px;
    max-height: 320px;
    overflow: auto;
  }
  button {
    display: flex;
    width: 100%;
    justify-content: space-between;
    align-items: center;
    padding: 9px 12px;
    border-radius: 5px;
    font-size: 13px;
    color: var(--fg-dim);
    text-align: left;
  }
  button.on {
    background: var(--sel-bg);
    color: var(--fg);
  }
  em {
    font-style: normal;
    font-size: 10.5px;
    color: var(--fg-faint);
  }
  .none {
    padding: 16px;
    text-align: center;
    color: var(--fg-faint);
    font-size: 12px;
  }
</style>
