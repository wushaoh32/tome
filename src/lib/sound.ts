/**
 * 用 Web Audio 现场合成音效，不打包任何音频文件。
 * 浏览器要求先有用户手势才能出声，所以全部由点击 / 按键触发。
 */

let _ctx: AudioContext | null = null

function ac(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!_ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!C) return null
    _ctx = new C()
  }
  if (_ctx.state === 'suspended') void _ctx.resume()
  return _ctx
}

/** 单个音：频率、时长、波形、音量、延迟、是否滑音 */
function tone(
  freq: number,
  dur: number,
  type: OscillatorType = 'sine',
  vol = 0.14,
  delay = 0,
  slideTo?: number,
) {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime + delay
  const osc = c.createOscillator()
  const g = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur)
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.linearRampToValueAtTime(vol, t0 + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(g)
  g.connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.03)
}

/** 噪声脉冲：用于翻牌的「沙」声、答错的闷响 */
function noise(dur: number, vol = 0.08, hp = 1500, delay = 0) {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime + delay
  const len = Math.max(1, Math.floor(c.sampleRate * dur))
  const buf = c.createBuffer(1, len, c.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len)
  const src = c.createBufferSource()
  src.buffer = buf
  const f = c.createBiquadFilter()
  f.type = 'highpass'
  f.frequency.value = hp
  const g = c.createGain()
  g.gain.value = vol
  src.connect(f)
  f.connect(g)
  g.connect(c.destination)
  src.start(t0)
}

export const sfx = {
  /** 翻牌：短促的纸声 */
  flip() {
    noise(0.06, 0.07, 2200)
  },

  /** 答对：三音上行，连击越高起点越高 */
  good(combo = 0) {
    const step = Math.min(combo, 9)
    const base = 523.25 * Math.pow(1.0595, step)
    tone(base, 0.09, 'sine', 0.13, 0)
    tone(base * 1.26, 0.1, 'sine', 0.11, 0.05)
    tone(base * 1.5, 0.15, 'sine', 0.09, 0.1)
  },

  /** 答错：低频下滑 + 闷响 */
  bad() {
    tone(170, 0.24, 'sawtooth', 0.1, 0, 75)
    noise(0.14, 0.05, 350)
  },

  /** 升级：大三和弦琶音 */
  levelUp() {
    ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      tone(f, 0.2, 'triangle', 0.12, i * 0.075),
    )
  },

  /** 连击里程碑：短促的金属感双击 */
  combo() {
    tone(1200, 0.06, 'square', 0.07, 0)
    tone(1600, 0.08, 'square', 0.05, 0.05)
  },
}
