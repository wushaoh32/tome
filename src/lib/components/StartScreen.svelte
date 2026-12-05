<script lang="ts">
  import { app } from '../state.svelte'
  import { loadRecent } from '../storage'

  let { onPick }: { onPick: (files: FileList) => void } = $props()
  let recent = $state(loadRecent())

  function changed(e: Event) {
    const el = e.currentTarget as HTMLInputElement
    if (el.files && el.files.length) onPick(el.files)
  }
</script>

<div class="start">
  <div class="inner">
    <div class="seal" aria-hidden="true">典</div>

    <h1>典籍检索</h1>
    <p class="sub">把一摞 PDF 变成能查、能背、能考的书库</p>

    <div class="steps">
      <span><em>1</em>选文件夹</span>
      <i></i>
      <span><em>2</em>搜一个词</span>
      <i></i>
      <span><em>3</em>把词背下来</span>
    </div>

    <label class="pick">
      <span>选择书库文件夹</span>
      <input type="file" webkitdirectory multiple onchange={changed} />
    </label>

    <div class="tip">完全离线 · 不上传 · 索引存在本机</div>

    {#if recent.length}
      <div class="recent">
        <div class="rh"><span>最近</span><i></i></div>
        {#each recent.slice(0, 4) as r (r.name)}
          <button class="ri" onclick={() => app.openRecent(r.name)}>
            <span class="rname">{r.name}</span>
            <span class="rmeta">
              {#if r.books}{r.books} 种{/if}{#if r.pages} · {r.pages} 页{/if}
            </span>
            <span class="rgo">→</span>
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>

<style>
  .start {
    flex: 1;
    display: grid;
    place-items: center;
    padding: 32px 24px;
    overflow: auto;
    position: relative;
  }
  /* 背景一层极淡的朱砂光晕，让空白不空 */
  .start::before {
    content: '';
    position: absolute;
    top: 16%;
    left: 50%;
    width: 560px;
    height: 420px;
    transform: translateX(-50%);
    background: radial-gradient(circle, var(--zhu-glow), transparent 68%);
    pointer-events: none;
  }
  .inner {
    position: relative;
    width: min(460px, 100%);
    text-align: center;
    padding-bottom: 16px;
  }

  /* 朱印：整套视觉的落款 */
  .seal {
    width: 68px;
    height: 68px;
    margin: 0 auto 20px;
    display: grid;
    place-items: center;
    font-family: var(--font-doc);
    font-size: 38px;
    font-weight: 600;
    color: var(--zhu);
    border: 2px solid var(--zhu);
    border-radius: 8px;
    transform: rotate(-3deg);
    /* 暗底不用投影表达厚度，靠内发光 + 描边 */
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.04),
      inset 0 0 26px var(--zhu-glow),
      0 0 0 4px rgba(194, 90, 72, 0.05);
  }

  /* 朱印盖下的那一下：大了再收，略带回弹 */
  @keyframes stamp {
    0% {
      transform: rotate(-3deg) scale(2.6);
      opacity: 0;
      filter: blur(3px);
    }
    55% {
      opacity: 1;
      filter: blur(0);
    }
    100% {
      transform: rotate(-3deg) scale(1);
      opacity: 1;
    }
  }

  h1 {
    font-family: var(--font-doc);
    font-size: 36px;
    font-weight: 600;
    letter-spacing: 0.2em;
    margin: 0 0 12px;
    color: var(--fg);
    text-indent: 0.2em;
    animation: rise 0.5s 0.18s ease-out both;
  }
  .sub {
    font-family: var(--font-doc);
    font-size: 12.5px;
    color: var(--fg-faint);
    letter-spacing: 0.08em;
    margin: 0 0 22px;
    animation: rise 0.5s 0.26s ease-out both;
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
  }
  /* 三步说明：把「这工具怎么用」讲清楚，而不是给一句抽象标语 */
  .steps {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    margin-bottom: 26px;
    font-size: 11px;
    color: var(--fg-faint);
  }
  .steps span {
    display: flex;
    align-items: center;
    gap: 5px;
    white-space: nowrap;
  }
  .steps em {
    font-style: normal;
    width: 14px;
    height: 14px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    border: 1px solid var(--line);
    font-size: 8.5px;
    font-family: var(--font-mono);
    color: var(--fg-faint);
  }
  .steps i {
    width: 14px;
    height: 1px;
    background: var(--line);
  }

  .pick {
    display: inline-block;
    padding: 11px 34px;
    border: 1px solid var(--zhu-dim);
    border-radius: 6px;
    cursor: pointer;
    font-size: 13.5px;
    color: var(--zhu);
    letter-spacing: 0.06em;
    transition: 0.16s;
    background: rgba(209, 85, 63, 0.06);
    animation: rise 0.5s 0.34s ease-out both;
  }
  .pick:hover {
    background: var(--zhu);
    color: #fff;
    border-color: var(--zhu);
  }
  .pick input {
    display: none;
  }
  .tip {
    margin-top: 14px;
    font-size: 11px;
    color: var(--fg-faint);
    letter-spacing: 0.04em;
  }

  .recent {
    margin-top: 46px;
    text-align: left;
  }
  .rh {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 6px;
    font-size: 10.5px;
    letter-spacing: 0.18em;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
  .rh i {
    flex: 1;
    height: 1px;
    background: linear-gradient(90deg, var(--line), transparent);
  }
  .ri {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 10px 12px;
    margin-bottom: 4px;
    border: 1px solid transparent;
    border-radius: 6px;
    text-align: left;
    transition: 0.14s;
  }
  .ri:hover {
    background: var(--bg-2);
    border-color: var(--line);
  }
  .rname {
    flex: 1;
    min-width: 0;
    font-size: 12.5px;
    color: var(--fg-dim);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ri:hover .rname {
    color: var(--fg);
  }
  .rmeta {
    flex: none;
    font-size: 10px;
    color: var(--fg-faint);
    font-family: var(--font-mono);
  }
  .rgo {
    flex: none;
    width: 12px;
    font-size: 12px;
    color: var(--fg-faint);
    opacity: 0;
    transform: translateX(-3px);
    transition: 0.14s;
  }
  .ri:hover .rgo {
    opacity: 1;
    transform: none;
    color: var(--zhu);
  }
</style>
