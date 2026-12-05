<script lang="ts">
  import { app } from '../state.svelte'
  import { extractTerms } from '../terms'
  import { buildQuiz, type Question } from '../quiz'
  import { sfx } from '../sound'
  import { logAnswer } from '../studyLog'

  let busy = $state(true)
  let questions = $state<Question[]>([])
  let idx = $state(0)
  let picked = $state<string | null>(null)
  let right = $state(0)
  let wrongList = $state<Question[]>([])

  $effect(() => {
    const lib = app.lib
    if (!lib || questions.length) return
    const t = setTimeout(() => {
      questions = buildQuiz(extractTerms(lib, 400), 10)
      busy = false
    }, 30)
    return () => clearTimeout(t)
  })

  const q = $derived(questions[idx] ?? null)
  const done = $derived(idx >= questions.length && questions.length > 0)

  function choose(opt: string) {
    if (picked || !q) return
    picked = opt
    const ok = opt === q.answer
    logAnswer('quiz', ok, q.term)
    if (ok) {
      right++
      sfx.good(right)
    } else {
      wrongList = [...wrongList, q]
      sfx.bad()
    }
    setTimeout(() => {
      idx++
      picked = null
    }, opt === q.answer ? 620 : 1500)
  }

  function restart() {
    questions = buildQuiz(extractTerms(app.lib!, 400), 10)
    idx = 0
    right = 0
    wrongList = []
    picked = null
  }

  function onKey(e: KeyboardEvent) {
    if (!q || picked) return
    const n = Number(e.key)
    if (n >= 1 && n <= 4 && q.options[n - 1]) {
      e.preventDefault()
      choose(q.options[n - 1])
    }
  }
</script>

<svelte:window onkeydown={onKey} />

{#if busy}
  <div class="msg">正在出题…</div>
{:else if questions.length === 0}
  <div class="msg">
    术语太少（至少 4 个），凑不成选择题。<br />
    <span class="sm">题目来自术语表，换一本定义句更多的书试试。</span>
  </div>
{:else if done}
  <div class="msg">
    <div class="big">答完了</div>
    <div class="rate">
      <em>{Math.round((right / questions.length) * 100)}%</em>
      <span>{right} / {questions.length} 正确</span>
    </div>
    {#if wrongList.length}
      <div class="wrongs">
        <div class="wh">答错的 {wrongList.length} 题</div>
        {#each wrongList as w (w.answer + w.prompt)}
          <div class="wrow">
            <span class="wp">{w.prompt.length > 26 ? w.prompt.slice(0, 26) + '…' : w.prompt}</span>
            <span class="wa">{w.ask === '这是哪个术语？' ? w.answer : w.answer.slice(0, 18) + '…'}</span>
          </div>
        {/each}
      </div>
    {:else}
      <div class="sm">全对。</div>
    {/if}
    <button class="again" onclick={restart}>再来一轮</button>
  </div>
{:else if q}
  <div class="hud">
    <span>第 {idx + 1} / {questions.length} 题</span>
    <span class="pbar"><i style="width:{((idx + 1) / questions.length) * 100}%"></i></span>
    <span>正确 {right}</span>
  </div>

  <div class="stem">
    <div class="ask">{q.ask}</div>
    <div class="prompt" class:small={q.prompt.length > 20}>{q.prompt}</div>
  </div>

  <div class="opts">
    {#each q.options as opt, i (opt)}
      <button
        class="opt"
        class:right={picked && opt === q.answer}
        class:wrong={picked === opt && opt !== q.answer}
        class:muted={picked && opt !== q.answer && picked !== opt}
        onclick={() => choose(opt)}
        disabled={!!picked}
      >
        <span class="idx">{i + 1}</span>
        <span class="tx">{opt}</span>
      </button>
    {/each}
  </div>

  <div class="srcline">{q.book} · 第 {q.page} 页</div>
{/if}

<style>
  .msg {
    padding: 40px 0;
    text-align: center;
    color: var(--fg-faint);
    font-size: 12.5px;
    line-height: 2;
  }
  .big {
    font-size: 17px;
    color: var(--fg);
    margin-bottom: 14px;
  }
  .sm {
    font-size: 11.5px;
    color: var(--fg-faint);
  }
  .rate {
    margin-bottom: 16px;
  }
  .rate em {
    display: block;
    font-style: normal;
    font-size: 38px;
    color: var(--accent);
    font-family: var(--font-mono);
    line-height: 1.1;
  }
  .rate span {
    font-size: 11.5px;
    color: var(--fg-faint);
  }
  .wrongs {
    text-align: left;
    max-height: 30vh;
    overflow: auto;
    border-top: 1px solid var(--line-soft);
    padding-top: 10px;
    margin-bottom: 8px;
  }
  .wh {
    font-size: 10.5px;
    color: var(--fg-faint);
    margin-bottom: 6px;
    letter-spacing: 0.08em;
  }
  .wrow {
    display: flex;
    gap: 10px;
    padding: 5px 0;
    border-bottom: 1px solid var(--line-soft);
    font-size: 12px;
  }
  .wp {
    flex: 1;
    min-width: 0;
    color: var(--fg-faint);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: var(--font-doc);
  }
  .wa {
    flex: none;
    color: #d4736f;
    font-family: var(--font-doc);
  }
  .again {
    margin-top: 14px;
    padding: 7px 22px;
    border: 1px solid var(--line);
    border-radius: 5px;
    font-size: 12.5px;
    color: var(--fg-dim);
  }
  .again:hover {
    background: var(--bg-3);
    color: var(--fg);
  }

  .hud {
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 10.5px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
    margin-bottom: 16px;
  }
  .pbar {
    flex: 1;
    height: 2px;
    background: var(--line-soft);
    border-radius: 1px;
    overflow: hidden;
  }
  .pbar i {
    display: block;
    height: 100%;
    background: var(--accent-dim);
    transition: width 0.3s;
  }

  .stem {
    min-height: 96px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 8px;
    padding: 16px 18px;
    background:
      radial-gradient(120% 100% at 50% 0%, rgba(205, 174, 116, 0.07), transparent 60%),
      var(--bg-3);
    border: 1px solid rgba(205, 174, 116, 0.22);
    border-radius: 8px;
    margin-bottom: 14px;
  }
  .ask {
    font-size: 10.5px;
    color: var(--fg-faint);
    letter-spacing: 0.1em;
  }
  .prompt {
    font-family: var(--font-doc);
    font-size: 19px;
    line-height: 1.7;
    color: var(--fg);
  }
  .prompt.small {
    font-size: 15px;
  }

  .opts {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .opt {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    border: 1px solid var(--line);
    border-radius: 6px;
    text-align: left;
    font-family: var(--font-doc);
    font-size: 13.5px;
    line-height: 1.7;
    color: var(--fg);
    transition: 0.12s;
  }
  .opt:hover:not(:disabled) {
    background: var(--bg-3);
    border-color: var(--fg-dim);
    transform: translateX(2px);
  }
  .opt:disabled {
    cursor: default;
  }
  .idx {
    flex: none;
    width: 18px;
    height: 18px;
    display: grid;
    place-items: center;
    border-radius: 3px;
    background: var(--bg-2);
    font-size: 10px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
  .tx {
    flex: 1;
    min-width: 0;
  }
  .opt.right {
    border-color: #6f9c5a;
    background: rgba(111, 156, 90, 0.12);
    color: #a9d18e;
  }
  .opt.right .idx {
    background: #6f9c5a;
    color: #10180c;
  }
  .opt.wrong {
    border-color: #b35c58;
    background: rgba(179, 92, 88, 0.12);
    color: #e08f8b;
  }
  .opt.wrong .idx {
    background: #b35c58;
    color: #1a0d0d;
  }
  .opt.muted {
    opacity: 0.42;
  }
  .srcline {
    margin-top: 12px;
    text-align: center;
    font-size: 10px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
</style>
