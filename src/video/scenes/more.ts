import { arrow, at, box, bubble, cl, disc, ease, face, fade, fan, glow, K, lamp, lerp, mark, path, plot, pop, T, waves } from '../draw'
import { tone } from '../tone'
import type { Film } from '../types'
import { brain } from './make'
import { servoBox } from './move'
import { board } from './radio'

type X = CanvasRenderingContext2D
const PALE = '#ff9a8c'

/* ————— 让板子长出耳朵 ————— */
const voice = (u: number) => Math.sin(u * 19) * 0.55 + Math.sin(u * 47 + 1) * 0.28 + Math.sin(u * 83) * 0.2
const micro = (x: X, X0: number, Y: number, k: number) => at(x, X0, Y, k, () => { box(x, -52, -140, 104, 180, 52, K.grey, K.ink, 7); for (let i = 0; i < 5; i++) path(x, [-32, -104 + i * 28, 32, -104 + i * 28], K.ink, 6); x.beginPath(); x.arc(0, -24, 82, 0.15, Math.PI - 0.15); x.strokeStyle = K.ink; x.lineWidth = 12; x.stroke(); path(x, [0, 60, 0, 116], K.ink, 12); path(x, [-52, 118, 52, 118], K.ink, 14) })
const RATE = [2, 4, 8, 16]
export const mic: Film = {
  id: 'mic', bg: '#0b4668', v: { h: 0, z: 9, k: 3 }, solved: { h: 3, z: 9, k: 0 }, poster: { i: 2, t: 5 },
  beats: [
    { say: '声音，就是空气在推来推去。麦克风里，有一片很薄很薄的膜，跟着空气一起晃。' },
    { say: '你来拍三下手，看看它听见了什么。', stop: { kind: 'tap', until: v => v.h >= 3 && v.z > 0.7, need: 3, hint: '点那双手', targets: [{ x: 220, y: 330, r: 110, name: '拍手', set: v => { v.h = Math.min(3, v.h + 1); v.z = 0; tone.play(1500, 0.03) } }] } },
    { say: '板子每秒钟，要量它一万六千次。每量一次，就记下一个数字。声音，就这样变成了数字。' },
    { say: '要是量得太慢呢？把次数往下拖，看看波形还像不像。', stop: { kind: 'play', ctl: { key: 'k', label: '每秒量多少次', min: 0, max: 3, step: 1, show: v => RATE[v] * 1000 + ' 次' }, until: v => v.k === 0, hint: '拖到最左边' } },
    { say: '细节全丢了，听起来，就像隔着一堵墙。录人说话，一万六千次就够了。' },
    { say: '想让它听懂你说的话，该买哪一种？', stop: { kind: 'choice', o: ['便宜的声音传感器', 'I²S 数字麦克风'], a: 1, no: '它只知道吵不吵，听不出你说了什么。' } },
    { say: '数字麦克风，用三根线把声音送进来。一根打拍子，一根分左右，一根送数字。' },
    { say: '听懂一整句话，要很大的脑子。所以板子只认一个名字，听到了，再把后面的话送到网上去。' },
    { say: '那么没叫它的时候，它听见的，该怎么办？丢掉，不存，也不往外送。这一条，要由你的代码来守。' },
    { say: '给你的桌面小搭子，装上一只真正的耳朵吧。' },
  ],
  draw(x, s) {
    const v = s.v, m = s.m; if (s.i === 1) v.z += s.dt
    const hand = (X0: number, Y: number, gap: number, k = 1) => at(x, X0, Y, k, () => { for (const e of [-1, 1]) at(x, e * (30 + gap), 0, 1, () => { box(x, -30, -40, 60, 130, 26, '#f3c7a5', K.ink, 5); for (let i = 0; i < 3; i++) path(x, [-14 + i * 14, -40, -14 + i * 14, -92], '#f3c7a5', 13); box(x, -36, 80, 72, 60, 10, K.teal, K.ink, 5) }, e * 0.16) })
    if (s.i === 0) { waves(x, 90, 320, s.T * 0.55, 620, -0.5, 0.5, K.volt, 5, 10); const b = Math.sin(s.T * 11) * 24; box(x, 820, 130, 70, 380, 18, K.ink); box(x, 1010, 130, 40, 380, 12, K.grey); x.beginPath(); x.moveTo(930, 140); x.quadraticCurveTo(930 + b * 2, 320, 930, 500); x.strokeStyle = K.volt; x.lineWidth = 12; x.lineCap = 'round'; x.stroke(); T(x, '膜', 930, 570, 46, K.volt, 'center', 'd'); return }
    if (s.i === 1) { const z = v.z, a = z < 0.12 ? 0 : z < 0.3 ? (z - 0.12) * 260 : 48; hand(220, 330, a * 0.8); if (z < 0.35) { glow(x, 220, 300, 200, K.volt, 1 - z * 2.8); T(x, '啪', 220, 170, 80, K.volt, 'center', 'd') } micro(x, 480, 330, 0.9); const q: number[] = (m.w ??= []); m.c = (m.c ?? 0) + s.dt; while (m.c > 1 / 90) { m.c -= 1 / 90; q.push(0.04 * Math.sin(s.T * 60) + (z < 1 ? Math.exp(-z * 7) * Math.sin(z * 150 + q.length) : 0)); if (q.length > 260) q.shift() } box(x, 620, 150, 580, 340, 14, '#0d1530', K.silk, 4); plot(x, q, 640, 170, 540, 300, -1.05, 1.05, K.green, 6, 260); return }
    if (s.i === 2 || s.i === 3 || s.i === 4) {
      const n = s.i === 2 ? 64 : s.i === 3 ? [7, 14, 28, 64][v.k] : s.t < s.d * 0.5 ? 7 : 64, real: number[] = [], off = s.i === 2 ? 0 : 0.4; for (let k = 0; k <= 300; k++) real.push(voice(k / 300 + off)); const W = 1040, X0 = 120, y = (u: number) => 330 - u * 170; box(x, 90, 120, 1100, 420, 14, '#0d1530', K.silk, 4); const show = s.i === 2 ? cl(s.t / (s.d * 0.7)) : 1
      x.beginPath(); real.forEach((u, k) => x.lineTo(X0 + (W * k) / 300, y(u))); x.strokeStyle = '#ffffff44'; x.lineWidth = 7; x.stroke(); x.beginPath(); const pts: [number, number][] = []; for (let k = 0; k <= n; k++) if (k / n <= show) pts.push([X0 + (W * k) / n, y(voice(k / n + off))]); pts.forEach(([a, b]) => x.lineTo(a, b)); x.strokeStyle = n < 20 ? K.red : K.green; x.lineWidth = 7; x.lineJoin = 'round'; x.stroke(); for (const [a, b] of pts) disc(x, a, b, n > 40 ? 5 : 10, K.volt)
      T(x, s.i === 3 ? RATE[v.k] * 1000 + ' 次每秒' : s.i === 2 ? '16000 次每秒' : n < 20 ? '像隔着一堵墙' : '说话，够用了', 640, 100, 46, K.volt, 'center', s.i === 4 ? 'd' : 'b', 700); if (s.i === 2 && pts.length) { const [a, b] = pts[pts.length - 1]; box(x, Math.min(a, 1060) + 8, b - 60, 96, 48, 8, K.volt); T(x, String(Math.round(voice((pts.length - 1) / n) * 900)), Math.min(a, 1060) + 56, b - 24, 32, K.ink, 'center', 'c') } return
    }
    if (s.i === 5) { for (const [X0, n] of [[340, '声音传感器'], [940, 'I²S 数字麦克风']] as const) { box(x, X0 - 220, 130, 440, 400, 18, K.silk, K.ink, 6); T(x, n, X0, 196, 44, K.ink, 'center', 'b', 700) } const on = Math.sin(s.T * 4) > 0; box(x, 190, 240, 300, 200, 10, '#0d1530'); path(x, [200, on ? 280 : 400, 480, on ? 280 : 400], K.red, 10); T(x, on ? '吵' : '不吵', 340, 500, 44, '#c4281c', 'center', 'd'); box(x, 790, 240, 300, 200, 10, '#0d1530'); const a: number[] = []; for (let k = 0; k <= 120; k++) a.push(voice(k / 120 + s.T * 0.14)); plot(x, a, 800, 260, 280, 160, -1.05, 1.05, K.green, 6); T(x, '每一点起伏', 940, 500, 44, '#0c5a3a', 'center', 'd'); return }
    if (s.i === 6) { micro(x, 220, 320, 1.15); board(x, 1080, 330, 1.35); ([['打拍子', 'SCK', K.volt, 3.4], ['分左右', 'WS', K.teal, 4.7], ['送数字', 'SD', K.green, 6]] as const).forEach(([n, p, c, d], k) => { const y = 200 + k * 130, q = s.on(6, d * 0.8); path(x, [330, y, 930, y], K.ink, 20); fade(x, q, () => { path(x, [330, y, 930, y], c, 10); for (let i = 0; i < 9; i++) { const u = ((s.T * 0.3 + i / 9) % 1), X0 = lerp(350, 910, u); if (k === 0) box(x, X0 - 10, y - 13, 20, 26, 3, i % 2 ? c : K.ink); if (k === 1) T(x, i % 2 ? '右' : '左', X0, y + 12, 32, K.silk, 'center', 'b', 700); if (k === 2) T(x, String((i * 7) % 2), X0, y + 14, 38, K.silk, 'center', 'c') } T(x, n, 630, y - 32, 40, c, 'center', 'd'); T(x, p, 860, y - 30, 30, c, 'center', 'c') }) }); return }
    if (s.i === 7) { const u = (s.T % 5) / 5, hear = u > 0.24; bubble(x, 230, 170, u < 0.4 ? '小搭子！' : '今天冷不冷？', 0, 40); disc(x, 230, 320, 56, '#f3c7a5'); box(x, 146, 386, 168, 150, 42, K.teal); board(x, 620, 330, 1.25, hear ? 'wow' : 'off'); if (hear) T(x, '在叫我', 620, 100, 42, K.volt, 'center', 'd'); if (u > 0.45) { const q = cl((u - 0.45) / 0.3); box(x, lerp(730, 900, ease(q)) - 40, 300, 80, 52, 8, K.volt, K.ink, 5) } brain(x, 1060, 320, 1.05, s.T); T(x, '网上的大脑', 1060, 480, 40, K.silk, 'center', 'd'); return }
    if (s.i === 8) { board(x, 330, 320, 1.35, 'off'); for (let k = 0; k < 6; k++) { const u = (s.T * 0.35 + k / 6) % 1; fade(x, 1 - u, () => at(x, 520 + u * 230, 250 + u * 230, 1, () => { box(x, -60, -24, 120, 50, 8, K.silk); path(x, [-44, 2, -30, -10, -14, 12, 2, -12, 18, 8, 44, 0], K.ink, 5) }, u * 0.6)) } at(x, 800, 490, 1, () => { x.beginPath(); x.moveTo(-70, -60); x.lineTo(70, -60); x.lineTo(54, 74); x.lineTo(-54, 74); x.closePath(); x.fillStyle = K.grey; x.fill(); x.strokeStyle = K.ink; x.lineWidth = 7; x.stroke() }); (['不存', '不送', '直接丢掉'] as const).forEach((n, k) => fade(x, s.on(8, 4 + k * 0.8), () => T(x, n, 1050, 230 + k * 96, 56, K.volt, 'center', 'd'))); return }
    waves(x, 150, 320, s.T * 0.6, 380, -0.5, 0.5, K.volt, 4, 10); at(x, 700, 340, 1.35, () => { glow(x, 0, 0, 260, K.teal, 0.5); box(x, -150, -120, 300, 240, 50, '#e9e4f5', K.ink, 8); box(x, -106, -76, 212, 130, 14, '#05060f'); face(x, 0, -18, 'wow', 0.92); for (const e of [-1, 1]) { x.beginPath(); x.ellipse(e * 168, -20, 30, 56 + 4 * Math.sin(s.T * 9), 0, 0, 7); x.fillStyle = K.volt; x.fill(); x.strokeStyle = K.ink; x.lineWidth = 7; x.stroke() } })
  },
}

/* ————— 让板子睁开眼睛 ————— */
const SIZE: [string, number, string][] = [['160 × 120', 14, '飞快'], ['320 × 240', 26, '很流畅'], ['640 × 480', 52, '刚刚好'], ['1024 × 768', 84, '有点卡'], ['1600 × 1200', 130, '像幻灯片']]
/** 镜头看到的画面：窗台上的猫。u、w 都在 0–1，返回颜色 */
const cat = (u: number, w: number): string => {
  const e = (a: number, b: number, r: number, q: number) => ((u - a) / r) ** 2 + ((w - b) / q) ** 2 < 1
  if (e(0.44, 0.46, 0.022, 0.05) || e(0.56, 0.46, 0.022, 0.05)) return '#1b1c3d'
  if (e(0.44, 0.46, 0.04, 0.062) || e(0.56, 0.46, 0.04, 0.062)) return '#9be03a'
  if (e(0.5, 0.56, 0.02, 0.022)) return '#ff8fa0'
  if (e(0.5, 0.59, 0.07, 0.062)) return '#fff3e2'
  const ear = (c: number) => w > 0.2 && w < 0.4 && Math.abs(u - c) < (w - 0.2) * 0.36
  if (ear(0.4) || ear(0.6)) return '#e08a3c'
  if (e(0.5, 0.48, 0.16, 0.2)) return Math.abs(u - 0.5) < 0.02 && w < 0.38 ? '#b5651d' : '#ef9d4e'
  if (e(0.5, 0.92, 0.2, 0.34)) return Math.floor(w * 16) % 2 ? '#ef9d4e' : '#d9822f'
  if (w > 0.86) return '#8a5a2b'
  if (e(0.84, 0.22, 0.07, 0.11)) return '#ffd02e'
  return w > 0.62 ? '#7fc4a0' : '#9fd8f0'
}
const shot = (x: X, X0: number, Y: number, W: number, n: number, dark = 0) => { const H = W * 0.75, c = Math.ceil(n), r = Math.ceil(n * 0.75), a = W / c, b = H / r; for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) { x.fillStyle = cat((i + 0.5) / c, (j + 0.5) / r); x.fillRect(X0 + i * a, Y + j * b, a + 0.6, b + 0.6) } if (dark > 0) { x.fillStyle = `rgba(8,10,24,${dark})`; x.fillRect(X0, Y, W, H) } }
const eye = (x: X, X0: number, Y: number, k: number, lx = 0) => at(x, X0, Y, k, () => { box(x, -84, -84, 168, 168, 20, K.ink, K.silk, 6); disc(x, 0, 0, 62, '#3b3d5c', K.grey, 8); disc(x, lx, 0, 32, '#0b0d1e'); disc(x, lx - 12, -14, 9, '#fff') })
export const camera: Film = {
  id: 'camera', bg: '#1d5a45', v: { q: 4, b: 0, p: 0 }, solved: { q: 2, b: 0, p: 1 }, poster: { i: 8, t: 2.6, v: { p: 1 } },
  beats: [
    { say: '一块指甲盖大的摄像头，加上一块 ESP32，就是一只眼睛。' },
    { say: '一张照片，是几十万个小格子拼起来的。每个格子里，只记着一种颜色。' },
    { say: '格子越多，就越清楚，可是也越慢。找一找，哪一档又清楚，又不卡？', stop: { kind: 'play', ctl: { key: 'q', label: '格子的数量', min: 0, max: 4, step: 1, show: v => SIZE[v][0] }, until: v => v.q === 2, hint: '猫要认得出来，画面还要跟得上' } },
    { say: '六百四乘四百八。看清是谁来了，足够了。' },
    { say: '一张照片，比芯片自己的内存还要大。所以，要买带 PSRAM 的板子，就像多了一张大桌子。' },
    { say: '想拍得清楚，最要紧的是什么？', stop: { kind: 'choice', o: ['像素越高越好', '光线要够'], a: 1, no: '黑乎乎的房间里，一千万个格子，也都是黑的。' } },
    { say: '给它一点光，比换一只贵的镜头管用。还有供电要足，拍照的那一瞬间，它吃得很多。' },
    { say: '板子自己，能认出有没有人，能读二维码。要看懂整张照片，就送给大模型。' },
    { say: '按下快门，问问它，看见了什么。', stop: { kind: 'hold', key: 'b', label: '按住快门', hint: '按到它拍完，再松手', until: v => v.p >= 1 } },
    { say: '最后一句，最要紧。别对着别人的家，也别放进卧室。学会看见之前，先学会不看。' },
  ],
  draw(x, s) {
    const v = s.v
    if (s.i === 0) { eye(x, 400, 310, 1.5, Math.sin(s.T * 1.4) * 18); T(x, '＋', 640, 344, 100, K.volt, 'center', 'b', 700); board(x, 880, 310, 1.4); return }
    if (s.i === 1) { const z = ease((s.t - 2.4) / 2), n = Math.round(lerp(60, 12, z)); shot(x, 340, 100, 600, n); if (z > 0.9) { for (let k = 0; k <= 12; k++) path(x, [340 + k * 50, 100, 340 + k * 50, 550], '#00000030', 2); for (let k = 0; k <= 9; k++) path(x, [340, 100 + k * 50, 940, 100 + k * 50], '#00000030', 2); const c = Math.floor(s.T * 1.5) % 5, i = 3 + c, j = 3; box(x, 340 + i * 50, 100 + j * 50, 50, 50, 0, null, K.volt, 7); path(x, [390 + i * 50, 125 + j * 50, 990, 260], K.volt, 5); box(x, 990, 200, 150, 120, 12, cat((i + 0.5) / 12, (j + 0.5) / 9), K.ink, 6) } return }
    if (s.i === 2 || s.i === 3) { const q = s.i === 2 ? v.q : 2, [n, c, w] = SIZE[q], fps = [30, 24, 14, 4, 1][q], j = Math.floor(s.T * fps) / fps, dx = Math.sin(j * 2.2) * 40; x.save(); x.beginPath(); x.rect(120, 100, 600, 450); x.clip(); shot(x, 70 + dx, 62, 700, c); x.restore(); box(x, 120, 100, 600, 450, 6, null, K.ink, 10); T(x, n, 980, 230, 60, K.volt, 'center', 'b', 700); T(x, w, 980, 330, 66, q === 2 ? K.green : q > 2 ? PALE : K.silk, 'center', 'd'); T(x, q < 2 ? '看不清是谁' : q === 2 ? '看得清，跟得上' : '清楚，但是慢', 980, 410, 40); if (q === 2) mark(x, 980, 490, true, 1); return }
    if (s.i === 4) { const big = s.on(4, 3.6, 0.7); T(x, '芯片自己的内存', 320, 210, 38); box(x, 190, 330, 260, 24, 6, K.copper, K.ink, 5); path(x, [220, 354, 220, 480], K.ink, 13); path(x, [420, 354, 420, 480], K.ink, 13); if (big < 0.5) { at(x, 320, 276 + Math.sin(s.T * 6) * 3, 1, () => shot(x, -170, -56, 340, 46)); T(x, '放不下', 320, 550, 46, PALE, 'center', 'd') } fade(x, big, () => { T(x, 'PSRAM', 860, 150, 60, K.volt, 'center', 'b', 700); box(x, 560, 440, 600, 30, 6, K.copper, K.ink, 5); path(x, [610, 470, 610, 560], K.ink, 16); path(x, [1110, 470, 1110, 560], K.ink, 16); shot(x, 600, 210, 300, 50); shot(x, 930, 270, 200, 40) }); return }
    if (s.i === 5 || s.i === 6) { const lit = s.i === 6 ? ease((s.t - 0.4) / 0.6) : 0; shot(x, 420, 110, 580, 52, 0.86 * (1 - lit)); box(x, 420, 110, 580, 435, 6, null, K.ink, 9); lamp(x, 230, 300, lit, K.volt, 1.5); if (s.i === 5) T(x, '？', 1130, 390, 160, K.volt, 'center', 'd'); else { const p = s.on(6, 4), f = (s.T % 2) < 0.25; fade(x, p, () => { box(x, 1060, 160, 130, 330, 12, K.ink); const h = f ? 290 : 70; box(x, 1076, 476 - h, 98, h, 6, f ? K.red : K.green); T(x, f ? '咔！' : '电流', 1125, 550, 44, f ? K.volt : K.silk, 'center', 'd') }) } return }
    if (s.i === 7) { shot(x, 90, 170, 380, 46); box(x, 90, 170, 380, 285, 6, null, K.ink, 7); board(x, 640, 200, 0.75); brain(x, 640, 460, 0.8, s.T); path(x, [486, 270, 560, 220], K.silk, 8, [4, 14]); path(x, [486, 380, 556, 440], K.silk, 8, [4, 14]); fade(x, s.on(7, 1), () => { bubble(x, 960, 200, '画面里有东西在动', -1, 38) }); fade(x, s.on(7, 4.6), () => { bubble(x, 980, 460, '橘猫在窗台上，盯着你', -1, 38, K.volt) }); return }
    if (s.i === 8) { v.p = v.b ? cl(v.p + s.dt / 1.2) : v.p >= 1 ? 1 : 0; const p = v.p; shot(x, 130, 110, 560, 60); box(x, 130, 110, 560, 420, 6, null, K.ink, 10); if (v.b && p < 1) { const h = 210 * Math.sin(p * Math.PI); x.fillStyle = K.ink; x.fillRect(130, 110, 560, h); x.fillRect(130, 530 - h, 560, h) } for (const [a, b, c, d] of [[160, 140, 1, 1], [660, 140, -1, 1], [160, 500, 1, -1], [660, 500, -1, -1]]) path(x, [a, b + d * 50, a, b, a + c * 50, b], K.silk, 9); if (p >= 1) { bubble(x, 960, 250, '一只橘猫，', -1, 46, K.volt); bubble(x, 960, 350, '好像在等开饭。', -1, 46, K.volt) } else { eye(x, 960, 310, 1.4, 0) } return }
    const q = s.on(9, 1.4, 0.5); eye(x, 640, 300, 1.7, 0); x.save(); x.beginPath(); x.arc(640, 300, 112, 0, 7); x.clip(); x.fillStyle = K.volt; x.fillRect(520, 180, 240, 240 * ease(q)); x.restore(); if (q > 0.9) path(x, [580, 312, 640, 336, 700, 312], K.ink, 12); (['别人的家', '卧室'] as const).forEach((n, k) => fade(x, s.on(9, [2, 3.8][k]), () => { T(x, n, k ? 1060 : 220, 320, 54, K.silk, 'center', 'd'); mark(x, k ? 1060 : 220, 400, false, 0.9) }))
  },
}

/* ————— 一步一步，转得刚刚好 ————— */
const COIL = ['A', 'B', 'C', 'D'], CP = (k: number): [number, number] => [430 + 190 * Math.sin((k * Math.PI) / 2), 325 - 190 * Math.cos((k * Math.PI) / 2)]
const gauge = (x: X, X0: number, Y: number, r: number, a: number, goal?: number) => { disc(x, X0, Y, r, K.silk, K.ink, 9); for (let k = 0; k < 12; k++) { const g = (k * Math.PI) / 6; path(x, [X0 + (r - 14) * Math.sin(g), Y - (r - 14) * Math.cos(g), X0 + (r - (k % 3 ? 26 : 40)) * Math.sin(g), Y - (r - (k % 3 ? 26 : 40)) * Math.cos(g)], K.ink, 6) } if (goal !== undefined) disc(x, X0 + (r + 26) * Math.sin(goal), Y - (r + 26) * Math.cos(goal), 14, K.green, K.ink, 4); path(x, [X0, Y, X0 + (r - 48) * Math.sin(a), Y - (r - 48) * Math.cos(a)], K.red, 14); disc(x, X0, Y, 17, K.ink) }
export const stepper: Film = {
  id: 'stepper', bg: '#6a2458', v: { h: 0, z: 9, n: 0 }, solved: { h: 4, z: 9, n: 512 }, poster: { i: 2, t: 4 },
  beats: [
    { say: '打印机，三维打印机，摄影滑轨。它们凭什么，能停得那么准？' },
    { say: '普通电机，通了电，就一直转下去。步进电机不一样，你给一下，它走一格。' },
    { say: '里面有四组线圈，围成一圈。谁通了电，磁铁就转向谁。按顺序点亮它们，让它转起来。', stop: { kind: 'tap', until: v => v.h >= 4 && v.z > 0.6, need: 4, hint: '顺着时钟的方向，从 A 开始', no: '跳着点，它就只会发抖。按 A、B、C、D 的顺序来。', targets: COIL.map((n, k) => ({ x: CP(k)[0], y: CP(k)[1], r: 54, name: '线圈 ' + n, ok: v => v.h === k || v.h >= 4, set: v => { if (v.h === k) { v.h++; v.z = 0; tone.play(300 + k * 60, 0.05) } } })) } },
    { say: '顺序反过来，它就倒着转。点得越快，它就转得越快。' },
    { say: '最常见的这种小电机，肚子里还藏着一组齿轮。要走两千零四十八步，才转一整圈。' },
    { say: '那要让它转四分之一圈，该走多少步？', stop: { kind: 'play', ctl: { key: 'n', label: '走多少步', min: 0, max: 2048, step: 64, show: v => v + ' 步' }, until: v => v.n === 512, hint: '让指针正好停在绿点上' } },
    { say: '五百一十二步。不用看，也不用量，只要数着步子，就知道自己走到了哪里。' },
    { say: '可要是半路上，有东西挡住了它呢？', stop: { kind: 'choice', o: ['它会多走几步，自己补回来', '它丢了几步，自己却不知道'], a: 1, no: '它没有眼睛，只管埋头数数。' } },
    { say: '所以开机第一件事，是慢慢退回尽头，碰到开关，从那里开始数零。这叫回零。' },
    { say: '还有，停着不动的时候，它也在吃电，还会发烫。不用它使劲，就把电断开。' },
    { say: '舵机，守住一个角度。步进电机，走准每一步。普通电机，只管使劲转。选对的那一个，就好。' },
  ],
  draw(x, s) {
    const v = s.v, m = s.m; if (s.i === 2) v.z += s.dt
    const body = (X0: number, Y: number, k: number, a: number) => at(x, X0, Y, k, () => { disc(x, 0, 0, 120, '#c9cede', K.ink, 8); for (const e of [-1, 1]) { box(x, e * 150 - 34, -26, 68, 52, 14, '#c9cede', K.ink, 7); disc(x, e * 152, 0, 12, K.ink) } disc(x, 0, 0, 34, K.volt, K.ink, 6); path(x, [0, 0, 82 * Math.sin(a), -82 * Math.cos(a)], K.red, 16); box(x, -46, 112, 92, 40, 6, '#2e6fb5', K.ink, 6) })
    if (s.i === 0) { const st = Math.floor(s.T * 2.2), p = [0, 1, 2, 3, 4, 5, 4, 3, 2, 1][st % 10], u = ease((s.T * 2.2 - st) * 3), prev = [0, 1, 2, 3, 4, 5, 4, 3, 2, 1][(st + 9) % 10], X0 = 300 + lerp(prev, p, u) * 136; box(x, 180, 200, 920, 26, 8, K.grey, K.ink, 5); box(x, X0 - 58, 170, 116, 92, 12, K.volt, K.ink, 6); path(x, [X0, 262, X0, 300], K.ink, 15); for (let k = 0; k < 6; k++) { path(x, [300 + k * 136, 420, 300 + k * 136, 470], k === p && u > 0.9 ? K.volt : K.silk, 9) } path(x, [240, 470, 1040, 470], K.silk, 9); for (let k = 0; k < 6; k++) box(x, 300 + k * 136 - 40, 326, 80, 64, 5, k <= p ? K.orange : '#8a4a78'); T(x, '每次都停在线上', 640, 556, 48, K.volt, 'center', 'd'); return }
    if (s.i === 1) { m.a = (m.a ?? 0) + s.dt * 11; fan(x, 330, 300, m.a, 1.4); T(x, '一直转', 330, 548, 50, K.silk, 'center', 'd'); const st = Math.floor(s.T * 1.6), u = ease(((s.T * 1.6) % 1) * 4), a = ((st - 1 + u) * Math.PI) / 6; body(930, 300, 1.15, a); T(x, '嗒', 1130, 190, u < 1 ? 66 : 40, u < 1 ? K.volt : '#ffffff66', 'center', 'd'); T(x, '一下，一格', 930, 548, 50, K.volt, 'center', 'd'); return }
    if (s.i === 2 || s.i === 3) {
      let on: number, a: number; if (s.i === 2) { on = v.h - 1; const goal = Math.max(0, v.h - 1) * (Math.PI / 2) + (v.h ? 0 : 0.7); m.r = (m.r ?? 0.7) + (goal - (m.r ?? 0.7)) * Math.min(1, s.dt * 11); a = m.r } else { const back = s.t < s.d * 0.5, sp = back ? 3 : 3 + 9 * cl((s.t - s.d * 0.5) / 2); m.st = (m.st ?? 0) + s.dt * sp * (back ? -1 : 1); const f = Math.floor(m.st); on = ((f % 4) + 4) % 4; a = (f + ease((m.st - f) * 2.4) - 1) * (Math.PI / 2) } disc(x, 430, 325, 250, K.ink, K.silk, 5); COIL.forEach((n, k) => { const [a0, b0] = CP(k), hot = k === on && (s.i === 3 || v.h > 0); if (hot) glow(x, a0, b0, 120, K.volt, 0.9); disc(x, a0, b0, 48, hot ? K.volt : K.copper, K.silk, 5); T(x, n, a0, b0 + 17, 48, K.ink, 'center', 'b', 700) })
      at(x, 430, 325, 1, () => { box(x, -26, -104, 52, 104, 10, K.red); box(x, -26, 0, 52, 104, 10, K.blue); T(x, 'N', 0, -58, 38, K.silk, 'center', 'b', 700) }, a); body(980, 300, 1.2, a / 4); T(x, s.i === 3 ? (s.t < s.d * 0.5 ? '倒着转' : '越点越快') : v.h ? `走了 ${v.h} 步` : '', 980, 560, 50, K.volt, 'center', 'd'); return
    }
    if (s.i === 4) { const a = s.T * 2.4; const gear = (X0: number, Y: number, r: number, t: number, n: number, c: string) => { x.beginPath(); for (let k = 0; k <= n * 4; k++) { const g = t + (k / (n * 4)) * Math.PI * 2, q = k % 4 < 2 ? r : r - 18; x.lineTo(X0 + q * Math.cos(g), Y + q * Math.sin(g)) } x.closePath(); x.fillStyle = c; x.fill(); x.strokeStyle = K.ink; x.lineWidth = 6; x.stroke(); disc(x, X0, Y, 16, K.ink) }; gear(210, 320, 62, a, 9, K.volt); gear(368, 320, 122, -a / 2, 18, K.silk); gear(590, 320, 130, a / 2.1, 19, K.copper); gauge(x, 980, 300, 170, a / 40); T(x, '里面飞快', 330, 550, 44, K.silk, 'center', 'd'); T(x, '2048 步一圈', 980, 560, 52, K.volt, 'center', 'b', 700); return }
    if (s.i === 5 || s.i === 6) { const n = s.i === 5 ? v.n : 512, goal = (n / 2048) * Math.PI * 2; m.g = (m.g ?? 0) + (goal - (m.g ?? 0)) * Math.min(1, s.dt * 8); gauge(x, 430, 325, 210, m.g, Math.PI / 2); T(x, String(n), 950, 320, 150, n === 512 ? K.volt : K.silk, 'center', 'b', 700); T(x, s.i === 6 ? '2048 ÷ 4' : '步', 950, 410, 50); return }
    if (s.i === 7) { const st = Math.min(6, s.T * 1.1 % 9), X0 = Math.min(200 + st * 128, 640) + (st > 3.4 ? Math.sin(s.T * 40) * 6 : 0); path(x, [130, 440, 1160, 440], K.silk, 12); for (let k = 0; k < 8; k++) path(x, [200 + k * 128, 440, 200 + k * 128, 474], K.silk, 8); box(x, X0 - 56, 340, 112, 94, 12, K.volt, K.ink, 6); face(x, X0, 384, 'on', 0.5); box(x, 706, 270, 74, 166, 10, K.grey, K.ink, 6); T(x, '挡住了', 810, 366, 44, K.silk, 'left', 'd'); bubble(x, X0 - 40, 216, `我走到第 ${Math.floor(st)} 格了`, 0, 36); T(x, '？', 1060, 330, 150, K.volt, 'center', 'd'); return }
    if (s.i === 8) { const u = cl((s.t - 1) / 3), back = lerp(900, 262, ease(u)), hit = u >= 1; path(x, [130, 440, 1160, 440], K.silk, 12); for (let k = 0; k < 8; k++) { path(x, [262 + k * 116, 440, 262 + k * 116, 474], K.silk, 8); if (hit) T(x, String(k), 262 + k * 116, 520, 42, K.volt, 'center', 'b', 700) } box(x, 120, 330, 60, 106, 10, hit ? K.green : K.grey, K.ink, 6); path(x, [180, 370, hit ? 200 : 216, hit ? 384 : 350], K.ink, 10); box(x, back - 56, 340, 112, 94, 12, K.volt, K.ink, 6); face(x, back, 384, hit ? 'wow' : 'on', 0.5); if (!hit) arrow(x, back - 80, 300, back - 190, 300, K.volt, 10); else T(x, '咔嗒，这里是零', 420, 270, 54, K.volt, 'left', 'd'); return }
    if (s.i === 9) { const off = s.on(9, s.d * 0.62, 0.6), hot = cl(s.t / 3) * (1 - off); glow(x, 430, 320, 340, '#ff4a2a', hot * 0.85); body(430, 290, 1.35, 0.6); T(x, '没有在动', 430, 566, 46, K.silk, 'center', 'd'); T(x, off > 0.5 ? '0 mA' : '240 mA', 950, 290, 100, off > 0.5 ? K.green : PALE, 'center', 'b', 700); T(x, off > 0.5 ? '断开，凉快了' : '还在吃电', 950, 380, 50, K.volt, 'center', 'd'); return }
    m.a = (m.a ?? 0) + s.dt * 9; const st = Math.floor(s.T * 2), u = ease(((s.T * 2) % 1) * 3); (['守住角度', '走准每步', '使劲转'] as const).forEach((n, k) => at(x, 230 + k * 410, 300, pop(s.on(10, [0, 2.4, 5][k])), () => { box(x, -180, -180, 360, 410, 18, '#4a1540', K.silk, 4); if (k === 0) servoBox(x, 0, -70, 0.72, 90 + 40 * Math.sin(s.T)); if (k === 1) body(0, -40, 0.85, ((st - 1 + u) * Math.PI) / 6); if (k === 2) fan(x, 0, -30, m.a, 1); T(x, ['舵机', '步进电机', '普通电机'][k], 0, 140, 44, K.silk, 'center', 'b', 700); T(x, n, 0, 200, 46, K.volt, 'center', 'd') }))
  },
}
