import { arrow, at, battery, box, chip, cl, disc, ease, face, fade, fan, glow, K, lamp, lerp, mark, path, plot, pop, resistor, T, waves, wire } from '../draw'
import type { Film } from '../types'
import { servoBox } from './move'

type X = CanvasRenderingContext2D
export const dmm = (x: X, X0: number, Y: number, k: number, read: string, unit: string) => at(x, X0, Y, k, () => { box(x, -130, -100, 260, 200, 24, K.volt, K.ink, 8); box(x, -106, -78, 212, 86, 10, '#c3d0ad'); T(x, read, 36, -15, 58, K.ink, 'right', 'c'); T(x, unit, 96, -15, 34, K.ink, 'right', 'b', 700); disc(x, 0, 54, 32, K.ink); path(x, [0, 54, 17, 35], K.silk, 7); disc(x, -84, 66, 9, K.ink); disc(x, 84, 66, 9, K.red) })
/** 表笔：尖端点在 (X0, Y)，ang 是往哪边斜，线从万用表牵过来 */
const probe = (x: X, X0: number, Y: number, c: string, ang: number, fx: number, fy: number) => { const a = X0 + 112 * Math.sin(ang), b = Y - 112 * Math.cos(ang); x.beginPath(); x.moveTo(fx, fy); x.bezierCurveTo(fx, fy - 60, a + (fx - a) * 0.2, b - 60, a, b); x.strokeStyle = c; x.lineWidth = 8; x.lineCap = 'round'; x.stroke(); at(x, X0, Y, 1, () => { path(x, [0, 0, 0, -34], K.grey, 7); box(x, -11, -112, 22, 82, 9, c, K.silk, 2.5) }, ang) }
const RING: number[] = [150, 230, 150, 190, 1090, 190, 1090, 250], BACK = [1090, 410, 1090, 500, 150, 500, 150, 440], PX = [300, 480, 660, 880]
export const meter: Film = {
  id: 'meter', bg: '#74480a', v: { p: -1, hit: 0 }, solved: { p: 3, hit: 1 }, poster: { i: 3, t: 3 },
  beats: [
    { say: '电是看不见的。等你摸到它，已经晚了。万用表，就是你的眼睛。' },
    { say: '量电压，像量两层楼的高度差。两支表笔，点在要比较的两个地方。' },
    { say: '这盏灯不亮。黑表笔不动，红表笔从电池开始，一站一站往后点，看电压在哪里消失。', stop: { kind: 'tap', until: v => v.hit === 1, hint: '点到读数变成 0 的那一站', targets: PX.map((X, k) => ({ x: X, y: 190, r: 36, name: `第 ${k + 1} 站`, set: v => { v.p = k; if (k === 3) v.hit = 1 } })) } },
    { say: '前一站还有五伏，这一站变成了零。断点，就在这两站之间。这一招叫顺藤摸瓜。' },
    { say: '先断电，再用通断档。两头相通，它就嘀一声。找断线，找短路，全靠它。' },
    { say: '想量电流，表笔该怎么接？', stop: { kind: 'choice', o: ['和量电压一样，点在两端', '断开一处，让表串进去', '只接一支表笔'], a: 1, no: '电流要从表里面流过去，它才数得到。' } },
    { say: '要串进去，让电流穿过它。这时候，表自己就是一根导线。要是直接搭在电池两头，那就是短路。' },
    { say: '电压并着量，电流串着量，量电阻先断电。去工作台，拿起表笔试试。' },
  ],
  draw(x, s) {
    const m = s.m; m.o = (m.o ?? 0) + s.dt * 120
    if (s.i === 0) { const k = 1.75 * pop(s.on(0, 0.1, 0.6)); dmm(x, 640, 330, k, '', ''); if (k > 1) { const L = Math.sin(s.T * 1.3) * 8; at(x, 640, 330 - 62 * 0.98 * 1.0, 1.0, () => { for (const e of [-60, 60]) { disc(x, e, 0, 42, '#fff'); disc(x, e + L * 1.8, 2, 20, K.ink) } }) } return }
    if (s.i <= 3) {
      const p = s.i === 1 ? 0 : s.i === 2 ? s.v.p : s.t % 2.4 < 1.2 ? 2 : 3, on = p >= 0
      wire(x, RING, m.o, K.ink, 20, 0); wire(x, BACK, m.o, K.ink, 20, 0); path(x, [150, 230, 150, 190, 740, 190], '#a5741d', 6); box(x, 742, 172, 62, 36, 0, this.bg); path(x, [742, 190, 756, 178], K.copper, 9); path(x, [806, 190, 792, 202], K.copper, 9)
      battery(x, 150, 345, '5V', 0.95); lamp(x, 1090, 330, 0, K.volt, 1.05); PX.forEach((X, k) => disc(x, X, 190, 17, k === p ? K.volt : K.silk, K.ink, 6))
      if (s.i === 3) { glow(x, 773, 190, 130, '#ff5a45', 0.6 + 0.3 * Math.sin(s.T * 5)); fade(x, s.on(3, 1.6), () => { arrow(x, 773, 330, 773, 224, K.silk, 8); T(x, '断在这里', 773, 376, 40, K.silk, 'center', 'b', 600) }) }
      const rd = !on ? '-.--' : p < 3 ? '5.00' : '0.00'; probe(x, 390, 500, K.ink, -0.35, 450, 400); if (on) probe(x, PX[p], 190, K.red, 0.3, 600, 290); dmm(x, 540, 365, 0.94, rd, 'V')
      if (s.i === 1) fade(x, s.on(1, 1.4), () => { path(x, [236, 196, 236, 494], K.volt, 6, [4, 14]); T(x, '高度差', 252, 300, 32, K.volt, 'left') })
      return
    }
    if (s.i === 4) {
      const cut = Math.floor(s.T / 1.7) % 2 === 1; path(x, [250, 250, 1030, 250], '#1b1c3d', 26); path(x, [250, 250, 1030, 250], '#3b57c9', 16); path(x, [220, 250, 262, 250], K.copper, 12); path(x, [1018, 250, 1060, 250], K.copper, 12)
      if (cut) { box(x, 606, 228, 68, 44, 0, this.bg); path(x, [604, 250, 590, 240], K.copper, 8); path(x, [676, 250, 690, 260], K.copper, 8) }
      probe(x, 236, 250, K.ink, -0.5, 540, 470); probe(x, 1044, 250, K.red, 0.5, 740, 470); if (!cut) { waves(x, 640, 440, s.T * 1.6, 180, -0.6, 0.6, K.volt); waves(x, 640, 440, s.T * 1.6, 180, Math.PI - 0.6, Math.PI + 0.6, K.volt) } dmm(x, 640, 440, 1, cut ? 'OL' : '0.2', 'Ω'); if (!cut) { T(x, '嘀——', 860, 456, 50, K.volt, 'left', 'd') } else T(x, '断了，不响', 860, 456, 38, K.silk, 'left')
      return
    }
    if (s.i <= 6) {
      const bad = s.i === 6 && s.t > s.d * 0.55
      if (!bad) { const inn = s.i === 6; wire(x, [150, 230, 150, 170, 480, 170], m.o, K.ink, 20, inn ? 1 : 0); wire(x, [800, 170, 1090, 170, 1090, 250], m.o, K.ink, 20, inn ? 1 : 0); wire(x, BACK, m.o, K.ink, 20, inn ? 1 : 0); battery(x, 150, 345, '5V', 0.95); lamp(x, 1090, 330, inn ? 1 : 0, K.volt, 1.05); if (inn) { path(x, [480, 170, 520, 170], K.ink, 16); path(x, [760, 170, 800, 170], K.red, 16); dmm(x, 640, 220, 1, '15.0', 'mA'); T(x, '电流从表里穿过去', 640, 400, 36) } else { disc(x, 480, 170, 14, K.copper); disc(x, 800, 170, 14, K.copper); T(x, '？', 640, 220, 120, K.volt, 'center', 'd'); dmm(x, 640, 370, 0.9, '-.--', 'A') } }
      else { const b = 0.7 + 0.3 * Math.sin(s.T * 22); battery(x, 400, 330, '5V', 1.35); path(x, [400, 185, 400, 130, 860, 130, 860, 230], '#ff3d22', 24); path(x, [400, 460, 400, 540, 860, 540, 860, 430], '#ff3d22', 24); glow(x, 860, 330, 330, '#ff5a45', b); dmm(x, 860, 330, 1.05, 'FUSE', ''); mark(x, 640, 330, false, 1.5) }
      return
    }
    ([['电压', '并着量', K.volt], ['电流', '串着量', K.red], ['电阻', '断电再量', K.teal]] as const).forEach(([a, b, c], k) => fade(x, s.on(7, 0.1 + k * 1.3), () => { const Y = 200 + k * 140; disc(x, 330, Y, 44, c); T(x, ['V', 'A', 'Ω'][k], 330, Y + 18, 50, K.ink, 'center', 'b', 700); T(x, a, 420, Y + 20, 56, K.silk, 'left', 'd'); T(x, b, 640, Y + 20, 56, c, 'left', 'd') }))
  },
}

export const divider: Film = {
  id: 'divider', bg: '#0f5f4c', v: { r: 1 }, solved: { r: 2 }, poster: { i: 4, t: 3 },
  beats: [
    { say: '两个电阻首尾相连，接在五伏和地之间。中间这个点，是多少伏？' },
    { say: '把它想成一道瀑布。总共五米高，中间有一层台阶。' },
    { say: '哪个电阻大，水就在哪一段落得多。中间的电压，就停在台阶的高度上。' },
    { say: '拖动下面这个电阻，让台阶正好停在三点三伏。', stop: { kind: 'play', ctl: { key: 'r', label: '下面的电阻', min: 0.2, max: 6, step: 0.1, show: v => v.toFixed(1) + ' kΩ' }, until: v => v.r >= 1.88 && v.r <= 2.12, hint: '上面是 1 kΩ，试试它的两倍' } },
    { say: '上面一千欧，下面两千欧。五伏的信号，就能安全地送进 ESP32。' },
    { say: '旋钮也是它。手一拧，上面多一点，下面就少一点。' },
    { say: '电压对了，那能不能用它给风扇供电？', stop: { kind: 'choice', o: ['可以，反正电压是对的', '不行，一接上负载就乱了'], a: 1, no: '风扇自己也是一个电阻，它会和下面那个并在一起。' } },
    { say: '不行。风扇一接上，水就从旁边漏光了，台阶立刻塌下来。分压只能传信号，不能供电。' },
    { say: '光敏、热敏、旋钮，都靠它变成能读的电压。去工作台，拧一个试试。' },
  ],
  draw(x, s) {
    const m = s.m, r = s.i < 2 ? 1 : s.i === 2 ? 1.3 + 1.05 * Math.sin(s.T * 1.3) : s.i === 3 ? s.v.r : s.i === 5 || s.i === 8 ? Math.pow(10, 0.75 * Math.sin(s.T * 1.2)) : 2
    let out = (5 * r) / (1 + r); if (s.i === 7) out = lerp(out, 0.5, ease(s.on(7, 1.2, 0.8))); m.o = (m.o ?? 0) + s.dt
    const X = lerp(640, 270, ease(s.on(1, 0, 0.7))); path(x, [X, 110, X, 540], K.ink, 14); T(x, '5V', X, 96, 40, K.volt, 'center', 'b', 700); path(x, [X - 44, 545, X + 44, 545], K.ink, 10); path(x, [X - 26, 560, X + 26, 560], K.ink, 9)
    if (s.i === 5 || s.i === 8) { box(x, X - 30, 150, 60, 350, 10, '#c9803a', K.ink, 6); const y = 500 - 350 * (out / 5); path(x, [X + 30, y, X + 130, y], K.silk, 12); disc(x, X + 30, y, 16, K.silk); at(x, 470, 325, 1, () => { disc(x, 0, 0, 64, K.ink); disc(x, 0, 0, 50, K.silk); path(x, [0, -8, 0, -44], K.ink, 10) }, (out / 5 - 0.5) * 4) }
    else { at(x, X, 212, 0.62, () => { x.rotate(Math.PI / 2); resistor(x, 0, 0) }); at(x, X, 438, 0.62, () => { x.rotate(Math.PI / 2); resistor(x, 0, 0) }); T(x, '1 kΩ', X - 50, 224, 34, K.silk, 'right'); T(x, r.toFixed(1) + ' kΩ', X - 50, 450, 34, s.i === 3 ? K.volt : K.silk, 'right', 'b', 600); disc(x, X, 325, 17, K.volt); path(x, [X, 325, X + 110, 325], K.volt, 10); if (s.i === 0) T(x, '？', X + 180, 356, 100, K.volt, 'center', 'd') }
    fade(x, s.on(1, 0, 0.6), () => {
      const Y = (v: number) => 540 - v * 82, yt = Y(5), ym = Y(out), yb = 540
      box(x, 590, yt, 140, 560 - yt, 0, K.ink); box(x, 730, ym, 220, 560 - ym, 0, '#0a4336'); box(x, 950, yb, 240, 20, 0, '#0a4336'); x.fillStyle = K.blue; x.fillRect(590, yt - 14, 140, 16); x.fillRect(726, yt - 14, 22, ym - yt + 12); x.fillRect(730, ym - 14, 220, 16); x.fillRect(946, ym - 14, 22, yb - ym + 12); x.fillRect(950, yb - 14, 240, 16)
      for (let k = 0; k < 7; k++) { const q = (m.o * 1.3 + k / 7) % 1; disc(x, 737, lerp(yt, ym, q * q), 5, K.silk); disc(x, 957, lerp(ym, yb, q * q), 5, K.silk) }
      T(x, '5V', 660, yt - 30, 36, K.silk, 'center', 'b', 700); T(x, out.toFixed(1) + ' V', 852, yb - ym > 90 ? ym + 66 : ym - 34, 56, K.volt, 'center', 'b', 700); T(x, '0V', 1080, yb - 30, 36, K.silk, 'center', 'b', 700)
      if (s.i === 3 || s.i === 4) { path(x, [735, Y(3.3), 1190, Y(3.3)], K.green, 6, [4, 14]); T(x, '3.3V', 1196, Y(3.3) - 14, 32, K.green, 'right', 'b', 700) }
      if (s.i === 4) fade(x, s.on(4, 1.8), () => { chip(x, 1080, 360, 180, 110, 'ESP32', 4) })
      if (s.i === 7) { m.f = (m.f ?? 0) + s.dt * 2 * cl(1.5 - s.t); fan(x, 1080, 300, m.f, 0.8); path(x, [900, ym - 6, 1000, 340], K.blue, 14); fade(x, s.on(7, 2), () => T(x, '转不动', 1080, 440, 38)) }
      if (s.i === 6) { fan(x, 1080, 300, 0, 0.8); T(x, '？', 1080, 160, 80, K.volt, 'center', 'd') }
    })
  },
}

const bucket = (x: X, X0: number, Y: number, q: number, k: number, T0: number) => at(x, X0, Y, k, () => { const p = () => { x.beginPath(); x.moveTo(-130, -130); x.lineTo(-100, 130); x.lineTo(100, 130); x.lineTo(130, -130); x.closePath() }; p(); x.fillStyle = K.ink; x.fill(); x.save(); p(); x.clip(); const y = 130 - 236 * cl(q); x.beginPath(); x.moveTo(-140, 140); for (let u = -140; u <= 140; u += 10) x.lineTo(u, y + Math.sin(u / 26 + T0 * 4) * 4); x.lineTo(140, 140); x.closePath(); x.fillStyle = K.volt; x.fill(); x.restore(); p(); x.strokeStyle = K.silk; x.lineWidth = 9; x.lineJoin = 'round'; x.stroke() })
export const capacitor: Film = {
  id: 'capacitor', bg: '#1e4fa3', v: { c: 0, q: 0, full: 0 }, solved: { full: 1, q: 0 }, poster: { i: 1, t: 1.6 },
  beats: [
    { say: '电容，是电路里的一只小水桶。来电时往里灌，没电时往外放。' },
    { say: '它前面总有一根管子，就是电阻。管子越细，灌得越慢。' },
    { say: '按住开关，把它灌满。然后松开，看灯怎样慢慢变暗。', stop: { kind: 'hold', key: 'c', label: '按住充电', hint: '一直按到水面接近顶上，再松手', until: v => v.full === 1 && v.q < 0.3 } },
    { say: '一开始灌得快，快满时越来越慢。电阻乘以电容，就是灌到六成多所需要的时间。' },
    { say: '一万欧的电阻，配一百微法的电容。大约要多久？', stop: { kind: 'choice', o: ['0.001 秒', '1 秒', '1 分钟'], a: 1, no: '一万，乘以一万分之一。' } },
    { say: '正好一秒。那平时，它都在帮什么忙？' },
    { say: '稳住电源。马达一启动，电压会猛地往下掉。旁边放一只桶，这一下就由它顶上。' },
    { say: '每颗芯片的电源脚旁边，也守着一只很小的电容，专门吸走毛刺。' },
    { say: '小心一点：电解电容分正负，白条那侧是负极，接反会鼓包。去看看它怎样充电吧。' },
  ],
  draw(x, s) {
    const m = s.m, v = s.v; let q: number
    if (s.i === 2) { v.q += s.dt * (v.c ? (1 - v.q) / 0.75 : -v.q / 1.5); if (v.q > 0.88) v.full = 1; q = v.q } else { const c = (s.T % 4.4) < 2.2; m.q ??= 0.7; m.q = cl(m.q + s.dt * (c ? (1.04 - m.q) / 0.6 : -m.q / 0.8)); q = m.q }
    const fill = s.i === 2 ? !!v.c : (s.T % 4.4) < 2.2; m.o = (m.o ?? 0) + s.dt * 240
    if (s.i <= 2) {
      const w = s.i === 1 ? 26 + 14 * Math.sin(s.T * 1.6) : 26; battery(x, 180, 340, '5V', 1.15); path(x, [180, 214, 180, 140, 560, 140, 560, 196], K.ink, 46); path(x, [180, 214, 180, 140, 560, 140, 560, 196], '#17396f', 34)
      if (s.i >= 1) { box(x, 290, 112, 180, 56, 14, K.silk); box(x, 290, 140 - w / 2, 180, w, 0, '#17396f'); T(x, '电阻', 380, 90, 34) }
      if (fill) { for (let d = 0; d < 8; d++) { const u = (m.o + d * 58) % 460; if (u < 380) disc(x, 180 + u, 140, 7, K.volt) } path(x, [560, 200, 560, 470 - 240 * q], K.volt, 14) }
      bucket(x, 610, 350, q, 1.05, s.T); T(x, '电容', 610, 548, 38); path(x, [730, 460, 1000, 460, 1000, 410], K.ink, 26); if (!fill && q > 0.05) for (let d = 0; d < 5; d++) disc(x, 740 + ((m.o + d * 54) % 262), 460, 7, K.volt); lamp(x, 1000, 330, fill && s.i !== 2 ? q : q, K.volt, 1.25); T(x, (q * 5).toFixed(1) + ' V', 1000, 540, 50, K.volt, 'center', 'b', 700)
    } else if (s.i <= 5) {
      box(x, 190, 110, 900, 420, 12, K.ink); const n = 200, p = s.i === 3 ? ease(s.t / Math.max(3, s.d - 1.5)) : 1, a: number[] = []; for (let k = 0; k <= n * p; k++) a.push(1 - Math.exp((-k / n) * 5)); plot(x, a, 230, 160, 820, 330, 0, 1.05, K.volt, 9, n + 1)
      const y = 490 - 330 * (0.632 / 1.05); fade(x, s.i > 3 ? 1 : s.on(3, 3.2), () => { path(x, [230, y, 394, y], K.silk, 5, [4, 12]); path(x, [394, y, 394, 490], K.silk, 5, [4, 12]); T(x, '63%', 420, y + 12, 38, K.silk, 'left', 'b', 700); T(x, s.i === 5 ? '1 秒' : 'R × C', 394, 572, 40, K.volt, 'center', 'b', 700) })
      if (s.i === 4) { T(x, '10 kΩ × 100 µF', 760, 400, 54, K.silk, 'center', 'b', 600); T(x, '= ？', 760, 470, 54, K.volt, 'center', 'b', 600) }
      if (s.i === 5) fade(x, s.on(5, 1.4), () => { x.save(); x.beginPath(); x.rect(700, 250, 380, 260); x.clip(); bucket(x, 860, 390, q, 0.7, s.T); x.restore() })
    } else if (s.i === 6) {
      const ph = (s.T * 0.45) % 1; ([['没有电容', 170, 1], ['旁边放一只', 700, 0.16]] as const).forEach(([t, X0, k]) => { box(x, X0, 130, 420, 300, 12, K.ink); const a: number[] = []; for (let i = 0; i <= 120; i++) { const u = i / 120, d = u < 0.3 ? 0 : k * Math.exp(-(u - 0.3) * 9) * (1 - Math.exp(-(u - 0.3) * 90)); if (u <= ph * 1.25) a.push(5 - 3.1 * d) } plot(x, a, X0 + 24, 160, 372, 240, 0, 5.6, k > 0.5 ? K.red : K.green, 9, 121); path(x, [X0 + 24, 400 - 240 * (3 / 5.6), X0 + 396, 400 - 240 * (3 / 5.6)], '#6f74b8', 4, [3, 12]); T(x, t, X0 + 210, 484, 40, K.silk, 'center', 'b', 600); mark(x, X0 + 210, 546, k < 0.5, 0.8) })
    } else if (s.i === 7) { chip(x, 640, 330, 420, 230, 'ESP32', 8); for (const e of [-1, 1]) at(x, 640 + e * 330, 240, pop(s.on(7, 0.8 + (e > 0 ? 0.6 : 0))), () => { disc(x, 0, 0, 44, K.orange); T(x, '0.1', 0, 12, 34, K.ink, 'center', 'b', 700); path(x, [-e * 44, 0, -e * 116, 0], K.grey, 8) }); for (let k = 0; k < 10; k++) { const u = (s.T * 0.7 + k / 10) % 1, e = k % 2 ? 1 : -1; path(x, [640 + e * lerp(610, 380, u), 240 + Math.sin(k * 7) * 40 * (1 - u), 640 + e * lerp(590, 366, u), 226 + Math.sin(k * 7) * 40 * (1 - u)], K.silk, 6) } T(x, '每颗芯片旁边 0.1 µF', 640, 540, 38) }
    else { const b = ease(s.on(8, 3.4, 0.8)); for (const [X0, bad] of [[420, 0], [860, 1]] as const) { box(x, X0 - 90, 190 - (bad ? b * 26 : 0), 180, 250 + (bad ? b * 26 : 0), 16, '#2d3f73', K.ink, 6); box(x, X0 + 38, 190, 40, 250, 0, '#d6dbe8'); for (let k = 0; k < 4; k++) T(x, '−', X0 + 58, 250 + k * 54, 40, K.ink, 'center', 'b', 700); if (bad && b > 0) { x.beginPath(); x.ellipse(X0, 190 - b * 20, 90, 34 * b, 0, Math.PI, 0); x.fillStyle = '#8d93a3'; x.fill(); glow(x, X0, 180, 200, '#ff5a45', b * 0.6) } path(x, [X0 - 50, 440, X0 - 50, 520], K.grey, 9); path(x, [X0 + 56, 440, X0 + 56, 500], K.grey, 9); T(x, bad ? '−' : '+', X0 - 50, 566, 46, bad ? K.blue : K.red, 'center', 'b', 700); T(x, bad ? '+' : '−', X0 + 56, 566, 46, bad ? K.red : K.blue, 'center', 'b', 700); mark(x, X0, 118, !bad, 1) } }
  },
}

export const power: Film = {
  id: 'power', bg: '#6b1f38', v: { a: 0.1 }, solved: { a: 1 }, poster: { i: 3, t: 2.4 },
  beats: [
    { say: '单独测，全都好好的。装到一起，就随机重启。十有八九，是电源的问题。' },
    { say: '电源像一根水管。平时水压够用，舵机一启动，猛喝一大口，水压就塌了。' },
    { say: '你来加负载。慢慢往上拖，看 ESP32 在什么时候撑不住。', stop: { kind: 'play', ctl: { key: 'a', label: '外面要的电流', min: 0.1, max: 1.5, step: 0.05, show: v => (v * 1000).toFixed(0) + ' mA' }, until: v => v.a >= 0.9, hint: '一直拖到它晕过去' } },
    { say: '电压掉到线以下，芯片就会自己重启。串口里会留下一句话：Brownout。' },
    { say: '这一下只有几毫秒。万用表看到的，还是稳稳的五伏。所以它才这么难找。' },
    { say: '舵机、水泵、长灯带，该从哪里取电？', stop: { kind: 'choice', o: ['板子上的 3.3V 引脚', '板子上的 5V，接多少都行', '自己单独的电源，再把 GND 连起来'], a: 2, no: '会动的、会热的、大片发光的，都是大胃王。' } },
    { say: '各吃各的饭，但地线要连在一起。旁边再并一只大电容，顶住启动那一下。' },
    { say: '动手前先列一张账单。每样东西吃多少毫安，加起来，别超过电源能给的。' },
    { say: '遇到怪毛病，先查电源。去诊所，救一块不停重启的板子吧。' },
  ],
  draw(x, s) {
    const m = s.m, kick = (s.T % 2.4) < 0.55, load = s.i === 2 ? s.v.a : s.i === 0 || s.i === 1 || s.i === 3 ? (kick ? 1.25 : 0.12) : 0.12
    m.u = (m.u ?? 4.8) + (5 - load * 1.4 - (m.u ?? 4.8)) * Math.min(1, s.dt * 14); const low = m.u < 3.95; m.dz = low ? 0.9 : Math.max(0, (m.dz ?? 0) - s.dt); m.f = (m.f ?? 0) + s.dt * load * 14
    if (s.i <= 3) {
      box(x, 90, 250, 170, 160, 18, K.silk); T(x, 'USB', 175, 346, 52, K.ink, 'center', 'b', 700); const h = 90 * cl((m.u - 2.4) / 2.6, 0.12, 1); box(x, 260, 282, 480, 96, 0, K.ink); box(x, 260, 330 - h / 2, 480, h, 0, low ? K.red : K.blue); for (let k = 0; k < 9; k++) disc(x, 270 + ((s.T * (90 + load * 260) + k * 53) % 460), 330 + Math.sin(k * 5) * h * 0.3, 6, K.silk)
      path(x, [600, 282, 600, 214], K.ink, 40); path(x, [600, 282, 600, 214], low ? K.red : K.blue, 24); servoBox(x, 600, 132, 0.46, 90 + 75 * Math.sin(m.f)); chip(x, 900, 330, 320, 210, '', 7); face(x, 900, 316, m.dz > 0 ? 'dizzy' : 'on', 1.25, Math.sin(s.T) * 6); T(x, m.u.toFixed(1) + ' V', 420, 470, 66, low ? K.red : K.silk, 'center', 'b', 700); T(x, m.dz > 0 ? '重启中……' : 'ESP32', 900, 500, 38, m.dz > 0 ? K.volt : K.silk)
      if (s.i === 3) fade(x, s.on(3, 2.6), () => { box(x, 650, 526, 560, 52, 6, K.ink); T(x, 'Brownout detector was triggered', 930, 562, 27, K.volt, 'center', 'c') })
    } else if (s.i === 4) {
      box(x, 90, 130, 680, 390, 12, K.ink); const a: number[] = []; for (let k = 0; k <= 260; k++) { const u = (k / 260 + s.T * 0.12) % 0.5; a.push(5 - (u < 0.03 ? 2.1 : 0)) } plot(x, a, 116, 170, 628, 310, 0, 5.8, K.volt, 7); path(x, [116, 480 - 310 * (3.9 / 5.8), 744, 480 - 310 * (3.9 / 5.8)], K.red, 5, [4, 12]); T(x, '示波器看到的', 430, 566, 36); dmm(x, 1000, 310, 1.25, '5.00', 'V'); T(x, '万用表看到的', 1000, 566, 36)
    } else if (s.i <= 6) {
      const ok = s.i === 6; box(x, 90, 170, 150, 120, 14, K.silk); T(x, 'USB', 165, 246, 44, K.ink, 'center', 'b', 700); wire(x, [240, 230, 400, 230], s.T * 80, K.ink, 16, 1); chip(x, 510, 230, 220, 150, '', 5); face(x, 510, 220, 'on', 0.85); servoBox(x, 1050, 210, 0.72, ok ? 90 + 70 * Math.sin(s.T * 2.4) : 60); T(x, '？', ok ? -200 : 800, 270, 120, K.volt, 'center', 'd')
      if (ok) { battery(x, 800, 250, '5V', 0.95); wire(x, [856, 250, 966, 250], s.T * 200, K.ink, 18, 1); fade(x, s.on(6, 1.4), () => { path(x, [165, 290, 165, 500, 1060, 500, 1060, 340], K.volt, 14); path(x, [510, 325, 510, 500], K.volt, 14); path(x, [800, 340, 800, 500], K.volt, 14); T(x, 'GND 连在一起', 640, 560, 40, K.volt, 'center', 'b', 600) }); at(x, 930, 400, 0.4 * pop(s.on(6, 4)), () => bucket(x, 0, 0, 0.75, 1, s.T)) }
    } else if (s.i === 7) {
      const R: [string, number][] = [['ESP32 开着 WiFi', 240], ['一个舵机启动', 600], ['8 颗彩灯全白', 480]]; let sum = 0; box(x, 250, 96, 780, 460, 8, K.silk); R.forEach(([n, v], k) => { const q = s.on(7, 1.2 + k * 0.9, 0.3); sum += q > 0.5 ? v : 0; fade(x, q, () => { T(x, n, 300, 176 + k * 76, 42, K.ink, 'left'); T(x, v + ' mA', 980, 176 + k * 76, 42, K.ink, 'right', 'b', 700) }) }); path(x, [300, 366, 980, 366], K.ink, 5); T(x, '合计', 300, 436, 50, K.ink, 'left', 'b', 700); T(x, sum + ' mA', 980, 436, 60, sum > 500 ? '#c4281c' : K.ink, 'right', 'b', 700); fade(x, s.on(7, 4.6), () => T(x, '电脑的 USB 口，一般只给 500 mA', 640, 516, 36, '#c4281c'))
    } else { glow(x, 640, 320, 420, K.volt, 0.3); chip(x, 640, 320, 420, 270, '', 8); face(x, 640, 300, s.T % 2 < 0.7 ? 'dizzy' : 'on', 1.7); T(x, '先查电源', 640, 550, 60, K.volt, 'center', 'd') }
  },
}

const LINK = ['电源', '开关', '导线', '稳压', '芯片', '引脚', '电阻', '灯'], LX = (k: number) => 95 + k * 155.7, BAD = 6
export const debug: Film = {
  id: 'debug', bg: '#4a4413', v: { lo: 0, hi: 8, h: 0 }, solved: { lo: 5, hi: 6, h: 3 }, poster: { i: 4, t: 4 },
  beats: [
    { say: '它不工作了。新手开始乱换零件，高手先问一句：坏在哪一半？' },
    { say: '从电源到灯，一共八个环节，坏了一处。一个一个查，最坏要查七次。' },
    { say: '换个办法，从正中间量。这里有电，毛病就在后半段；这里没电，就在前半段。' },
    { say: '你来当侦探。点两节之间的圆点，量一量，找出坏掉的那一节。', stop: { kind: 'tap', until: v => v.hi - v.lo === 1, hint: '先点最中间的那个', targets: [1, 2, 3, 4, 5, 6, 7].map(k => ({ x: (LX(k - 1) + LX(k)) / 2, y: 330, r: 30, name: `第 ${k} 节后面`, set: v => { v.h++; if (k < BAD) v.lo = Math.max(v.lo, k); else v.hi = Math.min(v.hi, k) } })) } },
    { say: '每量一次，就砍掉一半。八节只要三次，一千节，也只要十次。' },
    { say: '灯亮了！可你刚才同时换了线，改了代码，又重启了一遍。是哪一步修好的？', stop: { kind: 'choice', o: ['换线', '改代码', '不知道'], a: 2, no: '三件事是一起做的，你怎么证明是它？' } },
    { say: '不知道，所以它迟早还会回来。记住，一次只改一处。' },
    { say: '还是找不到？换一根线，换一块好板子，跑一遍官方示例。它能跑，就说明硬件没病。' },
    { say: '说清现象，先查电源，一刀两半，一次一处。诊所里，还有十三位病人在等你。' },
  ],
  draw(x, s) {
    if (s.i <= 4) {
      const v = s.i === 3 ? s.v : s.i === 4 ? { lo: 5, hi: 6, h: 3 } : s.i === 2 ? { lo: s.on(2, 2.6) > 0.5 ? 4 : 0, hi: 8, h: 0 } : { lo: 0, hi: 8, h: 0 }, step = s.i === 1 ? Math.floor(s.T * 2.2) % 8 : -1
      LINK.forEach((n, k) => { const out = k + 1 <= v.lo || k + 1 > v.hi, hit = v.hi - v.lo === 1 && k + 1 === v.hi, X0 = LX(k); fade(x, out ? 0.32 : 1, () => { if (hit) glow(x, X0, 330, 150, '#ff5a45', 0.8); box(x, X0 - 52, 278, 104, 104, 14, hit ? K.red : step === k ? K.volt : K.ink); T(x, n, X0, 342, 36, step === k ? K.ink : K.silk, 'center', 'b', 600) }); if (k < 7) { const J = (LX(k) + LX(k + 1)) / 2, lit = k + 1 <= v.lo, dark = k + 1 >= v.hi && v.hi < 8; path(x, [X0 + 54, 330, X0 + 101, 330], '#8a7f35', 8); disc(x, J, 330, 15, lit ? K.green : dark ? K.red : K.silk, K.ink, 5) } })
      if (s.i === 0) { T(x, '？', 640, 210, 110, K.volt, 'center', 'd') }
      if (s.i === 1) T(x, '第 ' + (step + 1) + ' 次', 640, 200, 54, K.volt, 'center', 'b', 600)
      if (s.i === 2) { const J = (LX(3) + LX(4)) / 2; arrow(x, J, 180, J, 296, K.volt, 10); T(x, '先量这里', J, 160, 40, K.volt, 'center', 'b', 600); fade(x, s.on(2, 2.6), () => { T(x, '有电，没问题', LX(1.5), 450, 36, K.green); T(x, '毛病在这一半', LX(5.5), 450, 36, K.silk) }) }
      if (s.i === 3) { T(x, `量了 ${v.h} 次`, 640, 200, 50, K.volt, 'center', 'b', 600); disc(x, 470, 470, 13, K.green); T(x, '有电', 494, 484, 34, K.silk, 'left'); disc(x, 690, 470, 13, K.red); T(x, '没电', 714, 484, 34, K.silk, 'left') }
      if (s.i === 4) { T(x, '8 → 4 → 2 → 1', 640, 200, 64, K.volt, 'center', 'b', 700); fade(x, s.on(4, 2.4), () => T(x, '1000 节 = 10 次', 640, 500, 54, K.silk, 'center', 'b', 600)) }
    } else if (s.i <= 6) {
      lamp(x, 640, 220, 1, K.volt, 1.3); (['换线', '改代码', '重启'] as const).forEach((n, k) => { const X0 = 320 + k * 320, one = s.i === 6; fade(x, one ? (k === Math.floor(s.T * 0.9) % 3 ? 1 : 0.25) : 1, () => { box(x, X0 - 120, 410, 240, 96, 14, K.silk); T(x, n, X0, 474, 46, K.ink, 'center', 'b', 600) }); if (!one) T(x, '？', X0, 390, 54, K.volt, 'center', 'd') }); if (s.i === 6) T(x, '改一处，测一次', 640, 568, 44, K.volt, 'center', 'd')
    } else if (s.i === 7) { (['换一根线', '换一块板子', '跑官方示例'] as const).forEach((n, k) => at(x, 260 + k * 380, 310, pop(s.on(7, 1.2 + k * 1.3)), () => { box(x, -160, -130, 320, 260, 20, K.ink); if (k === 0) { x.beginPath(); x.moveTo(-90, 10); x.bezierCurveTo(-30, -90, 30, 70, 90, -40); x.strokeStyle = K.red; x.lineWidth = 16; x.lineCap = 'round'; x.stroke() } if (k === 1) chip(x, 0, -14, 160, 90, '', 5, '#0a9aa3'); if (k === 2) T(x, 'Blink', 0, 8, 54, K.volt, 'center', 'c'); T(x, n, 0, 100, 38) })) }
    else (['说清现象', '先查电源', '一刀两半', '一次一处'] as const).forEach((n, k) => fade(x, s.on(8, k * 0.95), () => T(x, n, k % 2 ? 890 : 390, 250 + Math.floor(k / 2) * 160, 84, k % 2 ? K.volt : K.silk, 'center', 'd')))
  },
}
