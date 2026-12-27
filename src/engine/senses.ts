import { FONT } from '../cpp/font5x7'

/**
 * 台面上的麦克风听见什么、摄像头看见什么。
 * 默认是这里算出来的声音和画面；用户主动选了“电脑的麦克风 / 摄像头”，界面才会填上 ear 和 eye，数据不离开这个页面。
 */
export const senses: {
  /** 最近的 n 个采样，-1 到 1 */
  ear: ((n: number, rate: number) => Float32Array | null) | null
  /** 当前画面，RGBA */
  eye: ((w: number, h: number) => Uint8ClampedArray | null) | null
} = { ear: null, eye: null }

/* ————— 声音 ————— */
const hash = (i: number) => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return (x - Math.floor(x)) * 2 - 1 }
const VOICE = [1, 0.6, 0.45, 0.5, 0.25, 0.15]

/** 第 t 秒的声音，刻度和 16 位采样一样，满格是 32767 */
export function sound(src: string, t: number, clapAt = -9): number {
  const k = Math.round(t * 16000)
  let v = -120 + hash(k) * 4 // 数字麦克风的零点常常不在 0 上，再加一点底噪
  if (src === 'talk' && Math.sin(t * 0.8) > -0.75) {
    const syl = Math.max(0, Math.sin(16.3 * t + 1.3 * Math.sin(t * 0.9))) ** 0.7, ph = 2 * Math.PI * 140 * t - 90 * Math.cos(1.7 * t)
    for (let j = 0; j < 6; j++) v += syl * 170 * VOICE[j] * Math.sin((j + 1) * ph)
  }
  const d = t - clapAt
  if (d >= 0 && d < 0.09) v += hash(k + 7) * 7000 * Math.exp(-d / 0.014)
  return v
}
export function hear(src: string, from: number, n: number, rate: number, clapAt?: number): number[] {
  if (src === 'live') { const b = senses.ear?.(n, rate); return Array.from({ length: n }, (_, i) => (b ? b[i] * 6500 : 0) - 120) }
  return Array.from({ length: n }, (_, i) => sound(src, from + i / rate, clapAt))
}

/* ————— 画面 ————— */
export const DOOR = '308'
type Cat = { x: number; d: 1 | -1; s: number } | null
const catAt = (t: number): Cat => { const p = t % 11; return p < 4.5 ? { x: -0.7 + p * 1.2, d: 1, s: t } : p > 5.5 && p < 10 ? { x: 4.7 - (p - 5.5) * 1.2, d: -1, s: t } : null }
const ell = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => { const a = (x - cx) / rx, b = (y - cy) / ry; return a * a + b * b < 1 }
const digit = (x: number, y: number) => { // 门牌上的字，5×7 点阵
  const c = Math.floor(x / 6), i = Math.floor(x - c * 6), j = Math.floor(y)
  return c >= 0 && c < DOOR.length && i >= 0 && i < 5 && j >= 0 && j < 7 && ((FONT[(DOOR.charCodeAt(c) - 32) * 5 + i] >> j) & 1) === 1
}
/** 走廊里的一点是什么颜色。画面宽 4、高 3 */
function hall(x: number, y: number, cat: Cat): number {
  if (cat) {
    const u = (x - cat.x) * cat.d, step = Math.sin(cat.s * 9) * 0.07
    if (u > -0.8 && u < 0.85 && y > 1.45 && y < 2.72) {
      if (ell(u, y, 0.6, 2.02, 0.045, 0.05)) return 0x23244a
      if (ell(u, y, 0.52, 2.05, 0.21, 0.19) || (y > 1.76 && y < 1.95 && (Math.abs(u - 0.4) < (y - 1.76) * 0.45 || Math.abs(u - 0.62) < (y - 1.76) * 0.45))) return 0xe8802c
      if (ell(u, y, 0, 2.24, 0.48, 0.23)) return Math.sin(u * 22) > 0.72 ? 0xb85a18 : 0xe8802c
      if (y > 2.24 && y < 2.66 && (Math.abs(u - 0.32 - step) < 0.05 || Math.abs(u - 0.2 + step) < 0.05 || Math.abs(u + 0.26 - step) < 0.05 || Math.abs(u + 0.36 + step) < 0.05)) return 0xe8802c
      if (u < -0.36 && Math.abs(y - (2.1 - Math.sin((-0.36 - u) * 4.2) * 0.42)) < 0.05) return 0xb85a18
    }
  }
  if (x > 1.35 && x < 2.45 && y > 0.42 && y < 2.3) {
    if (y > 0.8 && y < 0.95 && x > 1.74 && x < 2.06) return digit((x - 1.807) / 0.0108, (y - 0.837) / 0.0108) ? 0x23244a : 0xfdfcf8
    if (ell(x, y, 2.3, 1.45, 0.05, 0.05)) return 0xffd02e
    const a = (x - 1.35) / 1.1, b = (y - 0.42) / 1.88
    return a > 0.14 && a < 0.8 && ((b > 0.42 && b < 0.62) || (b > 0.68 && b < 0.92)) ? 0x04727a : 0x0a8a90
  }
  if (x > 1.27 && x < 2.53 && y > 0.34 && y < 2.3) return 0xf7ead2
  if (x > 2.95 && x < 3.65 && y > 0.5 && y < 1.35) return Math.abs(x - 3.3) < 0.03 || Math.abs(y - 0.92) < 0.03 || x < 3 || x > 3.6 || y < 0.55 || y > 1.3 ? 0xf7ead2 : ell(x, y, 3.46, 0.74, 0.1, 0.1) ? 0xfff0a8 : 0x8ecbe8
  if (y > 1.72 && y < 2.36 && Math.abs(x - 0.68) < 0.24 - (y - 1.72) * 0.12) return 0xd9604a
  if (ell(x, y, 0.5, 1.45, 0.13, 0.32) || ell(x, y, 0.86, 1.42, 0.13, 0.34) || ell(x, y, 0.68, 1.28, 0.12, 0.42)) return 0x3a9a5c
  if (y > 2.3) return y < 2.37 ? 0x5e4034 : Math.abs(((x + (y - 2.3) * 0.5) % 0.8) - 0.4) < 0.012 ? 0x6d4a3a : 0x8a6048
  return 0xe9c9a4
}

/** 摄像头前的画面，RGBA。soft 用于拍照：小图里每个格子取四个点平均，更像真的镜头 */
export function paint(view: string, t: number, w: number, h: number, soft = false): Uint8ClampedArray {
  if (view === 'live') { const b = senses.eye?.(w, h); if (b) return b }
  const out = new Uint8ClampedArray(w * h * 4), dark = view === 'dark', gain = view === 'live' ? 0 : dark ? 0.1 : 1, amp = view === 'live' ? 0 : dark ? 34 : 5
  const cat = view === 'cat' ? catAt(t) : null, sx = 4 / w, sy = 3 / h, f = Math.round(t * 1000), ss = soft && w <= 640
  for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o += 4) {
    let r = 0, g = 0, b = 0
    if (gain) {
      if (ss) for (let k = 0; k < 4; k++) { const c = hall((i + (k & 1 ? 0.75 : 0.25)) * sx, (j + (k & 2 ? 0.75 : 0.25)) * sy, cat); r += (c >> 16) / 4; g += ((c >> 8) & 255) / 4; b += (c & 255) / 4 }
      else { const c = hall((i + 0.5) * sx, (j + 0.5) * sy, cat); r = c >> 16; g = (c >> 8) & 255; b = c & 255 }
    }
    let n = (i * 374761393 + j * 668265263 + f * 1274126177) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); n = (((n ^ (n >>> 16)) >>> 24) / 127.5 - 1) * amp
    out[o] = r * gain + n; out[o + 1] = g * gain + n; out[o + 2] = b * gain + n; out[o + 3] = 255
  }
  return out
}
export function grey(rgba: Uint8ClampedArray): Uint8Array { const out = new Uint8Array(rgba.length / 4); for (let i = 0, o = 0; i < out.length; i++, o += 4) out[i] = (rgba[o] * 77 + rgba[o + 1] * 150 + rgba[o + 2] * 29) >> 8; return out }
