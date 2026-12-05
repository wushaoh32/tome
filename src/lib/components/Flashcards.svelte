<script lang="ts">
  import { app } from '../state.svelte'
  import { extractTerms, findExamples, type TermDef } from '../terms'
  import { buildQueue, loadStates, newState, review, saveStates, stats } from '../srs'
  import { sfx } from '../sound'
  import { logAnswer } from '../studyLog'

  interface Game {
    score: number
    xp: number
    level: number
    best: number
  }

  const GAME_KEY = 'gsearch.game'
  function loadGame(): Game {
    try {
      return { score: 0, xp: 0, level: 1, best: 0, ...JSON.parse(localStorage.getItem(GAME_KEY) || '{}') }
    } catch {
      return { score: 0, xp: 0, level: 1, best: 0 }
    }
  }
  function saveGame(g: Game) {
    try {
      localStorage.setItem(GAME_KEY, JSON.stringify(g))
    } catch {}
  }

  let terms = $state<TermDef[] | null>(null)
  let states = $state(loadStates())
  let queue = $state<string[]>([])
  let idx = $state(0)
  let flipped = $state(false)
  let busy = $state(true)
  let graded = $state(0)

  let game = $state<Game>(loadGame())
  let combo = $state(0)
  let comboFlash = $state(0)
  let fx = $state<'' | 'good' | 'bad'>('')
  let levelFlash = $state(false)
  let examples = $state<string[]>([])

  $effect(() => {
    const lib = app.lib
    if (!lib || terms) return
    const t = setTimeout(() => {
      const list = extractTerms(lib, 400)
      terms = list
      queue = buildQueue(list.map((x) => x.term), states)
      busy = false
    }, 30)
    return () => clearTimeout(t)
  })

  $effect(() => {
    const c = current
    if (!flipped || !c || !app.lib) {
      examples = []
      return
    }
    const t = setTimeout(() => {
      examples = findExamples(app.lib!, c.term, 2)
    }, 0)
    return () => clearTimeout(t)
  })

  const current = $derived(
    terms && queue[idx] ? (terms.find((t) => t.term === queue[idx]) ?? null) : null,
  )
  const s = $derived(stats((terms ?? []).map((t) => t.term), states))
  const nextLevelXp = $derived(game.level * 100)

  function reveal() {
    if (flipped) return
    sfx.flip()
    flipped = true
  }

  function grade(q: 0 | 1 | 2 | 3) {
    const term = queue[idx]
    if (!term) return
    const cur = states[term] ?? newState()
    states = { ...states, [term]: review(cur, q) }
    saveStates(states)
    logAnswer('card', q > 0, term)
    graded++

    // —— 计分与反馈 ——
    if (q === 0) {
      combo = 0
      fx = 'bad'
      sfx.bad()
      game = { ...game, score: Math.max(0, game.score - 5) }
    } else {
      combo += 1
      fx = 'good'
      sfx.good(combo)
      const gain = q === 3 ? 12 : q === 2 ? 10 : 6
      const bonus = Math.min(combo - 1, 9) * 2
      const xp = game.xp + gain + bonus
      let lv = game.level
      let x = xp
      if (x >= lv * 100) {
        x -= lv * 100
        lv += 1
        levelFlash = true
        sfx.levelUp()
        setTimeout(() => (levelFlash = false), 1400)
      }
      game = {
        score: game.score + gain + bonus,
        xp: x,
        level: lv,
        best: Math.max(game.best, combo),
      }
      if (combo > 1 && combo % 3 === 0) {
        comboFlash = combo
        sfx.combo()
        setTimeout(() => (comboFlash = 0), 700)
      }
    }
    saveGame(game)

    setTimeout(() => {
      fx = ''
      idx++
      flipped = false
    }, q === 0 ? 380 : 260)
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === ' ') {
      e.preventDefault()
      reveal()
    } else if (flipped && ['1', '2', '3', '4'].includes(e.key)) {
      e.preventDefault()
      grade((Number(e.key) - 1) as 0 | 1 | 2 | 3)
    }
  }

  function restart() {
    idx = 0
    graded = 0
    combo = 0
    queue = buildQueue((terms ?? []).map((t) => t.term), states)
  }
</script>

<svelte:window onkeydown={onKey} />

{#if busy}
  <div class="msg">正在从书里提取术语，准备卡牌…</div>
{:else if !terms || terms.length < 4}
  <div class="msg">
    这本书里能提取到的定义句太少，凑不成卡牌。<br />
    <span class="sm">卡牌来自「X者，Y也」这类句式自动生成。</span>
  </div>
{:else if idx >= queue.length}
  <div class="msg">
    <div class="big">这一轮打完了</div>
    <div class="scoreboard">
      <div><em>{graded}</em><span>本轮</span></div>
      <div><em>{game.score}</em><span>总分</span></div>
      <div><em>{game.best}</em><span>最高连击</span></div>
      <div><em>Lv.{game.level}</em><span>等级</span></div>
    </div>
    <div class="sm">词库 {s.total} 张 · 已掌握 {s.learned} · 未学 {s.fresh}</div>
    <button class="again" onclick={restart}>再来一轮</button>
  </div>
{:else if current}
  <div class="hud">
    <div class="pbar"><i style="width:{((idx + 1) / queue.length) * 100}%"></i></div>
    <div class="nums">
      <span>{idx + 1} / {queue.length}</span>
      <span class="mid">
        {#if combo > 1}<b class="combo">连击 {combo}</b>{/if}
      </span>
      <span>{game.score} 分 · Lv.{game.level}</span>
    </div>
  </div>

  <div class="stage" class:good={fx === 'good'} class:bad={fx === 'bad'}>
    <div class="card" class:flipped role="button" tabindex="0"
         onclick={reveal} onkeydown={(e) => e.key === 'Enter' && reveal()}>
      <div class="face front">
        <div class="corner">术</div>
        <div class="term">{current.term}</div>
        <div class="hintline">轻点翻面 <kbd>空格</kbd></div>
      </div>
      <div class="face back">
        <div class="corner">释</div>
        <div class="term small">{current.term}</div>
        <div class="def">{current.def}</div>
        {#if examples.length}
          <div class="usage">
            <span class="ul">原文用例</span>
            {#each examples as ex (ex)}
              <p>{ex}</p>
            {/each}
          </div>
        {/if}
        <div class="src">{current.book} · 第 {current.page} 页</div>
      </div>
    </div>
    {#if comboFlash}
      <div class="flash">{comboFlash} 连击！</div>
    {/if}
    {#if levelFlash}
      <div class="levelup">Lv.{game.level}</div>
    {/if}
  </div>

  {#if !flipped}
    <button class="reveal" onclick={reveal}>显示释义 <kbd>空格</kbd></button>
  {:else}
    <div class="grades">
      <button class="g0" onclick={() => grade(0)}>忘了<kbd>1</kbd></button>
      <button class="g1" onclick={() => grade(1)}>模糊<kbd>2</kbd></button>
      <button class="g2" onclick={() => grade(2)}>想起<kbd>3</kbd></button>
      <button class="g3" onclick={() => grade(3)}>很熟<kbd>4</kbd></button>
    </div>
  {/if}

  <div class="xp">
    <span>Lv.{game.level}</span>
    <span class="xpbar"><i style="width:{Math.min(100, (game.xp / nextLevelXp) * 100)}%"></i></span>
    <span>{game.xp}/{nextLevelXp}</span>
  </div>
{/if}

<style>
  .msg {
    padding: 44px 0;
    text-align: center;
    color: var(--fg-faint);
    font-size: 12.5px;
    line-height: 2;
  }
  .big {
    font-size: 17px;
    color: var(--fg);
    margin-bottom: 16px;
  }
  .sm {
    font-size: 11.5px;
    color: var(--fg-faint);
  }
  .scoreboard {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 10px;
    margin-bottom: 16px;
  }
  .scoreboard div {
    background: var(--bg-3);
    border: 1px solid var(--line);
    border-radius: 6px;
    padding: 10px 4px;
  }
  .scoreboard em {
    display: block;
    font-style: normal;
    font-size: 17px;
    color: var(--accent);
    font-family: var(--font-mono);
  }
  .scoreboard span {
    font-size: 10px;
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
    margin-bottom: 12px;
  }
  .pbar {
    height: 3px;
    background: var(--line-soft);
    border-radius: 2px;
    overflow: hidden;
  }
  .pbar i {
    display: block;
    height: 100%;
    background: linear-gradient(90deg, var(--accent-dim), var(--accent));
    transition: width 0.3s;
  }
  .nums {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 6px;
    font-size: 10.5px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
  .nums .mid {
    flex: 1;
    text-align: center;
  }
  .combo {
    color: var(--mark-cur);
    font-size: 11.5px;
  }

  /* 3D 翻牌 */
  .stage {
    perspective: 1200px;
    position: relative;
    height: 208px;
  }
  .stage.good {
    animation: rise 0.42s ease-out;
  }
  .stage.bad {
    animation: shake 0.4s cubic-bezier(0.36, 0.07, 0.19, 0.97);
  }
  @keyframes rise {
    0% { transform: translateY(0) scale(1); }
    40% { transform: translateY(-10px) scale(1.015); }
    100% { transform: translateY(0) scale(1); }
  }
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    15% { transform: translateX(-9px); }
    35% { transform: translateX(8px); }
    55% { transform: translateX(-5px); }
    75% { transform: translateX(4px); }
  }
  .card {
    position: relative;
    width: 100%;
    height: 100%;
    transform-style: preserve-3d;
    transition: transform 0.5s cubic-bezier(0.4, 0.15, 0.2, 1);
    cursor: pointer;
  }
  .card.flipped {
    transform: rotateY(180deg);
    cursor: default;
  }
  .face {
    position: absolute;
    inset: 0;
    backface-visibility: hidden;
    border-radius: 10px;
    padding: 20px 22px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    gap: 10px;
    overflow: auto;
    border: 1px solid var(--line);
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.28);
  }
  /* 卡面：术语 */
  .front {
    background:
      radial-gradient(120% 90% at 50% 0%, rgba(205, 174, 116, 0.1), transparent 62%),
      var(--bg-3);
    border-color: rgba(205, 174, 116, 0.28);
  }
  /* 卡背：释义 */
  .back {
    transform: rotateY(180deg);
    background: var(--bg-2);
    align-items: flex-start;
    justify-content: flex-start;
  }
  .corner {
    position: absolute;
    top: 10px;
    left: 12px;
    width: 20px;
    height: 20px;
    display: grid;
    place-items: center;
    font-family: var(--font-doc);
    font-size: 11px;
    color: var(--accent-dim);
    border: 1px solid rgba(205, 174, 116, 0.35);
    border-radius: 3px;
  }
  .term {
    font-family: var(--font-doc);
    font-size: 32px;
    font-weight: 600;
    letter-spacing: 0.12em;
    color: var(--fg);
    text-shadow: 0 1px 12px rgba(205, 174, 116, 0.18);
  }
  .term.small {
    font-size: 17px;
    letter-spacing: 0.08em;
    color: var(--accent);
    align-self: flex-start;
  }
  .def {
    font-family: var(--font-doc);
    font-size: 14px;
    line-height: 1.9;
    color: var(--fg);
    align-self: flex-start;
  }
  .usage {
    align-self: stretch;
    margin-top: 4px;
    padding-top: 8px;
    border-top: 1px dashed var(--line);
  }
  .ul {
    font-size: 9.5px;
    letter-spacing: 0.14em;
    color: var(--fg-faint);
  }
  .usage p {
    margin: 5px 0 0;
    font-family: var(--font-doc);
    font-size: 12px;
    line-height: 1.75;
    color: var(--fg-dim);
  }
  .src {
    margin-top: auto;
    font-size: 10px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
    align-self: flex-start;
  }
  .hintline {
    font-size: 10.5px;
    color: var(--fg-faint);
  }

  .flash {
    position: absolute;
    top: 16px;
    left: 50%;
    transform: translateX(-50%);
    font-size: 20px;
    font-weight: 700;
    color: var(--mark-cur);
    text-shadow: 0 2px 14px rgba(232, 163, 61, 0.5);
    animation: flashUp 0.7s ease-out forwards;
    pointer-events: none;
  }
  @keyframes flashUp {
    0% { opacity: 0; transform: translate(-50%, 12px) scale(0.7); }
    25% { opacity: 1; transform: translate(-50%, 0) scale(1.1); }
    70% { opacity: 1; transform: translate(-50%, -8px) scale(1); }
    100% { opacity: 0; transform: translate(-50%, -24px) scale(0.95); }
  }
  .levelup {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    font-size: 34px;
    font-weight: 700;
    color: var(--accent);
    background: rgba(28, 26, 23, 0.55);
    border-radius: 10px;
    animation: lvFade 1.4s ease-out forwards;
    pointer-events: none;
  }
  @keyframes lvFade {
    0% { opacity: 0; transform: scale(0.8); }
    20% { opacity: 1; transform: scale(1.05); }
    75% { opacity: 1; }
    100% { opacity: 0; }
  }

  .reveal {
    display: block;
    width: 100%;
    margin-top: 12px;
    padding: 9px;
    border: 1px solid var(--line);
    border-radius: 6px;
    font-size: 12.5px;
    color: var(--fg-dim);
  }
  .reveal:hover {
    background: var(--bg-3);
    color: var(--fg);
  }
  .grades {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
    margin-top: 12px;
  }
  .grades button {
    padding: 9px 4px;
    border: 1px solid var(--line);
    border-radius: 6px;
    font-size: 12px;
    color: var(--fg-dim);
    line-height: 1.6;
    transition: 0.12s;
  }
  .grades button:hover {
    background: var(--bg-3);
    color: var(--fg);
    transform: translateY(-1px);
  }
  .g0:hover {
    border-color: #d4736f;
    color: #d4736f;
  }
  .g3:hover {
    border-color: #90bd77;
    color: #90bd77;
  }
  kbd {
    display: block;
    margin-top: 3px;
    font-size: 9.5px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
  .reveal kbd {
    display: inline;
    margin-left: 6px;
  }
  .xp {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 12px;
    font-size: 10px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
  .xpbar {
    flex: 1;
    height: 2px;
    background: var(--line-soft);
    border-radius: 1px;
    overflow: hidden;
  }
  .xpbar i {
    display: block;
    height: 100%;
    background: var(--accent-dim);
    transition: width 0.35s;
  }
</style>
