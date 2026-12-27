import { arrow, at, box, chip, cl, code, disc, ease, face, fade, fan, glow, house, K, laptop, led, lerp, mark, path, pop, resistor, rnd, T, waves, wire } from '../draw'
import type { Film } from '../types'
import { PCB } from './make'
import { dmm } from './measure'
import { board } from './radio'

type X = CanvasRenderingContext2D
const RED = '#c4281c'

/* ————— 第一次，该买什么 ————— */
const GOODS: [string, number, number][] = [['ESP32 开发板', 25, 1], ['示波器', 800, 0], ['面包板和线', 12, 1], ['机械臂套件', 260, 0], ['灯、电阻、按键', 15, 1], ['传感器大礼包', 120, 0], ['万用表', 30, 1], ['USB 数据线', 8, 1]]
const GOOD5 = [0, 2, 4, 6, 7], GX = (k: number) => 150 + (k % 4) * 232, GY = (k: number) => 190 + Math.floor(k / 4) * 236
const goods = (x: X, n: number, X0: number, Y: number, k: number) => at(x, X0, Y, k, () => {
  if (n === 0) board(x, 0, 0, 0.44)
  if (n === 1) { box(x, -78, -52, 156, 104, 10, '#5b6075', K.ink, 5); box(x, -66, -40, 96, 76, 5, '#0d2b22'); x.beginPath(); for (let i = 0; i <= 30; i++) x.lineTo(-62 + i * 2.9, -2 + Math.sin(i * 0.62) * 24); x.strokeStyle = K.green; x.lineWidth = 5; x.stroke(); for (let i = 0; i < 3; i++) disc(x, 54, -28 + i * 28, 9, K.volt) }
  if (n === 2) { box(x, -78, -44, 156, 80, 7, K.silk, K.ink, 5); for (let r = 0; r < 4; r++) for (let c = 0; c < 11; c++) disc(x, -65 + c * 13, -30 + r * 17, 2.6, '#a79c96'); for (const [c, d] of [[K.red, 0], [K.volt, 26], [K.teal, 52]] as const) { x.beginPath(); x.moveTo(-58 + d, 30); x.bezierCurveTo(-50 + d, -84, 20 + d, -84, 24 + d, 4); x.strokeStyle = c; x.lineWidth = 7; x.lineCap = 'round'; x.stroke() } }
  if (n === 3) { box(x, -62, 34, 90, 20, 5, K.ink); path(x, [-18, 34, -44, -18, 20, -46, 56, -10], K.orange, 17); for (const [a, b] of [[-18, 34], [-44, -18], [20, -46]]) disc(x, a, b, 11, K.ink); path(x, [56, -10, 44, 12], K.ink, 8); path(x, [56, -10, 72, 8], K.ink, 8) }
  if (n === 4) { led(x, -48, -14, 0.8, K.red, 0.5); at(x, 8, -20, 0.42, () => resistor(x, 0, 0), 0.5); box(x, 34, -4, 48, 48, 7, K.ink); disc(x, 58, 20, 15, K.red) }
  if (n === 5) { box(x, -74, -48, 148, 98, 9, '#c98a4a', K.ink, 5); box(x, -74, -48, 148, 28, 9, '#e8b779'); T(x, '40 合 1', 0, 24, 32, K.ink, 'center', 'b', 700) }
  if (n === 6) dmm(x, 0, 0, 0.52, '3.30', 'V')
  if (n === 7) { x.beginPath(); x.moveTo(-50, 30); x.bezierCurveTo(-90, -70, 10, -70, 0, 0); x.bezierCurveTo(-8, 60, 70, 50, 54, -24); x.strokeStyle = K.ink; x.lineWidth = 11; x.lineCap = 'round'; x.stroke(); box(x, -66, 24, 32, 28, 4, K.grey, K.ink, 4); box(x, 40, -52, 28, 30, 6, K.grey, K.ink, 4) }
})
export const buy: Film = {
  id: 'buy', bg: '#a3402a', v: { h: 0, p0: 0, p2: 0, p4: 0, p6: 0, p7: 0 }, solved: { h: 5, p0: 1, p2: 1, p4: 1, p6: 1, p7: 1 }, poster: { i: 2, t: 6 },
  beats: [
    { say: '想动手，先别急着下单。新手的钱，一大半都花在了用不上的东西上。' },
    { say: '你有一百块。从货架上，挑出第一次真正需要的五样。', stop: { kind: 'tap', until: v => v.h >= 5, need: 5, hint: '点选你要买的', no: '好东西，但是第一次用不上，也超出预算了。', targets: GOODS.map(([n, , ok], k) => ({ x: GX(k), y: GY(k) - 14, r: 74, name: n, ok: () => ok === 1, set: v => { if (!v['p' + k]) { v['p' + k] = 1; v.h++ } } })) } },
    { say: '一块 ESP32，一块面包板，一包灯和电阻，一个万用表，还有一根能传数据的线。' },
    { say: '万用表别省。三十块的就够用，它是你的眼睛。没有它，你只能靠猜。' },
    { say: '那种几十个传感器的大礼包，先别买。大半会一直躺在抽屉里。想做什么，再单买什么。' },
    { say: '同样叫 ESP32，该买哪一块？', stop: { kind: 'choice', o: ['排针已经焊好的', '便宜两块钱，排针自己焊的'], a: 0, no: '你还没有烙铁呢。' } },
    { say: '选排针焊好的，带 USB 接口的，卖家给了引脚图的。这三条，能省掉一半麻烦。' },
    { say: '等快递的这几天，也别闲着。先在工作台上接一遍，到货那天，照着插就行。' },
    { say: '做出一样小东西，再买下一样。这样买，永远不会亏。' },
  ],
  draw(x, s) {
    const v = s.v
    if (s.i === 0) {
      for (let k = 0; k < 8; k++) { const q = cl((s.t - k * 0.22) / 0.5), y = lerp(-140, 250 + (k % 2) * 90, ease(q)), dust = GOODS[k][2] ? 0 : s.on(0, 3.6, 0.8); fade(x, 1 - dust * 0.62, () => at(x, 190 + k * 128, y, 1.15, () => goods(x, k, 0, 0, 1), (rnd(k) - 0.5) * 0.9)) }
      path(x, [80, 440, 80, 560, 1200, 560, 1200, 440], K.ink, 22); for (let k = 0; k < 5; k++) { const u = (s.T * 0.34 + k / 5) % 1; fade(x, 1 - u, () => { box(x, 210 + k * 200 - 44, 500 - u * 420, 88, 46, 6, K.green, K.ink, 4); T(x, '¥', 210 + k * 200, 536 - u * 420, 34, K.ink, 'center', 'b', 700) }) } return
    }
    if (s.i === 1) {
      let sum = 0; GOODS.forEach(([n, p], k) => { const on = v['p' + k] === 1; if (on) sum += p; box(x, GX(k) - 106, GY(k) - 104, 212, 212, 14, on ? K.volt : K.silk, K.ink, 5); goods(x, k, GX(k), GY(k) - 20, 0.92); T(x, n, GX(k), GY(k) + 66, 25, K.ink, 'center', 'b', 600); T(x, '¥' + p, GX(k), GY(k) + 96, 26, p > 100 ? RED : K.ink, 'center', 'b', 700); if (on) mark(x, GX(k) + 92, GY(k) - 94, true, 0.62) })
      T(x, '预算', 1106, 118, 38, K.silk); box(x, 1050, 140, 112, 330, 14, K.ink); const h = 306 * cl(sum / 100); box(x, 1062, 458 - h, 88, h, 8, K.green); T(x, '¥' + sum, 1106, 526, 54, K.volt, 'center', 'b', 700); return
    }
    if (s.i === 2 || s.i === 8) {
      if (s.i === 8) { const a = s.T * 0.9; x.beginPath(); x.arc(640, 325, 175, 0, 7); x.strokeStyle = K.ink; x.lineWidth = 24; x.stroke(); disc(x, 640 + 175 * Math.cos(a), 325 + 175 * Math.sin(a), 15, K.volt); (['做一样', '学会了', '买一样'] as const).forEach((n, k) => { const g = -Math.PI / 2 + k * 2.094; at(x, 640 + 185 * Math.cos(g), 325 + 185 * Math.sin(g), pop(s.on(8, 0.2 + k * 0.6)), () => { disc(x, 0, 0, 84, K.silk, K.ink, 6); T(x, n, 0, 15, 40, K.ink, 'center', 'd') }) }); goods(x, 0, 220, 320, 1.5); goods(x, 4, 1060, 320, 1.7); return }
      GOOD5.forEach((n, k) => { const X0 = 150 + k * 245; at(x, X0, 300, pop(s.on(2, [0.1, 1.6, 2.8, 4.4, 5.6][k])), () => { box(x, -112, -150, 224, 290, 16, K.silk, K.ink, 6); goods(x, n, 0, -36, 1.12); T(x, GOODS[n][0], 0, 74, 28, K.ink, 'center', 'b', 600); T(x, '约 ¥' + GOODS[n][1], 0, 116, 30, RED, 'center', 'b', 700) }) }); fade(x, s.on(2, 6.6), () => T(x, '加起来，不到一百块', 640, 540, 50, K.volt, 'center', 'd')); return
    }
    if (s.i === 3) { dmm(x, 440, 320, 1.75, (4.98 + 0.02 * Math.sin(s.T * 3)).toFixed(2), 'V'); for (const e of [-1, 1]) { disc(x, 940 + e * 88, 260, 66, '#fff', K.ink, 6); disc(x, 940 + e * 88 + Math.sin(s.T * 1.3) * 20, 266, 30, K.ink) } T(x, '约 ¥30', 940, 430, 66, K.volt, 'center', 'b', 700); T(x, '够用好几年', 940, 496, 40); return }
    if (s.i === 4) {
      path(x, [90, 210, 90, 540, 860, 540, 860, 210], K.ink, 20); for (let k = 0; k < 24; k++) { const X0 = 150 + (k % 8) * 92, Y = 280 + Math.floor(k / 8) * 88, use = k === 11; fade(x, use ? 1 : 1 - s.on(4, 2.6, 1) * 0.66, () => { box(x, X0 - 36, Y - 30, 72, 60, 7, ['#2b6cb0', '#0c5a3a', '#7a2436', '#5b2a86'][k % 4], K.ink, 4); disc(x, X0 - 12, Y, 13, K.grey); disc(x, X0 + 16, Y, 8, K.volt) }); if (!use && k % 5 === 1) fade(x, s.on(4, 3.2), () => T(x, 'z', X0 + 24, Y - 36 - ((s.T * 14 + k * 9) % 26), 36, K.silk, 'center', 'd')) }
      fade(x, s.on(4, 5), () => { arrow(x, 440, 200, 440, 316, K.volt, 10); T(x, '只用得上这一个', 440, 170, 42, K.volt, 'center', 'b', 600) }); at(x, 1060, 340, 1, () => goods(x, 5, 0, 0, 1.7)); mark(x, 1180, 250, false, 1.1); return
    }
    if (s.i === 5 || s.i === 6) {
      const pins = (X0: number, k: number) => at(x, X0, 320, k, () => { for (const e of [-1, 1]) for (let i = 0; i < 9; i++) box(x, e * 88 + (e < 0 ? -48 : 0), -122 + i * 32, 48, 9, 3, K.grey) })
      if (s.i === 5) { pins(360, 1.25); board(x, 360, 320, 1.25); board(x, 860, 320, 1.25); for (const e of [-1, 1]) at(x, 860 + e * 195, 330, 1, () => { box(x, -13, -130, 26, 260, 4, K.ink); for (let i = 0; i < 9; i++) path(x, [-24, -114 + i * 28, 24, -114 + i * 28], K.volt, 6) }, e * 0.13); T(x, '排针焊好了', 360, 578, 38); T(x, '排针另外给你', 860, 578, 38); return }
      pins(420, 1.4); board(x, 420, 320, 1.4); (['排针焊好了', '有 USB 接口', '有引脚图'] as const).forEach((n, k) => { const q = s.on(6, [0.5, 1.9, 3.3][k]), Y = 170 + k * 140; fade(x, q, () => { mark(x, 760, Y, true, 0.9); T(x, n, 820, Y + 18, 52, K.volt, 'left', 'b', 600) }) }); return
    }
    laptop(x, 380, 320, 1.15, () => { box(x, -170, -20, 340, 100, 6, '#eae4de', K.ink, 4); for (let r = 0; r < 4; r++) for (let c = 0; c < 20; c++) disc(x, -156 + c * 16.5, -4 + r * 22, 2.4, '#a79c96'); led(x, 60, -36, 0.5 + 0.5 * Math.sin(s.T * 5), K.red, 0.62); x.beginPath(); x.moveTo(-120, 20); x.bezierCurveTo(-110, -120, 20, -120, 40, 20); x.strokeStyle = K.teal; x.lineWidth = 8; x.stroke() })
    const X0 = lerp(1500, 930, ease(s.t / 3.4)); at(x, X0, 400, 1.1, () => { box(x, -150, -110, 200, 170, 10, K.volt, K.ink, 6); box(x, 50, -60, 100, 120, 12, K.silk, K.ink, 6); box(x, 74, -44, 56, 46, 5, K.teal); T(x, '快递', -50, -8, 58, K.ink, 'center', 'd'); for (const e of [-90, 90]) { disc(x, e, 66, 32, K.ink); disc(x, e, 66, 12, K.grey) } }); path(x, [660, 512, 1240, 512], K.ink, 10)
  },
}

/* ————— 电脑认不出我的板子 ————— */
const usb = (x: X, X0: number, Y: number, k: number, cores: number) => at(x, X0, Y, k, () => { box(x, -300, -46, 230, 92, 46, K.ink); box(x, -90, -34, 60, 68, 6, '#4a4c78'); const cs = cores === 4 ? [K.red, '#fff', K.green, '#8d91a0'] : [K.red, '#8d91a0']; cs.forEach((c, i) => { const y = (i - (cs.length - 1) / 2) * (cores === 4 ? 26 : 44); x.beginPath(); x.moveTo(-32, y * 0.5); x.bezierCurveTo(30, y * 0.6, 50, y * 1.7, 150, y * 1.9); x.strokeStyle = c; x.lineWidth = 15; x.lineCap = 'round'; x.stroke(); path(x, [150, y * 1.9, 184, y * 1.9], K.copper, 9) }) })
const PORTS = ['蓝牙耳机', 'usbserial-1410', 'debug-console']
export const port: Film = {
  id: 'port', bg: '#1f4a7a', v: { a: 0, b: 0, p: 0 }, solved: { a: 1, b: 0, p: 1 }, poster: { i: 0, t: 5 },
  beats: [
    { say: '板子插上了，灯也亮了。可是电脑里，怎么也找不到它。' },
    { say: '头号嫌疑，是这根线。有的线只管充电，不传数据。灯会亮，电脑却什么也听不见。' },
    { say: '剪开看看里面。哪一根，才能传数据？', stop: { kind: 'tap', until: v => v.a === 1, hint: '数一数，里面有几根芯', no: '它只有两根芯，全用来送电了。', targets: [{ x: 700, y: 200, r: 92, name: '上面的线', ok: () => false }, { x: 700, y: 430, r: 92, name: '下面的线', ok: () => true, set: v => { v.a = 1 } }] } },
    { say: '两根送电，两根说话，一共要四根。找到一根好的，就给它贴个标签。' },
    { say: '线没问题，再看 USB 口旁边的小芯片。它是翻译，把 USB 翻成串口。电脑得先认识它。' },
    { say: '新系统大多认识。不认识的话，看清芯片上印的字，去它的官网，下载驱动。' },
    { say: '列表里有三个端口，哪个才是它？', stop: { kind: 'choice', o: ['挨个试一遍', '拔掉板子，看谁消失', '选第一个'], a: 1, no: '有个更聪明的办法，只要两秒钟。' } },
    { say: '拔掉，少了谁，就是谁。再插回去，选中它。' },
    { say: '上传的时候，一直停在 Connecting，怎么办？按住板子上的 BOOT 键。', stop: { kind: 'hold', key: 'b', label: '按住 BOOT', hint: '看到开始写入，再松手', until: v => v.p >= 1 } },
    { say: '换线，看芯片，拔一拔，按住 BOOT。四步走完，绝大多数板子，都能认出来。' },
  ],
  draw(x, s) {
    const v = s.v
    const cable = (a: number, b: number, y: number, c: string = K.ink) => { x.beginPath(); x.moveTo(a, y); x.bezierCurveTo(a + 90, y + 130, b - 90, y + 130, b, y); x.strokeStyle = c; x.lineWidth = 18; x.lineCap = 'round'; x.stroke() }
    if (s.i <= 1) {
      laptop(x, 310, 320, 1.05, () => { if (s.i === 0) { T(x, '端口', -160, -84, 36, K.ink, 'left', 'b', 700); T(x, '（空的）', 0, 30, 44, '#8a8f9c'); } else { T(x, '？', 0, 40, 160, RED, 'center', 'd') } }); cable(570, 850, 450); board(x, 960, 330, 1.1, s.i === 0 ? 'on' : 'on'); disc(x, 1100, 200, 13, K.red); glow(x, 1100, 200, 70, K.red, 0.8); T(x, '灯亮着', 1160, 164, 34)
      for (let k = 0; k < 5; k++) { const u = (s.T * 0.5 + k / 5) % 1, px = lerp(580, 840, u), py = 450 + 98 * 4 * u * (1 - u); disc(x, px, py, 6, K.volt) }
      if (s.i === 1) { const u = (s.T * 0.35) % 1, back = u > 0.5 ? 1 - u : u; at(x, lerp(850, 660, back * 2), 392, 0.9, () => { box(x, -56, -30, 112, 56, 8, K.silk); T(x, '你好', 0, 10, 34, K.ink) }); if (u > 0.42 && u < 0.62) mark(x, 640, 390, false, 0.8) } return
    }
    if (s.i === 2 || s.i === 3) { const ok = s.i === 3 || v.a === 1; if (s.i === 2) usb(x, 520, 200, 1.1, 2); fade(x, 1, () => usb(x, s.i === 3 ? 400 : 520, s.i === 3 ? 320 : 430, s.i === 3 ? 1.35 : 1.1, 4)); if (s.i === 2) { T(x, '？', 990, 330, 170, K.volt, 'center', 'd'); if (ok) mark(x, 820, 430, true, 1.1); return } fade(x, s.on(3, 0.3), () => { T(x, '红、灰：送电', 720, 240, 44, K.volt, 'left', 'b', 600) }); fade(x, s.on(3, 1.2), () => { T(x, '白、绿：说话', 720, 330, 44, K.green, 'left', 'b', 600) }); at(x, 170, 440, pop(s.on(3, 4.2)), () => { path(x, [0, -60, 0, -10], K.silk, 6); box(x, -100, -14, 200, 84, 8, K.volt, K.ink, 5); T(x, '能传数据', 0, 42, 38, K.ink, 'center', 'd') }, -0.06); return }
    if (s.i === 4 || s.i === 5) {
      if (s.i === 4) { T(x, 'USB', 190, 240, 64, K.silk, 'center', 'b', 700); T(x, '串口', 1090, 240, 64, K.volt, 'center', 'd'); chip(x, 640, 330, 300, 210, '', 7); face(x, 640, 316, 'on', 1.2, Math.sin(s.T * 3) * 9); T(x, '翻译', 640, 512, 48, K.volt, 'center', 'd'); for (let k = 0; k < 6; k++) { const u = (s.T * 0.28 + k / 6) % 1; if (u < 0.42) box(x, lerp(90, 460, u / 0.42), 318, 40, 26, 5, K.silk); if (u > 0.58) T(x, k % 2 ? '1' : '0', lerp(830, 1210, (u - 0.58) / 0.42), 346, 46, K.volt, 'center', 'c') } return }
      const N = ['CP2102', 'CH340', 'CH343', 'CH9102'], OK = ['系统多半自带', '系统多半自带', '常常要自己装', '常常要自己装']; N.forEach((n, k) => at(x, 190 + k * 300, 280, pop(s.on(5, 0.2 + k * 0.35)), () => { chip(x, 0, 0, 220, 130, n, 5); T(x, OK[k], 0, 142, 32, k < 2 ? K.green : K.volt, 'center', 'b', 600) })); fade(x, s.on(5, 2.6), () => { T(x, '以芯片上印的字为准', 640, 540, 46, K.silk, 'center', 'd') }); return
    }
    if (s.i === 6 || s.i === 7) {
      const out = s.i === 7 && s.t > 0.4 && s.t < s.d * 0.62, sel = s.i === 7 && s.t > s.d * 0.76; laptop(x, 370, 320, 1.4, () => { T(x, '选择端口', -170, -92, 32, K.ink, 'left', 'b', 700); PORTS.forEach((n, k) => { if (k === 1 && out) { box(x, -176, -66 + k * 56, 352, 48, 6, null, RED, 4); return } box(x, -176, -66 + k * 56, 352, 48, 6, k === 1 && sel ? K.volt : '#ebe5df'); T(x, n, -160, -32 + k * 56, 28, K.ink, 'left', k ? 'c' : 'b') }) }); const dx = out ? 90 : 0; path(x, [720, 510, out ? 850 : 1010, 510], K.ink, 18); if (out) box(x, 850, 494, 44, 32, 5, K.grey, K.ink, 5); board(x, 1010 + dx, 330, 1.05, out ? 'off' : 'on'); if (s.i === 7) T(x, out ? '拔掉' : '插上', 1010 + dx, 570, 46, out ? K.volt : K.silk, 'center', 'd'); return
    }
    if (s.i === 8) {
      v.p = v.b ? cl(v.p + s.dt / 1.8) : v.p >= 1 ? 1 : 0; const w = v.p > 0.25; laptop(x, 350, 320, 1.25, () => { x.fillStyle = K.ink; x.fillRect(-192, -142, 384, 244); if (!w) T(x, 'Connecting' + '.'.repeat(1 + (Math.floor(s.T * 3) % 5)), -176, -20, 34, K.volt, 'left', 'c'); else { T(x, 'Writing…', -176, -40, 34, K.green, 'left', 'c'); box(x, -176, 0, 340, 34, 6, '#4a4c78'); box(x, -176, 0, 340 * cl((v.p - 0.25) / 0.75), 34, 6, K.green); T(x, v.p >= 1 ? '写好了' : '', -176, 84, 38, K.silk, 'left', 'd') } }); board(x, 960, 310, 1.35, v.p >= 1 ? 'wow' : v.b ? 'on' : 'off'); for (const [e, n] of [[-1, 'EN'], [1, 'BOOT']] as const) { box(x, 960 + e * 62 - 30, 470, 60, 44, 7, K.grey, K.ink, 5); disc(x, 960 + e * 62, 492, e > 0 && v.b ? 11 : 15, e > 0 ? K.volt : K.ink); T(x, n, 960 + e * 80, 566, 34, e > 0 ? K.volt : K.silk, 'center', 'b', 700) } if (v.b) glow(x, 1022, 492, 90, K.volt, 0.8); return
    }
    (['换一根线', '看小芯片', '拔一拔', '按住 BOOT'] as const).forEach((n, k) => at(x, 180 + k * 307, 310, pop(s.on(9, k * 0.85)), () => { box(x, -138, -140, 276, 280, 18, K.silk, K.ink, 6); T(x, String(k + 1), -100, -84, 50, RED, 'center', 'b', 700); if (k === 0) at(x, 26, -20, 0.42, () => usb(x, 0, 0, 1, 4)); if (k === 1) chip(x, 0, -20, 140, 76, 'CH340', 4); if (k === 2) { const d = Math.max(0, Math.sin(s.T * 3)) * 22; box(x, -70 - d, -46, 60, 50, 7, K.ink); box(x, 6 + d, -40, 74, 38, 5, K.grey, K.ink, 5) } if (k === 3) { box(x, -46, -60, 92, 76, 10, K.grey, K.ink, 6); disc(x, 0, -22, 24, K.volt, K.ink, 5) } T(x, n, 0, 104, 42, K.ink, 'center', 'd') }))
  },
}

/* ————— 第一个焊点 ————— */
const TIN = '#e3e6ee'
/** 一个焊点的剖面。kind：0 球，1 好的，2 太少；q 是锡流开的程度 */
const joint = (x: X, X0: number, Y: number, k: number, kind: number, q = 1) => at(x, X0, Y, k, () => {
  box(x, -120, 0, 240, 54, 4, PCB); box(x, -78, -10, 156, 13, 3, K.copper); path(x, [0, -140, 0, 48], K.grey, 18); if (q <= 0.02) return
  x.beginPath(); if (kind === 0) x.ellipse(0, -62, 52, 48, 0, 0, 7); else if (kind === 1) { x.moveTo(-76 * q, -10); x.quadraticCurveTo(-20, -24, -12, -30 - 80 * q); x.lineTo(12, -30 - 80 * q); x.quadraticCurveTo(20, -24, 76 * q, -10) } else { x.moveTo(-34, -10); x.quadraticCurveTo(0, -30, 34, -10) } x.closePath(); x.fillStyle = TIN; x.fill(); x.strokeStyle = K.ink; x.lineWidth = 4; x.stroke()
})
const iron = (x: X, X0: number, Y: number, k: number) => at(x, X0, Y, k, () => { path(x, [0, 0, -62, -56], K.copper, 18); path(x, [-62, -56, -230, -210], K.ink, 38); path(x, [-84, -76, -132, -120], K.volt, 38) })
const tinWire = (x: X, a: number, b: number, c: number, d: number) => { path(x, [a, b, c, d], TIN, 12) }
export const solder: Film = {
  id: 'solder', bg: '#7a2436', v: { b: 0, q: 0, a: 0 }, solved: { b: 0, q: 0.68, a: 1 }, poster: { i: 3, t: 4 },
  beats: [
    { say: '三百多度的烙铁，听起来吓人。其实学会它，用不了一个下午。' },
    { say: '先记住一件事：锡，会往热的地方流。所以要烫热的，是焊盘和引脚，不是锡。' },
    { say: '你来试试。按住，让烙铁同时贴着焊盘和引脚。等到刚刚好，就松手。', stop: { kind: 'hold', key: 'b', label: '按住加热', hint: '指针走进绿色再松手。早了没热透，晚了会烫坏', until: v => v.q >= 0.55 && v.q <= 0.82 } },
    { say: '大约两秒。热够了，再从另一边送锡。它一下子就化开，自己流成一座小火山。' },
    { say: '顺序也有讲究。先拿走锡丝，再拿走烙铁。然后别动，等它变硬。' },
    { say: '这四个焊点，只有一个是好的。点出来。', stop: { kind: 'tap', until: v => v.a === 1, hint: '想想小火山的样子', no: '不是它。好的锡，会贴着焊盘流开。', targets: [{ x: 190, y: 330, r: 82, name: '圆球', ok: () => false }, { x: 500, y: 330, r: 82, name: '两个连在一起', ok: () => false }, { x: 810, y: 330, r: 82, name: '小火山', ok: () => true, set: v => { v.a = 1 } }, { x: 1100, y: 330, r: 82, name: '薄薄一点', ok: () => false }] } },
    { say: '圆球叫虚焊，看着连上了，其实没有。两个点粘在一起，叫连锡，会短路。' },
    { say: '焊坏了不怕。加一点助焊剂，再烫一遍，锡会重新流开。多出来的，用吸锡带吸走。' },
    { say: '打开窗户，戴上眼镜，烙铁用完，放回架子。焊完了，先洗手，再吃东西。' },
    { say: '第一次，就从一排排针开始。歪了也没关系，每个人的第一排，都是歪的。' },
  ],
  draw(x, s) {
    const v = s.v
    if (s.i === 0) { const w = Math.sin(s.T * 1.4) * 8; at(x, 700, 470 + w, 1.7, () => iron(x, 0, 0, 1)); glow(x, 700, 470 + w, 190, '#ff5a45', 0.75 + 0.2 * Math.sin(s.T * 4)); for (let k = 0; k < 3; k++) { x.beginPath(); for (let i = 0; i <= 24; i++) x.lineTo(720 + k * 46 + Math.sin(i * 0.5 + s.T * 3 + k) * 13, 440 - i * 12); x.strokeStyle = '#ffffff55'; x.lineWidth = 8; x.lineCap = 'round'; x.stroke() } T(x, '350 °C', 1010, 330, 92, K.volt, 'center', 'b', 700); return }
    if (s.i === 1) { const q = (s.T * 0.35) % 1, hot = s.on(1, 2.6, 1); glow(x, 640, 390, 260, '#ff5a45', hot * 0.8); joint(x, 640, 400, 2, 1, 0); if (hot > 0.5) for (let k = 0; k < 7; k++) { const u = (q + k / 7) % 1; disc(x, lerp(1020, 660, u), lerp(170, 372, u) - Math.sin(u * 3.14) * 34, 13, TIN) } iron(x, 590, 376, 1.2); T(x, '热', 640, 584, 60, '#ffb199', 'center', 'd'); T(x, '锡', 1090, 172, 60, K.silk, 'center', 'd'); return }
    if (s.i === 2) {
      if (v.b) v.q = Math.min(1.2, v.q + s.dt / 2.9); else if (!(v.q >= 0.55 && v.q <= 0.82)) v.q = Math.max(0, v.q - s.dt * 0.9); const q = v.q, bad = q > 0.82; glow(x, 430, 400, 260, bad ? '#ff2a10' : '#ff5a45', cl(q) * 0.9); joint(x, 430, 420, 1.9, 1, 0); if (v.b || q > 0.02) iron(x, 384, 398, 1.2); if (bad) for (let k = 0; k < 6; k++) { const u = (s.T * 0.8 + k / 6) % 1; fade(x, 1 - u, () => disc(x, 430 + Math.sin(k * 5 + u * 4) * 50, 380 - u * 220, 16 + u * 26, '#4a3a40')) }
      x.lineCap = 'butt'; const arc = (a: number, b: number, c: string) => { x.beginPath(); x.arc(950, 360, 170, Math.PI * (1 + a), Math.PI * (1 + b)); x.strokeStyle = c; x.lineWidth = 46; x.stroke() }; arc(0, 0.46, '#5d7fb8'); arc(0.46, 0.7, K.green); arc(0.7, 1, K.red); const g = Math.PI * (1 + cl(q / 1.18)); path(x, [950, 360, 950 + 150 * Math.cos(g), 360 + 150 * Math.sin(g)], K.silk, 12); disc(x, 950, 360, 20, K.silk); T(x, bad ? '烫坏了，松手重来' : q >= 0.55 ? '刚刚好，松手！' : q > 0.02 ? '还没热透' : '准备', 950, 470, 50, bad ? '#ffb199' : q >= 0.55 ? K.volt : K.silk, 'center', 'd'); return
    }
    if (s.i === 3) { const q = ease((s.t - 1.6) / 1.6); glow(x, 640, 400, 260, '#ff5a45', 0.75); joint(x, 640, 420, 2.1, 1, Math.max(0.02, q)); iron(x, 566, 396, 1.3); tinWire(x, lerp(860, 730, cl(s.t / 1.4)), lerp(260, 370, cl(s.t / 1.4)), 1080, 140); T(x, '小火山', 640, 594, 52, K.volt, 'center', 'd'); return }
    if (s.i === 4) { const a = ease((s.t - 1.7) / 0.7), b = ease((s.t - 2.9) / 0.7), c = s.on(4, 4.2); joint(x, 640, 420, 2.1, 1, 1); glow(x, 640, 400, 240, '#ff5a45', 0.7 * (1 - c)); iron(x, 566 - b * 260, 396 - b * 230, 1.3); tinWire(x, 730 + a * 240, 370 - a * 200, 1080 + a * 240, 140 - a * 200); T(x, c > 0.5 ? '别动，等它变硬' : b > 0.3 ? '第二，拿走烙铁' : a > 0.3 ? '第一，拿走锡丝' : '', 640, 594, 50, K.volt, 'center', 'd'); return }
    if (s.i === 5 || s.i === 6) {
      const one = s.i === 6; const br = (X0: number, k: number) => at(x, X0, 400, k, () => { box(x, -150, 0, 300, 54, 4, PCB); for (const e of [-60, 60]) { box(x, e - 44, -10, 88, 13, 3, K.copper); path(x, [e, -130, e, 48], K.grey, 16) } x.beginPath(); x.moveTo(-108, -10); x.quadraticCurveTo(-60, -100, 0, -56); x.quadraticCurveTo(60, -100, 108, -10); x.closePath(); x.fillStyle = TIN; x.fill(); x.strokeStyle = K.ink; x.lineWidth = 4; x.stroke() })
      if (!one) { joint(x, 190, 400, 1, 0); br(500, 1); joint(x, 810, 400, 1, 1); joint(x, 1100, 400, 1, 2); if (v.a) { glow(x, 810, 350, 170, K.volt, 0.5); mark(x, 810, 180, true, 1.1) } return }
      const sec = s.on(6, s.d * 0.52, 0.4); fade(x, 1 - sec * 0.65, () => { joint(x, 360, 430, 1.75, 0); path(x, [300, 412, 420, 412], K.red, 7, [4, 14]); T(x, '虚焊', 360, 164, 60, K.volt, 'center', 'd') }); fade(x, 0.35 + sec * 0.65, () => { br(900, 1.6); T(x, '连锡', 900, 164, 60, K.volt, 'center', 'd'); if (sec > 0.5) glow(x, 900, 340, 200, '#ff5a45', 0.4 + 0.4 * Math.sin(s.T * 14)) }); return
    }
    if (s.i === 7) { const sec = s.t > s.d * 0.62; if (!sec) { const q = ease((s.t - 2.4) / 1.5); joint(x, 560, 420, 2, q > 0.3 ? 1 : 0, q > 0.3 ? q : 1); glow(x, 560, 400, 240, '#ff5a45', q * 0.7); iron(x, 490, 392, 1.25); at(x, 930, 330, 1.2, () => { box(x, -50, -60, 100, 130, 12, K.volt, K.ink, 6); box(x, -26, -90, 52, 32, 6, K.ink); T(x, '助焊剂', 0, 20, 29, K.ink, 'center', 'b', 700) }); for (let k = 0; k < 3; k++) { const u = (s.T * 0.8 + k / 3) % 1; disc(x, lerp(860, 610, u), lerp(270, 350, u) - Math.sin(u * 3.14) * 40, 9, K.volt) } } else { const q = ease((s.t - s.d * 0.62) / 1.6); joint(x, 560, 420, 2, 1, 1); fade(x, 1 - q, () => at(x, 560, 420, 2, () => { x.beginPath(); x.ellipse(46, -46, 60, 34, 0, 0, 7); x.fillStyle = TIN; x.fill(); x.strokeStyle = K.ink; x.lineWidth = 4; x.stroke() })); for (let k = 0; k < 22; k++) path(x, [690 + k * 19, 374 - k * 11, 706 + k * 19, 348 - k * 11], k < q * 11 ? TIN : K.copper, 12); T(x, '吸锡带', 1000, 380, 48, K.volt, 'center', 'd') } return }
    if (s.i === 8) { const N = ['开窗通风', '戴上眼镜', '放回架子', '先洗手']; N.forEach((n, k) => at(x, 180 + k * 307, 300, pop(s.on(8, [0, 1, 2, 3.7][k])), () => { box(x, -138, -150, 276, 300, 18, K.silk, K.ink, 6); if (k === 0) { box(x, -62, -112, 124, 130, 6, '#9fd8f0', K.ink, 7); path(x, [0, -112, 0, 18], K.ink, 7); path(x, [-62, -48, 62, -48], K.ink, 7); waves(x, -30, -40, s.T * 0.5, 90, -0.3, 0.3, '#fff', 2, 7) } if (k === 1) { for (const e of [-1, 1]) disc(x, e * 48, -44, 42, '#9fd8f0', K.ink, 9); path(x, [-8, -50, 8, -50], K.ink, 9) } if (k === 2) { for (let i = 0; i < 6; i++) { x.beginPath(); x.ellipse(-34 + i * 15, 0 - i * 9, 12, 30, 0.6, 0, 7); x.strokeStyle = K.ink; x.lineWidth = 6; x.stroke() } path(x, [-20, -8, 78, -86], K.volt, 20) } if (k === 3) { box(x, -44, -70, 88, 46, 22, '#f3c7a5', K.ink, 5); for (let i = 0; i < 5; i++) { const u = (s.T + i / 5) % 1; disc(x, -40 + i * 20, -16 + u * 40, 9, K.blue) } } T(x, n, 0, 112, 46, K.ink, 'center', 'd') })); return }
    board(x, 640, 300, 1.5, 'wow'); for (const e of [-1, 1]) for (let i = 0; i < 9; i++) { const w = e < 0 ? (rnd(i) - 0.5) * 20 : 0, y = 122 + i * 42; path(x, [640 + e * 150, y, 640 + e * 226, y + w], K.grey, 11); disc(x, 640 + e * 152, y, 9 + (e < 0 ? rnd(i + 9) * 5 : 2), TIN) } T(x, '第一排', 280, 320, 60, K.silk, 'center', 'd'); T(x, '第二排', 1010, 320, 60, K.volt, 'center', 'd')
  },
}

/* ————— 一百页的手册，只看三处 ————— */
const ROWS: [string, string, string][] = [['测量范围', '300 … 1100', 'hPa'], ['工作电压 VDD', '1.71 … 3.6', 'V'], ['耗电（每秒测一次）', '3.6', 'µA'], ['外形', '2.5 × 2.5', 'mm']]
const PINS8 = ['GND', 'CSB', 'SDI', 'SCK', 'SDO', 'VDDIO', 'GND', 'VDD']
const P8 = (k: number): [number, number] => [k < 4 ? 400 : 880, 150 + (k < 4 ? k : 7 - k) * 112]
const page = (x: X, X0: number, Y: number, w: number, h: number, head: string) => { box(x, X0 + 10, Y + 12, w, h, 6, '#00000033'); box(x, X0, Y, w, h, 6, K.silk); T(x, head, X0 + 34, Y + 56, 36, K.ink, 'left', 'b', 700); path(x, [X0 + 34, Y + 78, X0 + w - 34, Y + 78], K.ink, 4) }
export const sheet: Film = {
  id: 'sheet', bg: '#2d5266', v: { a: 0, g: 0 }, solved: { a: 1, g: 1 }, poster: { i: 1, t: 7 },
  beats: [
    { say: '一颗芝麻大的芯片，配了一份几十页的英文手册。没有人会从头读到尾。' },
    { say: '老手只翻三个地方。它吃几伏，它最多受得了多少，每只脚是干什么的。' },
    { say: '第一处，工作电压。在这张表里，把它点出来。', stop: { kind: 'tap', until: v => v.a === 1, hint: '找单位是伏特的那一行', no: '看看单位，这一行说的不是电压。', targets: ROWS.map(([n], k) => ({ x: 1010, y: 247 + k * 84, r: 38, name: n, ok: () => k === 1, set: v => { v.a = 1 } })) } },
    { say: '最高三点六伏。所以它能接 ESP32 的三点三伏，不能直接接五伏。' },
    { say: '第二处，叫绝对最大值。它不是推荐值，是死亡线。碰一下，就可能会坏。' },
    { say: '这颗芯片的死亡线，是四点二五伏。要是接上五伏，会怎样？', stop: { kind: 'choice', o: ['照样工作，没关系', '可能当场坏，也可能过几周才坏', '它会自己断电保护'], a: 1, no: '过了死亡线，厂家什么都不保证。' } },
    { say: '第三处，引脚图。先找电源，再找地，最后找信号。点出一只接地的脚。', stop: { kind: 'tap', until: v => v.g === 1, hint: '地，写作 GND', no: '不是它。地，写作 GND。', targets: PINS8.map((n, k) => ({ x: P8(k)[0], y: P8(k)[1], r: 46, name: `${k + 1} 号脚 ${n}`, ok: () => n === 'GND', set: v => { v.g = 1 } })) } },
    { say: '看不懂英文，就把那一页截图给 AI。但是数字，要自己回到原文，核对一遍。' },
    { say: '还有一页是宝藏，叫典型电路。该怎么接，厂家已经画好了，照着抄就行。' },
    { say: '电压，极限，引脚。先看这三处，剩下的，用到了再翻。' },
  ],
  draw(x, s) {
    const v = s.v
    if (s.i === 0) { chip(x, 260, 330, 90, 70, '', 3); T(x, '2.5 毫米', 260, 450, 38); for (let k = 0; k < 14; k++) { const a = ease(cl((s.t - k * 0.1) / 0.5)); box(x, 620 + Math.sin(k * 3) * 7, 520 - k * 27 * a, 460, 24, 3, k % 2 ? '#e9e2db' : K.silk, '#8a8078', 2) } const Y = 140; at(x, 850, Y + 12, 1, () => { box(x, -230, -26, 460, 48, 4, K.silk, K.ink, 5); T(x, 'DATASHEET', 0, 12, 36, K.ink, 'center', 'b', 700) }); return }
    if (s.i === 1 || s.i === 9) { (['电压', '极限', '引脚'] as const).forEach((n, k) => at(x, 240 + k * 400, 310, pop(s.on(s.i, s.i === 1 ? [1.9, 3.4, 5.2][k] : k * 0.6)), () => { box(x, -168, -180, 336, 360, 8, K.silk); for (let i = 0; i < 6; i++) box(x, -136, -140 + i * 26, 272 - rnd(i + k * 7) * 90, 10, 3, '#d3cbc4'); disc(x, 0, 58, 86, K.volt, K.ink, 6); if (k === 0) T(x, 'V', 0, 88, 86, K.ink, 'center', 'b', 700); if (k === 1) { path(x, [-54, 58, 54, 58], RED, 12); T(x, 'MAX', 0, 36, 38, K.ink, 'center', 'b', 700); T(x, '✕', 0, 112, 44, RED, 'center', 'b', 700) } if (k === 2) { box(x, -34, 30, 68, 56, 6, K.ink); for (const e of [-1, 1]) for (let i = 0; i < 3; i++) path(x, [e * 34, 40 + i * 18, e * 54, 40 + i * 18], K.ink, 7) } T(x, n, 0, 232, 58, K.volt, 'center', 'd') })); return }
    if (s.i === 2 || s.i === 3) { page(x, 150, 90, 980, 470, 'BME280 温湿度气压传感器'); ROWS.forEach(([a, b, u], k) => { if (k === 3 && s.i === 3) return; const y = 260 + k * 84, hot = k === 1 && (v.a === 1 || s.i === 3); if (hot) box(x, 170, y - 50, 940, 74, 8, K.volt); T(x, a, 192, y, 36, K.ink, 'left', 'b', hot ? 700 : 500); T(x, b, 780, y, 36, K.ink, 'center', 'c'); T(x, u, 1010, y, 36, K.ink, 'center', 'c') }); if (s.i === 3) { at(x, 300, 500, pop(s.on(3, 2.2)), () => { box(x, -120, -46, 240, 92, 12, K.green, K.ink, 6); T(x, '3.3V ✓', 0, 16, 48, K.ink, 'center', 'b', 700) }); at(x, 960, 500, pop(s.on(3, 4.4)), () => { box(x, -120, -46, 240, 92, 12, K.red, K.ink, 6); T(x, '5V ✕', 0, 16, 48, K.silk, 'center', 'b', 700) }) } return }
    if (s.i === 4 || s.i === 5) { const Y = (u: number) => 540 - (u / 5.6) * 440, u = s.i === 4 ? 3.3 + 1.1 * ease((s.t - 3.4) / 2.4) : 5; box(x, 210, 100, 130, 440, 14, K.ink); const over = u > 4.25; box(x, 226, Y(u), 98, 536 - Y(u), 8, over ? K.red : K.green); path(x, [170, Y(4.25), 800, Y(4.25)], K.red, 10); T(x, '4.25 V 死亡线', 820, Y(4.25) + 14, 44, '#ff9a8c', 'left', 'b', 700); path(x, [170, Y(3.6), 640, Y(3.6)], K.green, 6, [4, 14]); T(x, '3.6 V 工作上限', 660, Y(3.6) + 34, 36, K.green, 'left', 'b', 600); T(x, u.toFixed(1) + ' V', 275, 82, 46, over ? '#ff9a8c' : K.silk, 'center', 'b', 700); if (over && s.i === 4) glow(x, 520, 420, 200, '#ff3d22', 0.6); chip(x, 520, 420, 190, 130, '', 5); face(x, 520, 412, s.i === 5 ? 'wow' : over ? 'dizzy' : 'on', 0.85); if (s.i === 5) T(x, '？', 940, 470, 170, K.volt, 'center', 'd'); return }
    if (s.i === 6) { box(x, 500, 110, 280, 430, 18, K.ink); disc(x, 536, 146, 11, '#5a5c88'); T(x, 'BME280', 640, 340, 48, K.silk, 'center', 'b', 700); PINS8.forEach((n, k) => { const [a, b] = P8(k), L = k < 4, hot = n === 'GND' && v.g === 1; path(x, [L ? a + 46 : a - 46, b, L ? 500 : 780, b], K.grey, 16); disc(x, a, b, 42, hot ? K.volt : K.silk, K.ink, 5); T(x, String(k + 1), a, b + 13, 38, K.ink, 'center', 'b', 700); T(x, n, L ? a - 66 : a + 66, b + 14, 40, hot ? K.volt : K.silk, L ? 'right' : 'left', 'c') }); return }
    if (s.i === 7) { page(x, 90, 110, 430, 420, 'Electrical char.'); for (let i = 0; i < 6; i++) { box(x, 124, 214 + i * 46, 180 - rnd(i) * 60, 14, 3, '#cbc3bc'); box(x, 360, 214 + i * 46, 110, 14, 3, '#cbc3bc') } arrow(x, 550, 320, 640, 320, K.volt, 11); box(x, 670, 140, 230, 200, 24, K.silk, K.ink, 6); T(x, 'AI', 785, 270, 90, K.ink, 'center', 'b', 700); fade(x, s.on(7, 2.2), () => { T(x, '3.6 伏', 1080, 262, 60, K.volt, 'center', 'b', 700); x.beginPath(); x.moveTo(1080, 300); x.quadraticCurveTo(1060, 540, 560, 470); x.strokeStyle = K.green; x.lineWidth = 9; x.setLineDash([4, 18]); x.stroke(); x.setLineDash([]); path(x, [586, 446, 556, 470, 590, 490], K.green, 9); T(x, '回原文核对', 800, 560, 44, K.green, 'center', 'd') }); return }
    page(x, 190, 80, 900, 490, '典型电路'); path(x, [330, 250, 520, 250], K.ink, 7); path(x, [330, 330, 520, 330], K.ink, 7); path(x, [330, 410, 520, 410], K.ink, 7); path(x, [330, 490, 520, 490], K.ink, 7);['3.3V', 'SCL', 'SDA', 'GND'].forEach((n, k) => T(x, n, 316, 262 + k * 80, 32, K.ink, 'right', 'c')); box(x, 520, 210, 210, 320, 10, K.ink); face(x, 625, 360, 'on', 1.1); path(x, [440, 250, 440, 292], K.ink, 6); path(x, [412, 292, 468, 292], K.ink, 9); path(x, [412, 308, 468, 308], K.ink, 9); const q = ease((s.t - 3.4) / 2.6); if (q > 0) { x.save(); x.beginPath(); x.rect(760, 170, 330 * q, 400); x.clip(); box(x, 800, 220, 250, 290, 10, K.volt); for (let k = 0; k < 4; k++) path(x, [820, 262 + k * 68, 940, 262 + k * 68], K.ink, 7); box(x, 940, 240, 84, 250, 8, K.ink); x.restore() } T(x, '照着抄', 925, 200, 44, RED, 'center', 'd')
  },
}

/* ————— 锂电池，别乱来 ————— */
/** 软包锂电池。u 电压 3–4.3，puff 鼓包 */
const lipoCell = (x: X, X0: number, Y: number, k: number, u: number, puff = 0) => at(x, X0, Y, k, () => { x.beginPath(); x.moveTo(-110, -70); x.quadraticCurveTo(0, -70 - puff * 90, 110, -70); x.lineTo(110, 70); x.quadraticCurveTo(0, 70 + puff * 90, -110, 70); x.closePath(); x.fillStyle = '#c9cede'; x.fill(); x.strokeStyle = K.ink; x.lineWidth = 6; x.stroke(); const q = cl((u - 3) / 1.2, 0.04, 1); box(x, -92, -44, 184, 88, 8, K.ink); box(x, -86, -38, 172 * q, 76, 6, u > 4.21 ? K.red : u < 3.1 ? K.red : K.green); path(x, [-60, -72 - puff * 26, -60, -120], K.red, 11); path(x, [60, -72 - puff * 26, 60, -120], K.ink, 11) })
export const lipo: Film = {
  id: 'lipo', bg: '#6a2a12', v: { b: 0, u: 3.2, h: 0, p1: 0, p2: 0 }, solved: { b: 0, u: 4.16, h: 2, p1: 1, p2: 1 }, poster: { i: 1, t: 5 },
  beats: [
    { say: '想让作品离开电脑，就要用电池。锂电池最轻，最有劲，脾气也最大。' },
    { say: '它有两条线，不能越过。充到四点二伏，必须停。放到三伏，也必须停。' },
    { say: '你来给它充电。充到该停的地方，就松手。', stop: { kind: 'hold', key: 'b', label: '按住充电', hint: '到 4.2 伏之前松手，千万别过线', until: v => v.u >= 4.08 && v.u <= 4.21 } },
    { say: '人手没有这么准，所以要交给充电模块。最常见的叫 TP4056，充满了，它会自己停。' },
    { say: '要买带保护的那种，背面多出两个焊点，写着 OUT。你的板子，要从 OUT 取电。' },
    { say: '这三张图，有两张藏着危险。把它们点出来。', stop: { kind: 'tap', until: v => v.h >= 2, need: 2, own: ['p1', 'p2'], hint: '哪两张会出事？', no: '这一张没问题，它有充电模块看着。', targets: [{ x: 230, y: 330, r: 120, name: '和钥匙放在一起', ok: () => true, set: v => { if (!v.p1) { v.p1 = 1; v.h++ } } }, { x: 640, y: 330, r: 120, name: '接充电模块', ok: () => false }, { x: 1050, y: 330, r: 120, name: '直接接 5 伏', ok: () => true, set: v => { if (!v.p2) { v.p2 = 1; v.h++ } } }] } },
    { say: '钥匙会让它短路。直接接五伏，会把它充爆。裸着的电池，要一直放在盒子里。' },
    { say: '鼓起来的电池，还能用吗？', stop: { kind: 'choice', o: ['扎个小洞，放放气', '还有电，接着用', '停用，送到电池回收点'], a: 2, no: '里面的气体会着火，千万别试。' } },
    { say: '电池的电压，会从四点二一路往下掉。ESP32 要稳稳的三点三，所以中间，还要一颗低压差的稳压芯片。' },
    { say: '嫌麻烦，就先用充电宝，它把这些事都做好了。只是电流太小的时候，它会自己关机。' },
  ],
  draw(x, s) {
    const v = s.v
    if (s.i === 0) { const f = Math.sin(s.T * 1.8) * 14; at(x, 640, 300 + f, 1.2, () => { lipoCell(x, 0, 0, 1, 4.0); face(x, 0, 0, 'on', 0.9); for (const e of [-1, 1]) { x.beginPath(); x.moveTo(e * 112, -20); x.quadraticCurveTo(e * 240, -120 + f * 2, e * 220, 10); x.quadraticCurveTo(e * 170, 20, e * 112, 30); x.closePath(); x.fillStyle = K.silk; x.fill() } }); path(x, [150, 540, 420, 540], K.ink, 16); laptop(x, 210, 470, 0.4, () => {}); return }
    if (s.i === 1 || s.i === 2) {
      if (s.i === 2) { if (v.b) v.u = Math.min(4.5, v.u + s.dt * 0.34); else if (v.u > 4.21 || v.u < 4.08) v.u = Math.max(3.2, v.u - s.dt * 0.5) } const u = s.i === 1 ? 3.6 + 0.62 * Math.sin(s.T * 0.9) : v.u, over = u > 4.21, puff = cl((u - 4.21) * 3.4), Y = (q: number) => 530 - ((q - 2.7) / 1.8) * 430
      box(x, 190, 90, 120, 450, 16, K.ink); box(x, 206, Y(u), 88, 532 - Y(u), 8, over || u < 3.02 ? K.red : K.green); for (const [q, t] of [[4.2, '4.2 V  必须停'], [3, '3.0 V  必须停']] as const) { path(x, [160, Y(q), 520, Y(q)], K.volt, 8); T(x, t, 540, Y(q) + 14, 44, K.volt, 'left', 'b', 700) } T(x, u.toFixed(2) + ' V', 250, 74, 44, over ? '#ff9a8c' : K.silk, 'center', 'b', 700); if (over) glow(x, 980, 330, 330, '#ff3d22', 0.4 + puff * 0.6); lipoCell(x, 980, 350, 1.35, u, puff); face(x, 980, 350, over ? 'dizzy' : 'on', 0.95); if (s.i === 2) T(x, over ? '过头了！松手，重来' : u >= 4.08 ? '就是现在，松手！' : v.b ? '充电中' : '', 700, 575, 48, over ? '#ff9a8c' : K.volt, 'center', 'd'); return
    }
    if (s.i === 3 || s.i === 4) {
      const m4 = s.i === 4; at(x, m4 ? 560 : 640, 310, m4 ? 1.25 : 1.35, () => { box(x, -190, -120, 380, 240, 14, '#1c4f9c', K.ink, 7); box(x, -214, -40, 60, 80, 8, K.grey, K.ink, 5); chip(x, 10, 0, 130, 74, 'TP4056', 4); if (m4) { box(x, -44, 66, 46, 28, 4, K.ink); box(x, 20, 66, 46, 28, 4, K.ink) } disc(x, -110, -84, 12, m4 || s.t > s.d * 0.7 ? '#2f3f6a' : K.red); disc(x, -80, -84, 12, s.t > s.d * 0.7 || m4 ? K.blue : '#2f3f6a'); const o = m4 ? pop(s.on(4, 1.6)) : 0; for (const [y, n, c, q] of [[-84, 'OUT+', K.red, o], [-30, 'B+', K.red, 1], [30, 'B−', K.grey, 1], [84, 'OUT−', K.grey, o]] as const) at(x, 164, y, q, () => { if (n[0] === 'O') glow(x, 0, 0, 56, K.volt, 0.8); disc(x, 0, 0, 14, c, K.ink, 4); T(x, n, -24, 9, 25, n[0] === 'O' ? K.volt : K.silk, 'right', 'b', 700) }) })
      if (!m4) { path(x, [150, 310, 352, 310], K.ink, 24); T(x, 'USB', 190, 280, 44); lipoCell(x, 1090, 330, 0.95, lerp(3.4, 4.2, cl(s.t / (s.d * 0.7)))); T(x, s.t > s.d * 0.7 ? '充满，自己停' : '正在充', 640, 560, 50, K.volt, 'center', 'd') } else { const w = s.on(4, 5); if (w > 0) fade(x, w, () => { wire(x, [786, 205, 985, 205], s.T * 90, K.ink, 15); wire(x, [985, 415, 786, 415], s.T * 90, K.ink, 15) }); board(x, 1080, 310, 1.05, w > 0.5 ? 'on' : 'off') } return
    }
    if (s.i === 5 || s.i === 6) {
      const see = s.i === 6; const card = (X0: number, bad: number) => { if (bad) glow(x, X0, 330, 240, '#ff3d22', 0.55 + 0.25 * Math.sin(s.T * 9)); box(x, X0 - 175, 150, 350, 360, 18, K.silk, bad ? K.red : K.ink, bad ? 12 : 6) }
      card(230, see || v.p1 ? 1 : 0); card(640, 0); card(1050, see || v.p2 ? 1 : 0); lipoCell(x, 230, 350, 0.95, 4); x.beginPath(); x.arc(150, 214, 32, 0, 7); x.strokeStyle = K.copper; x.lineWidth = 13; x.stroke(); path(x, [182, 214, 320, 214, 320, 236], K.copper, 13); path(x, [286, 214, 286, 234], K.copper, 11); T(x, '和钥匙放一起', 230, 480, 38, K.ink, 'center', 'd')
      lipoCell(x, 720, 340, 0.62, 4); box(x, 482, 270, 130, 110, 10, '#1c4f9c', K.ink, 5); T(x, 'TP4056', 547, 334, 26, K.silk, 'center', 'b', 700); path(x, [612, 300, 636, 300, 636, 240, 683, 240, 683, 266], K.red, 8); path(x, [612, 350, 640, 350], K.ink, 8); T(x, '接充电模块', 640, 480, 38, K.ink, 'center', 'd'); lipoCell(x, 1050, 345, 0.85, 4.2, see || v.p2 ? 0.45 : 0); T(x, '5V', 993, 226, 46, RED, 'center', 'b', 700); T(x, 'GND', 1107, 226, 34, K.ink, 'center', 'b', 700); T(x, '直接接 5 伏', 1050, 480, 38, K.ink, 'center', 'd'); if (see) { T(x, '短路', 230, 118, 54, K.volt, 'center', 'd'); T(x, '充爆', 1050, 118, 54, K.volt, 'center', 'd') } return
    }
    if (s.i === 7) { lipoCell(x, 640, 330, 1.9, 3.6, 0.55 + 0.12 * Math.sin(s.T * 2)); face(x, 640, 330, 'dizzy', 1.2); T(x, '？', 1060, 390, 170, K.volt, 'center', 'd'); return }
    if (s.i === 8) { const p = cl(s.t / (s.d - 1)), a: number[] = []; box(x, 90, 110, 640, 420, 12, K.ink); for (let k = 0; k <= 100 * p; k++) { const u = k / 100; a.push(4.2 - 0.45 * u - 0.75 * u ** 8 - 0.12 * (1 - Math.exp(-u * 14))) } const Y = (q: number) => 500 - ((q - 2.8) / 1.6) * 360; x.beginPath(); a.forEach((q, k) => x.lineTo(120 + k * 5.8, Y(q))); x.strokeStyle = K.volt; x.lineWidth = 9; x.stroke(); path(x, [120, Y(3.3), 700, Y(3.3)], K.green, 8); T(x, '电池', 610, Y(3.72) - 30, 38, K.volt, 'center', 'b', 600); T(x, 'ESP32 要的 3.3 V', 140, Y(3.3) + 46, 36, K.green, 'left', 'b', 600); chip(x, 880, 320, 170, 120, '稳压', 3); path(x, [740, 320, 792, 320], K.volt, 14); path(x, [968, 320, 1020, 320], K.green, 14); board(x, 1120, 320, 0.9); T(x, '低压差', 880, 456, 44, K.volt, 'center', 'd'); return }
    const off = s.t > s.d * 0.72; at(x, 440, 330, 1.2, () => { box(x, -120, -190, 240, 380, 30, K.silk, K.ink, 8); for (let k = 0; k < 4; k++) disc(x, -54 + k * 36, -130, 11, off ? '#c8c1ba' : K.blue); box(x, -92, -62, 184, 140, 18, K.ink); face(x, 0, -4, off ? 'off' : 'on', 1); T(x, '充电宝', 0, 130, 50, K.ink, 'center', 'd') }); wire(x, [590, 330, 850, 330], s.T * 90, K.ink, 20, off ? 0 : 1); board(x, 960, 330, 1.15, off ? 'off' : 'on'); if (off) for (let k = 0; k < 3; k++) T(x, 'z', 560 + k * 26, 150 - k * 30 + Math.sin(s.T * 2 + k) * 5, 44 + k * 10, K.silk, 'center', 'd')
  },
}

/* ————— 让小芯片，推动大家伙 ————— */
const HB: [number, number][] = [[470, 190], [810, 190], [470, 470], [810, 470]]
export const relay: Film = {
  id: 'relay', bg: '#3b2a6e', v: { b: 0, p: 0, d: 0, h: 0, f: 0, r: 0 }, solved: { b: 0, p: 1, d: 1, h: 2, f: 1, r: 1 }, poster: { i: 3, t: 9 },
  beats: [
    { say: '芯片的一只脚，只拿得出二十毫安。一台小电机，一开口就要好几百。' },
    { say: '直接接上去，会怎样？按住，试试看。', stop: { kind: 'hold', key: 'b', label: '按住通电', hint: '反正是动画，烧了不花钱', until: v => v.p >= 1 } },
    { say: '所以芯片只管发号施令。力气活，要交给中间的帮手。' },
    { say: '帮手有三种。MOS 管，能开关，能调速。H 桥，还能让电机倒着转。继电器，咔嗒一声，把两边彻底隔开。' },
    { say: '做一辆小车，要能往前，也要能后退。该请谁？', stop: { kind: 'choice', o: ['一个 MOS 管', 'H 桥驱动板', '一个继电器'], a: 1, no: '它只管得了开和关，换不了方向。' } },
    { say: 'H 桥有四个开关。打开一条斜线，电机往前转。打开另一条，就倒着转。两边都点一下。', stop: { kind: 'tap', until: v => v.h >= 2, need: 2, own: ['d', 'f', 'r'], hint: '点左上角，再点右上角', targets: [{ x: 470, y: 190, r: 58, name: '左上到右下', set: v => { v.d = 1; if (!v.f) { v.f = 1; v.h++ } } }, { x: 810, y: 190, r: 58, name: '右上到左下', set: v => { v.d = -1; if (!v.r) { v.r = 1; v.h++ } } }] } },
    { say: '千万别把同一边的两个，一起打开。那是一条直通的路，电源会当场短路。' },
    { say: '电机停下的那一刻，会反过来踢出一股高压。并一只二极管，给它一条回家的路。' },
    { say: '那插座里的二百二十伏呢？别碰。买现成的智能插座，让 ESP32 隔着 WiFi 指挥它。' },
    { say: '芯片出主意，帮手出力气。去带动一台风扇吧。' },
  ],
  draw(x, s) {
    const v = s.v, m = s.m
    if (s.i <= 1) {
      if (s.i === 1) v.p = v.b ? cl(v.p + s.dt / 1.6) : v.p >= 1 ? 1 : 0; const p = s.i ? v.p : 0; if (p > 0) glow(x, 340, 320, 300, '#ff3d22', p); chip(x, 340, 320, 300, 210, '', 7); face(x, 340, 306, p >= 1 ? 'dizzy' : p > 0.2 ? 'wow' : 'on', 1.2); path(x, [494, 320, 800, 320], p > 0 ? `rgb(255,${Math.round(210 - 150 * p)},${Math.round(46)})` : K.grey, 14); m.a = (m.a ?? 0) + s.dt * (p > 0 && p < 1 ? 1.4 * Math.sin(s.T * 20) : 0); fan(x, 940, 320, m.a, 1.25); if (p > 0.4) for (let k = 0; k < 6; k++) { const u = (s.T * 0.7 + k / 6) % 1; fade(x, 1 - u, () => disc(x, 460 + Math.sin(k * 5 + u * 4) * 34, 260 - u * 190, 14 + u * 28, '#241a44')) }
      T(x, '20 mA', 340, 510, 58, K.volt, 'center', 'b', 700); T(x, '300 mA', 940, 530, 58, '#ff9a8c', 'center', 'b', 700); T(x, '芯片拿得出', 340, 564, 36); T(x, '电机要', 940, 580, 36); return
    }
    if (s.i === 2) { m.a = (m.a ?? 0) + s.dt * 9; chip(x, 230, 310, 230, 170, '', 6); face(x, 230, 298, 'on', 0.95, 9); arrow(x, 370, 310, 480, 310, K.volt, 8); T(x, '开！', 425, 280, 44, K.volt, 'center', 'd'); at(x, 640, 330, 1.2, () => { disc(x, 0, -60, 46, '#f3c7a5'); box(x, -56, -14, 112, 110, 26, K.orange); path(x, [-52, 10, -112, -50], '#f3c7a5', 26); path(x, [52, 10, 112, -50], '#f3c7a5', 26); disc(x, -116, -58, 28, '#f3c7a5'); disc(x, 116, -58, 28, '#f3c7a5'); disc(x, -16, -62, 6, K.ink); disc(x, 16, -62, 6, K.ink); path(x, [-14, -40, 0, -34, 14, -40], K.ink, 5) }); T(x, '帮手', 640, 530, 50, K.volt, 'center', 'd'); wire(x, [810, 330, 910, 330], s.T * 220, K.ink, 26, 1, 34); fan(x, 1050, 320, m.a, 1.2); return }
    if (s.i === 3 || s.i === 4) {
      const C: [string, string, string][] = [['MOS 管', '开关、调速', K.teal], ['H 桥', '还能倒着转', K.volt], ['继电器', '彻底隔开', K.orange]], tm = [1.5, 4.2, 7]; m.a = (m.a ?? 0) + s.dt * 5; C.forEach(([n, d, c], k) => at(x, 230 + k * 410, 300, s.i === 4 ? 1 : pop(s.on(3, tm[k])), () => { box(x, -180, -170, 360, 390, 18, K.ink); box(x, -180, -170, 360, 26, 12, c); if (k === 0) { box(x, -44, -100, 88, 76, 8, K.grey); box(x, -44, -120, 88, 30, 6, '#8d91a0'); for (const e of [-26, 0, 26]) path(x, [e, -26, e, 26], K.grey, 10); const w = 0.5 + 0.5 * Math.sin(s.T * 2); for (let i = 0; i < 6; i++) box(x, -120 + i * 42, 44, 32 * w, 26, 3, c) } if (k === 1) { const dir = Math.sin(s.T * 1.6) > 0 ? 1 : -1; m.b = (m.b ?? 0) + s.dt * 7 * dir; fan(x, 0, -44, m.b, 0.68, K.volt); arrow(x, -dir * 60, 60, dir * 60, 60, K.silk, 8) } if (k === 2) { const on = Math.sin(s.T * 3) > 0; box(x, -90, -96, 180, 130, 10, '#2e6fb5', K.silk, 5); path(x, [-60, 6, on ? 40 : 30, on ? 0 : -44], K.volt, 11); disc(x, -60, 6, 10, K.silk); disc(x, 52, 4, 10, K.silk); if (on) T(x, '咔嗒', 0, 76, 36, K.volt, 'center', 'd') } T(x, n, 0, 130, 52, c, 'center', 'b', 700); T(x, d, 0, 184, 36) })); if (s.i === 4) T(x, '前进，也要后退', 640, 572, 46, K.volt, 'center', 'd'); return
    }
    if (s.i === 5 || s.i === 6) {
      const boom = s.i === 6, d = boom ? 0 : v.d, on = boom ? [1, 0, 1, 0] : d > 0 ? [1, 0, 0, 1] : d < 0 ? [0, 1, 1, 0] : [0, 0, 0, 0]; m.a = (m.a ?? 0) + s.dt * 8 * d; if (boom) glow(x, 470, 330, 330, '#ff3d22', 0.6 + 0.3 * Math.sin(s.T * 16)); path(x, [360, 96, 920, 96], K.red, 14); path(x, [360, 562, 920, 562], K.grey, 14); T(x, '电源 ＋', 330, 110, 36, '#ff9a8c', 'right', 'b', 600); T(x, '地', 330, 576, 36, K.silk, 'right', 'b', 600); for (const X0 of [470, 810]) path(x, [X0, 96, X0, 562], K.ink, 12); path(x, [470, 330, 810, 330], K.ink, 12)
      const P = d > 0 ? [470, 96, 470, 330, 810, 330, 810, 562] : [810, 96, 810, 330, 470, 330, 470, 562]; if (d) wire(x, P, s.T * 190, K.ink, 22, 1, 34); if (boom) wire(x, [470, 96, 470, 562], s.T * 700, K.red, 28, 1, 30); HB.forEach(([a, b], k) => { disc(x, a, b, 50, on[k] ? (boom ? K.red : K.volt) : K.silk, K.ink, 6); path(x, on[k] ? [a, b - 28, a, b + 28] : [a - 20, b - 24, a, b + 28], K.ink, 10) }); fan(x, 640, 330, m.a, 0.72); if (boom) { T(x, '直通', 230, 340, 64, '#ff9a8c', 'center', 'd'); mark(x, 1040, 330, false, 1.6) } else if (d) { T(x, d > 0 ? '往前' : '后退', 1050, 350, 72, K.volt, 'center', 'd') } return
    }
    if (s.i === 7) { const ph = s.t % 4.4, kick = ph > 0.9 && ph < 1.7 ? 1 - (ph - 0.9) / 0.8 : 0, safe = s.t > s.d * 0.5; m.a = (m.a ?? 0) + s.dt * (ph < 0.9 ? 12 : 5 * Math.max(0, 2 - ph)); fan(x, 360, 310, m.a, 1.3); path(x, [360, 160, 360, 110, 700, 110, 700, 220], K.ink, 14); path(x, [360, 460, 360, 520, 700, 520, 700, 410], K.ink, 14); if (safe) { at(x, 700, 315, 1, () => { path(x, [0, -95, 0, 95], K.ink, 14); box(x, -34, -56, 68, 112, 8, '#4a4c62', K.silk, 4); box(x, -34, -44, 68, 20, 0, K.silk) }); if (kick) wire(x, [360, 520, 700, 520, 700, 110, 360, 110], s.T * 400, K.ink, 20, 1, 34); T(x, '绕回来，慢慢消掉', 960, 330, 44, K.green, 'center', 'd'); T(x, '银环朝正极', 960, 400, 36) } else { chip(x, 960, 315, 210, 150, '', 5); face(x, 960, 306, kick > 0.2 ? 'dizzy' : 'on', 0.9); path(x, [700, 220, 850, 260], K.ink, 12); path(x, [700, 410, 850, 370], K.ink, 12); if (kick) { glow(x, 960, 315, 260, '#ff3d22', kick); path(x, [560, 60, 620, 130, 590, 140, 690, 230], K.volt, 13) } if (kick) T(x, '啪！', 700, 80, 70, K.volt, 'center', 'd') } return }
    if (s.i === 8) { house(x, 330, 320, 1.3); at(x, 330, 360, 1, () => { box(x, -80, -80, 160, 160, 20, K.silk, K.ink, 6); path(x, [-28, -26, -28, 12], K.ink, 14); path(x, [28, -26, 28, 12], K.ink, 14); disc(x, 0, 44, 10, Math.sin(s.T * 3) > 0 ? K.green : K.grey) }); waves(x, 830, 320, s.T * 0.6, 330, Math.PI - 0.5, Math.PI + 0.5, K.volt, 4, 9); board(x, 980, 330, 1.2); fade(x, s.on(8, 1.8), () => { at(x, 640, 150, 1.1, () => { x.beginPath(); x.moveTo(0, -66); x.lineTo(76, 60); x.lineTo(-76, 60); x.closePath(); x.fillStyle = K.volt; x.fill(); x.strokeStyle = K.ink; x.lineWidth = 7; x.stroke(); path(x, [8, -34, -14, 10, 14, 10, -8, 48], K.ink, 9) }) }); T(x, '220 V，只买现成的', 640, 572, 46, K.volt, 'center', 'd'); return }
    m.a = (m.a ?? 0) + s.dt * 8; chip(x, 240, 320, 240, 180, '', 6); face(x, 240, 308, 'on', 1); arrow(x, 390, 320, 520, 320, K.volt, 10); box(x, 550, 230, 180, 180, 20, K.orange, K.ink, 7); T(x, '帮手', 640, 338, 56, K.ink, 'center', 'd'); wire(x, [740, 320, 870, 320], s.T * 220, K.ink, 28, 1, 34); fan(x, 1020, 320, m.a, 1.35); code(x, 'digitalWrite(9, HIGH)', 260, 510, 30)
  },
}
