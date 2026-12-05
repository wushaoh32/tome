<script lang="ts">
  import { clearStudy, summarize } from '../studyLog'
  import { app } from '../state.svelte'

  let s = $state(summarize())
  let confirming = $state(false)

  const maxCount = $derived(Math.max(1, ...s.recent.map((r) => r.count)))

  function pct(v: number | null): string {
    return v === null ? '—' : Math.round(v * 100) + '%'
  }

  function reset() {
    if (!confirming) {
      confirming = true
      setTimeout(() => (confirming = false), 3000)
      return
    }
    clearStudy()
    s = summarize()
    confirming = false
    app.showToast('学习记录已清空')
  }
</script>

<div class="wrap">
  <div class="hero">
    <div class="streak">
      <em>{s.streak}</em>
      <span>连续学习天数</span>
    </div>
    <div class="today">
      <em>{s.todayCount}</em>
      <span>今日已练{#if s.todayAccuracy !== null} · 正确率 {pct(s.todayAccuracy)}{/if}</span>
    </div>
  </div>

  {#if s.totalCards + s.totalQuiz === 0}
    <div class="none">
      还没有练习记录。<br />
      <span class="sm">去「抽认卡」或「自测」练几道，这里就会有数据。</span>
    </div>
  {:else}
    <div class="charts">
      <div class="h">最近 14 天</div>
      <div class="bars">
        {#each s.recent as r (r.date)}
          <div class="b" title="{r.date}：{r.count} 题">
            <i style="height:{r.count === 0 ? 2 : Math.max(6, (r.count / maxCount) * 100)}%"></i>
          </div>
        {/each}
      </div>
      <div class="axis">
        <span>{s.recent[0]?.date.slice(5)}</span>
        <span>今天</span>
      </div>
    </div>

    <div class="grid">
      <div class="cell">
        <div class="k">本周</div>
        <div class="v">{s.weekCards + s.weekQuiz}</div>
        <div class="d">抽认 {s.weekCards} · 自测 {s.weekQuiz} · 正确 {pct(s.weekAccuracy)}</div>
      </div>
      <div class="cell">
        <div class="k">累计</div>
        <div class="v">{s.totalCards + s.totalQuiz}</div>
        <div class="d">抽认 {s.totalCards} · 自测 {s.totalQuiz} · 正确 {pct(s.totalAccuracy)}</div>
      </div>
    </div>

    {#if s.topWrong.length}
      <div class="wrong">
        <div class="h">最常答错的术语</div>
        {#each s.topWrong as w (w.term)}
          <button class="wrow" onclick={() => { app.query = w.term; app.runSearch(); app.modal = 'none' }}>
            <span class="wt">{w.term}</span>
            <span class="wc">错 {w.count} 次</span>
          </button>
        {/each}
        <div class="tip">点术语可直接回原文看它到底怎么讲。</div>
      </div>
    {/if}
  {/if}

  <div class="foot">
    <button class:arm={confirming} onclick={reset}>
      {confirming ? '再点一次确认清空' : '清空学习记录'}
    </button>
  </div>
</div>

<style>
  .wrap {
    text-align: left;
  }
  .hero {
    display: flex;
    gap: 12px;
    margin-bottom: 16px;
  }
  .streak,
  .today {
    flex: 1;
    padding: 12px 14px;
    background: var(--bg-3);
    border: 1px solid var(--line);
    border-radius: 7px;
  }
  .streak {
    border-color: rgba(205, 174, 116, 0.3);
    background:
      radial-gradient(120% 100% at 50% 0%, rgba(205, 174, 116, 0.1), transparent 65%),
      var(--bg-3);
  }
  em {
    display: block;
    font-style: normal;
    font-family: var(--font-mono);
    font-size: 26px;
    line-height: 1.1;
    color: var(--accent);
  }
  span {
    font-size: 10.5px;
    color: var(--fg-faint);
  }

  .charts {
    margin-bottom: 14px;
  }
  .h {
    font-size: 10.5px;
    letter-spacing: 0.1em;
    color: var(--fg-faint);
    margin-bottom: 7px;
  }
  .bars {
    display: flex;
    align-items: flex-end;
    gap: 3px;
    height: 62px;
    padding: 0 1px;
  }
  .b {
    flex: 1;
    height: 100%;
    display: flex;
    align-items: flex-end;
  }
  .b i {
    display: block;
    width: 100%;
    background: var(--accent-dim);
    border-radius: 1px 1px 0 0;
    opacity: 0.75;
    transition: height 0.3s;
  }
  .b:last-child i {
    opacity: 1;
  }
  .axis {
    display: flex;
    justify-content: space-between;
    margin-top: 4px;
    font-size: 9.5px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }

  .grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin-bottom: 16px;
  }
  .cell {
    padding: 10px 12px;
    border: 1px solid var(--line-soft);
    border-radius: 6px;
  }
  .k {
    font-size: 10px;
    color: var(--fg-faint);
    letter-spacing: 0.1em;
  }
  .v {
    font-family: var(--font-mono);
    font-size: 20px;
    color: var(--fg);
    line-height: 1.3;
  }
  .d {
    font-size: 10px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }

  .wrong {
    border-top: 1px solid var(--line-soft);
    padding-top: 10px;
  }
  .wrow {
    display: flex;
    justify-content: space-between;
    width: 100%;
    padding: 6px 8px;
    margin: 0 -8px;
    border-radius: 4px;
    text-align: left;
  }
  .wrow:hover {
    background: var(--bg-3);
  }
  .wt {
    font-family: var(--font-doc);
    font-size: 13.5px;
    color: var(--fg);
  }
  .wrow:hover .wt {
    color: var(--accent);
  }
  .wc {
    font-size: 10.5px;
    color: #d4736f;
    font-family: var(--font-mono);
  }
  .tip {
    margin-top: 8px;
    font-size: 10.5px;
    color: var(--fg-faint);
  }

  .none {
    padding: 34px 0;
    text-align: center;
    color: var(--fg-faint);
    font-size: 12.5px;
    line-height: 2;
  }
  .sm {
    font-size: 11.5px;
  }
  .foot {
    margin-top: 14px;
    padding-top: 12px;
    border-top: 1px solid var(--line);
  }
  .foot button {
    font-size: 11px;
    color: var(--fg-faint);
    border-bottom: 1px solid var(--line);
  }
  .foot button:hover {
    color: var(--fg-dim);
  }
  .foot button.arm {
    color: #d4736f;
    border-bottom-color: #d4736f;
  }
</style>
