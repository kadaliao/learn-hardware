import { cl } from './draw'
import timing from './timing.json'
import type { Film, S, V } from './types'

const TM = timing as Record<string, { at: number[]; end: number }>
/** 每段的起点。没有配音时按字数估一个，保证影片照样能看 */
export function timeline(f: Film) { const t = TM[f.id]; if (t && t.at.length === f.beats.length) return t; const at: number[] = []; let c = 1; for (const b of f.beats) { at.push(c); c += b.say.length * 0.21 + 1.2 } return { at, end: c + 1 } }
export const lengthOf = (f: Film) => timeline(f).end

export function render(x: CanvasRenderingContext2D, f: Film, t: number, T: number, dt: number, v: V, m: Record<string, unknown>, w: number, h: number, poster = false) {
  const { at, end } = timeline(f); let i = 0; while (i < at.length - 1 && t >= at[i + 1]) i++
  const d = (at[i + 1] ?? end) - at[i], on = (k: number, delay = 0, dur = 0.5) => cl((t - at[k] - delay) / dur)
  const s: S = { i, t: Math.max(0, t - at[i]), d, T, dt, v, m, poster, on, during: (a, b) => (t < at[a] || t >= (at[b + 1] ?? 1e9) ? 0 : 1) }
  x.setTransform(w / 1280, 0, 0, h / 720, 0, 0); x.fillStyle = f.bg; x.fillRect(0, 0, 1280, 720)
  // 大色块底纹：印刷网点
  x.save(); x.globalAlpha = 0.07; x.fillStyle = '#fff'; for (let a = 0; a < 32; a++) for (let b = 0; b < 18; b++) { x.beginPath(); x.arc(20 + a * 40, 20 + b * 40, 2.4 + (b / 18) * 5, 0, 7); x.fill() } x.restore()
  f.draw(x, s)
}
export function drawPoster(c: HTMLCanvasElement, f: Film, T = f.poster.t, m: Record<string, unknown> = {}, dt = 0.4) {
  const d = Math.min(2, devicePixelRatio), w = Math.round(c.clientWidth * d), h = Math.round((c.clientWidth * d * 9) / 16)
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h }
  const { at } = timeline(f); render(c.getContext('2d')!, f, at[f.poster.i] + f.poster.t, T, dt, { ...f.v, ...f.solved, ...f.poster.v }, m, w, h, true)
}
/** 旁白按读音写，字幕换成平时看到的写法 */
const WRITE: [string, string][] = [['I 方 C', 'I²C'], ['192 点 168 点 4 点 23 号', '192.168.4.23'], ['二点四吉赫兹', '2.4 GHz'], ['五吉赫兹', '5 GHz'], ['三点三伏', '3.3 伏'], ['三点六伏', '3.6 伏'], ['三点六安', '3.6 安'], ['零点五毫秒', '0.5 毫秒'], ['一点五毫秒', '1.5 毫秒'], ['二点五毫秒', '2.5 毫秒'], ['二十六点五度', '26.5 度'], ['二百六十五', '265'], ['两亿四千万', '2.4 亿'], ['一点八伏', '1.8 伏'], ['四点二五伏', '4.25 伏'], ['四点二伏', '4.2 伏'], ['二百二十伏', '220 伏'], ['六百四乘四百八', '640×480'], ['两千零四十八步', '2048 步'], ['五百一十二步', '512 步'], ['一万六千次', '16000 次'], ['一个 N A N', '一个 nan']]
export const shown = (s: string) => WRITE.reduce((a, [b, c]) => a.replaceAll(b, c), s)
/** 把一段旁白切成短字幕，按字数分配时间 */
export function captions(f: Film) {
  const { at, end } = timeline(f), out: { t: number; s: string }[] = []
  f.beats.forEach((b, i) => { const p: string[] = []; for (const q of shown(b.say).match(/[^。？！：]+[。？！：]?/g) ?? []) { const cur = p[p.length - 1]; if (cur && cur.length + q.length <= 24) p[p.length - 1] = cur + q; else p.push(q) } const L = p.reduce((a, q) => a + q.length + 2, 0), D = ((at[i + 1] ?? end) - at[i]) - (at[i + 1] ? 0.65 : 1.2); let c = at[i]; for (const q of p) { out.push({ t: c, s: q }); c += (D * (q.length + 2)) / L } })
  return out
}
/** 时钟：有声音就跟着声音走，没有声音就自己走 */
export class Clock {
  private a: HTMLAudioElement | null; private t = 0; private last = 0; playing = false; private rate = 1; silent = false
  constructor(src: string, readonly end: number) { this.a = new Audio(); this.a.preload = 'auto'; this.a.addEventListener('error', () => { this.silent = true }); this.get(src); (this.a as unknown as { preservesPitch: boolean }).preservesPitch = true }
  /** 先把整段旁白取到本地再播，这样拖进度条不依赖服务器支持分段请求 */
  private url = ''
  private async get(src: string) {
    const a = this.a!
    try { const q = await fetch(src); if (!q.ok) throw 0; this.url = URL.createObjectURL(await q.blob()) } catch { this.url = '' }
    if (this.a !== a) { if (this.url) URL.revokeObjectURL(this.url); return }
    a.src = this.url || src
    if (this.t > 0) a.currentTime = this.t
    if (this.playing) this.sound()
  }
  private sound() { this.a!.play().catch(e => { if (e?.name === 'NotAllowedError') this.pause(); else if (e?.name !== 'AbortError') this.silent = true }) }
  get now() { return this.t }
  play() { if (this.playing) return; this.playing = true; this.last = performance.now(); const a = this.a!; a.playbackRate = this.rate; if (!this.silent && a.src) { if (Math.abs(a.currentTime - this.t) > 0.05) a.currentTime = this.t; this.sound() } }
  pause() { this.playing = false; this.a!.pause() }
  seek(t: number) { this.t = cl(t, 0, this.end - 0.01); if (!this.silent) this.a!.currentTime = this.t; this.last = performance.now() }
  setRate(r: number) { this.rate = r; this.a!.playbackRate = r }
  setMuted(m: boolean) { this.a!.muted = m }
  /** 声音还在路上 */
  get loading() { return this.playing && !this.silent && this.held > 0.4 }
  private held = 0
  tick() {
    const n = performance.now(), real = Math.min(0.25, (n - this.last) / 1000), a = this.a!; this.last = n
    if (!this.playing) return
    // 声音没准备好就停下来等，免得画面先跑、声音一响又被拉回去；等满 8 秒就改成无声播放
    if (!this.silent && (a.readyState < 3 || a.seeking)) { this.held += real; if (this.held > 8) { this.silent = true; a.pause() } return }
    this.held = 0; this.t += real * this.rate
    if (!this.silent && !a.paused && !a.ended) { const e = a.currentTime - this.t; this.t += Math.abs(e) > 0.35 ? e : e * 0.12 }
    this.t = Math.min(this.t, this.end)
  }
  dispose() { this.pause(); this.a!.removeAttribute('src'); if (this.url) URL.revokeObjectURL(this.url); this.a = new Audio() }
}
