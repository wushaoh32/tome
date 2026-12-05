<script lang="ts">
  import { app } from '../state.svelte'
  import { extractTerms } from '../terms'
  import { buildDictation, judge, type DictationCard, type Verdict } from '../dictation'
  import { logAnswer } from '../studyLog'
  import { sfx } from '../sound'

  let busy = $state(true)
  let cards = $state<DictationCard[]>([])
  let idx = $state(0)
  let input = $state('')
  let verdict = $state<Verdict | null>(null)
  let right = $state(0)
  let closeCount = $state(0)
  let inputEl = $state<HTMLInputElement | null>(null)

  $effect(() => {
    const lib = app.lib
    if (!lib || cards.length) return
    const t = setTimeout(() => {
      cards = buildDictation(extractTerms(lib, 400), 10)
      busy = false
    }, 30)
    return () => clearTimeout(t)
  })

  const card = $derived(cards[idx] ?? null)
  const done = $derived(idx >= cards.length && cards.length > 0)

  function submit() {
    if (!card || verdict) return
    const v = judge(input, card.answer)
    verdict = v
    logAnswer('quiz', v === 'right', card.answer)
    if (v === 'right') {
      right++
      sfx.good(right)
    } else if (v === 'close') {
      closeCount++
      sfx.flip()
    } else {
      sfx.bad()
    }
    setTimeout(
      () => {
        idx++
        input = ''
        verdict = null
        inputEl?.focus()
      },
      v === 'right' ? 700 : 1800,
    )
  }

  function showAnswer() {
    if (!card || verdict) return
    verdict = 'wrong'
    logAnswer('quiz', false, card.answer)
    sfx.bad()
    setTimeout(() => {
      idx++
      input = ''
      verdict = null
    }, 1800)
  }

  function restart() {
    cards = buildDictation(extractTerms(app.lib!, 400), 10)
    idx = 0
    input = ''
    verdict = null
    right = 0
    closeCount = 0
  }

  $effect(() => {
    if (!busy && card && !verdict) inputEl?.focus()
  })
</script>

<svelte:window onkeydown={(e) => e.key === 'Enter' && !verdict && submit()} />

{#if busy}
  <div class="msg">正在准备默写…</div>
{:else if cards.length === 0}
  <div class="msg">
    术语太少（至少 3 个），凑不出默写题。<br />
    <span class="sm">默写题来自术语表，换一本定义句更多的书试试。</span>
  </div>
{:else if done}
  <div class="msg">
    <div class="big">默写完了</div>
    <div class="rate">
      <em>{right}<span class="of"> / {cards.length}</span></em>
      <span>全对{#if closeCount} · 差一点 {closeCount}{/if}</span>
    </div>
    <div class="sm">写对一遍，胜过看十遍。</div>
    <button class="again" onclick={restart}>再来一轮</button>
  </div>
{:else if card}
  <div class="hud">
    <span>第 {idx + 1} / {cards.length} 题</span>
    <span class="pbar"><i style="width:{((idx + 1) / cards.length) * 100}%"></i></span>
    <span>全对 {right}</span>
  </div>

  <div class="stem">
    <div class="ask">补全这个术语</div>
    <div class="blanked">{card.blanked}</div>
    <div class="hint">提示：{card.hint}</div>
  </div>

  <div class="answer" class:right={verdict === 'right'} class:close={verdict === 'close'} class:wrong={verdict === 'wrong'}>
    <input
      bind:this={inputEl}
      bind:value={input}
      placeholder="在这里写出术语…"
      autocomplete="off"
      spellcheck="false"
      disabled={!!verdict}
    />
    {#if verdict === 'right'}
      <span class="tag ok">正确</span>
    {:else if verdict === 'close'}
      <span class="tag near">差一点 · 应是「{card.answer}」</span>
    {:else if verdict === 'wrong'}
      <span class="tag no">应是「{card.answer}」</span>
    {/if}
  </div>

  {#if !verdict}
    <div class="acts">
      <button class="primary" onclick={submit}>确认 <kbd>Enter</kbd></button>
      <button onclick={showAnswer}>想不起来，看答案</button>
    </div>
  {/if}

  <div class="src">{card.book} · 第 {card.page} 页</div>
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
  .rate em {
    display: block;
    font-style: normal;
    font-size: 38px;
    color: var(--accent);
    font-family: var(--font-mono);
    line-height: 1.1;
  }
  .rate .of {
    font-size: 18px;
    color: var(--fg-faint);
  }
  .again {
    margin-top: 18px;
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
    margin-bottom: 14px;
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
    padding: 16px 18px;
    background: var(--bg-3);
    border: 1px solid var(--line);
    border-radius: 8px;
    margin-bottom: 12px;
  }
  .ask {
    font-size: 10.5px;
    color: var(--fg-faint);
    letter-spacing: 0.1em;
    margin-bottom: 9px;
  }
  .blanked {
    font-family: var(--font-doc);
    font-size: 17px;
    line-height: 1.9;
    color: var(--fg);
  }
  .hint {
    margin-top: 8px;
    font-size: 11px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
    letter-spacing: 0.1em;
  }

  .answer {
    position: relative;
  }
  .answer input {
    width: 100%;
    padding: 13px 14px;
    background: var(--bg-2);
    border: 1px solid var(--line);
    border-radius: 6px;
    font-family: var(--font-doc);
    font-size: 17px;
    letter-spacing: 0.08em;
    color: var(--fg);
    transition: border-color 0.15s;
  }
  .answer input:focus {
    border-color: var(--accent-dim);
    outline: none;
  }
  .answer input::placeholder {
    color: var(--fg-faint);
    font-family: var(--font-ui);
    font-size: 12.5px;
    letter-spacing: 0;
  }
  .answer.right input {
    border-color: #6f9c5a;
    background: rgba(111, 156, 90, 0.1);
    color: #a9d18e;
  }
  .answer.close input {
    border-color: #c9a227;
    background: rgba(201, 162, 39, 0.1);
    color: #ddc266;
  }
  .answer.wrong input {
    border-color: #b35c58;
    background: rgba(179, 92, 88, 0.1);
    color: #e08f8b;
  }
  .tag {
    position: absolute;
    right: 10px;
    top: 50%;
    transform: translateY(-50%);
    font-size: 11.5px;
    font-family: var(--font-doc);
  }
  .tag.ok {
    color: #8fbf72;
  }
  .tag.near {
    color: #ddc266;
  }
  .tag.no {
    color: #e08f8b;
  }

  .acts {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-top: 12px;
  }
  .acts button {
    font-size: 12.5px;
    color: var(--fg-dim);
    padding: 8px 16px;
    border: 1px solid var(--line);
    border-radius: 5px;
  }
  .acts button:hover {
    background: var(--bg-3);
    color: var(--fg);
  }
  .acts .primary {
    color: var(--bg);
    background: var(--accent);
    border-color: var(--accent);
    font-weight: 600;
  }
  .acts .primary:hover {
    opacity: 0.9;
    background: var(--accent);
    color: var(--bg);
  }
  kbd {
    margin-left: 6px;
    font-size: 9.5px;
    font-family: var(--font-mono);
    opacity: 0.65;
  }
  .src {
    margin-top: 12px;
    text-align: center;
    font-size: 10px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
</style>
