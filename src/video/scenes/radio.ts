import { arrow, at, box, bubble, cell, chip, cl, disc, ease, face, fade, glow, house, K, lamp, lerp, mark, path, pop, resistor, rnd, T, waves } from '../draw'
import type { Film } from '../types'

type X = CanvasRenderingContext2D
export const board = (x: X, X0: number, Y: number, k: number, mood: 'on' | 'off' | 'dizzy' | 'wow' = 'on', c = '#14152e') => at(x, X0, Y, k, () => { box(x, -100, -160, 200, 320, 16, c, K.silk, 5); box(x, -64, -140, 128, 24, 4, K.volt); path(x, [-52, -128, -52, -134, -30, -134, -30, -124, -8, -124, -8, -134, 14, -134, 14, -124, 36, -124, 36, -134, 52, -134], K.ink, 4); box(x, -70, -108, 140, 150, 8, '#c5c9d6'); face(x, 0, -44, mood, 0.72); box(x, -26, 124, 52, 40, 6, K.grey); for (const e of [-1, 1]) for (let i = 0; i < 8; i++) disc(x, e * 86, -100 + i * 30, 6, K.volt) })
const router = (x: X, X0: number, Y: number, k: number, T0: number) => at(x, X0, Y, k, () => { path(x, [-60, -30, -84, -130], K.silk, 10); path(x, [60, -30, 84, -130], K.silk, 10); box(x, -110, -34, 220, 76, 18, K.silk); for (let i = 0; i < 4; i++) disc(x, -62 + i * 40, 6, 8, Math.sin(T0 * 6 + i * 2) > 0 ? K.green : K.ink); waves(x, 0, -100, T0 * 0.6, 90, -Math.PI * 0.8, -Math.PI * 0.2, K.volt, 3, 7) })

const PIN: [string, number, string][] = [['27', 1, ''], ['34', 0, '只能输入'], ['12', 0, '影响启动'], ['33', 1, ''], ['6', 0, '连着闪存'], ['25', 1, '']]
const PINX = (k: number) => 265 + k * 150
export const esp32: Film = {
  id: 'esp32', bg: '#a3271f', v: { a: 0, b: 0, c: 0 }, solved: { a: 1, b: 1, c: 1 }, poster: { i: 0, t: 4 },
  beats: [
    { say: '这块银色的小铁盒，只要十几块钱。里面，却是一台会上网的小电脑。' },
    { say: '和 UNO 比一比。它跑得快十五倍，内存大两百多倍，还自带 WiFi 和蓝牙。' },
    { say: '别怕，写法跟 Arduino 一样。你会的那几句，在这里照样能用。' },
    { say: '不过，它的引脚不是个个平等。有的只能听，有的管着启动，有的连着闪存。' },
    { say: '你要接一盏灯。点出三个可以放心用的引脚。', stop: { kind: 'tap', until: v => v.a + v.b + v.c >= 3, hint: '记住 25、26、27、32、33', no: '这个有别的差事，换一个。', targets: PIN.map(([n, ok], k) => ({ x: PINX(k), y: 330, r: 56, name: 'GPIO ' + n, ok: () => ok === 1, set: v => { v[k === 0 ? 'a' : k === 3 ? 'b' : 'c'] = 1 } })) } },
    { say: '还有一个坑。一连上 WiFi，有几个引脚的模拟读数就失灵了。该怎么办？', stop: { kind: 'choice', o: ['关掉 WiFi', '把传感器换到 32–39 号引脚', '换一块新板子'], a: 1, no: 'WiFi 占用了第二组模数转换器，第一组还空着。' } },
    { say: '模拟信号，一律接三十二到三十九号。这一条，能省下你一个晚上。' },
    { say: '它还有一大家子。S3 会听会看，C3 小巧便宜，C6 能进智能家居。新手，从最经典的那块开始。' },
    { say: '先放心用这五个，二十五，二十六，二十七，三十二，三十三。去点亮它的第一盏灯吧。' },
  ],
  draw(x, s) {
    if (s.i === 0) { const k = pop(s.on(0, 0.1, 0.6)); glow(x, 640, 320, 420, K.volt, 0.25 * k); board(x, 640, 318, 1.36 * k, s.t > 3.2 ? 'wow' : 'on', '#14152e'); if (s.t > 3) waves(x, 640, 120, s.T * 0.6, 420, -Math.PI, 0, K.volt, 4, 8); return }
    if (s.i === 1) { (['速度', '内存', '上网'] as const).forEach((n, k) => { const Y = 180 + k * 140, q = ease(s.on(1, 1 + k * 1.5, 1)); T(x, n, 240, Y + 16, 46, K.silk, 'right', 'd'); if (k < 2) { box(x, 290, Y - 40, k ? 6 : 52, 32, 6, K.teal); box(x, 290, Y + 4, 720 * q, 44, 8, K.volt); T(x, k ? '2 KB' : '16 MHz', k ? 312 : 358, Y - 14, 28, K.silk, 'left'); if (q > 0.9) T(x, k ? '520 KB' : '240 MHz', 1030, Y + 40, 40, K.volt, 'left', 'b', 700) } else fade(x, q, () => { box(x, 290, Y - 34, 260, 80, 12, K.volt); T(x, 'WiFi', 420, Y + 21, 46, K.ink, 'center', 'b', 700); box(x, 580, Y - 34, 260, 80, 12, K.volt); T(x, '蓝牙', 710, Y + 21, 46, K.ink, 'center', 'b', 700) }) }); disc(x, 320, 566, 12, K.teal); T(x, 'UNO', 344, 577, 30, K.silk, 'left'); disc(x, 460, 566, 12, K.volt); T(x, 'ESP32', 484, 577, 30, K.silk, 'left'); return }
    if (s.i === 2) { box(x, 120, 130, 640, 400, 14, K.ink);['pinMode(25, OUTPUT);', 'digitalWrite(25, HIGH);', 'delay(500);', 'digitalWrite(25, LOW);'].forEach((q, k) => { const on = Math.floor(s.T * 1.2) % 4 === k; if (on) box(x, 138, 164 + k * 86, 604, 66, 6, K.volt); T(x, q, 164, 210 + k * 86, 40, on ? K.ink : K.silk, 'left', 'c') }); board(x, 990, 330, 1.25); return }
    if (s.i === 3 || s.i === 4) {
      const v = s.v, got = [v.a, 0, 0, v.b, 0, v.c]; box(x, 170, 120, 940, 96, 14, '#14152e', K.silk, 5); T(x, 'ESP32', 640, 184, 48, K.silk, 'center', 'b', 700)
      PIN.forEach(([n, ok, why], k) => { const X0 = PINX(k), a = s.i === 3 ? s.on(3, 0.8 + k * 0.5) : 1, on = s.i === 4 && got[k], bad = s.i === 3 && !ok && s.t > 2.4; path(x, [X0, 218, X0, 274], K.grey, 12); fade(x, a, () => { if (on) glow(x, X0, 330, 130, K.volt, 0.8); disc(x, X0, 330, 54, on ? K.volt : bad ? '#5a1512' : K.silk, K.ink, 6); T(x, n, X0, 347, 46, bad ? K.silk : K.ink, 'center', 'b', 700) }); if (bad) fade(x, s.on(3, 2.4 + k * 0.4), () => T(x, why, X0, 440, 32)); if (on) lamp(x, X0, 490, 1, K.volt, 0.55); if (s.i === 4 && on) path(x, [X0, 388, X0, 440], K.volt, 8) }); return
    }
    if (s.i === 5 || s.i === 6) {
      const fix = s.i === 6; ([['第一组', '32–39', true, 360], ['第二组', '0 2 4 12–15 25–27', false, 920]] as const).forEach(([n, p, ok, X0]) => { const dead = !ok; box(x, X0 - 230, 150, 460, 300, 16, K.ink); T(x, n, X0, 214, 44, K.silk, 'center', 'd'); T(x, p, X0, 420, 34, dead ? '#8f94d8' : K.volt, 'center', 'b', 600); x.beginPath(); for (let i = 0; i <= 80; i++) { const y = dead ? 310 + (rnd(i + Math.floor(s.T * 12) * 3) - 0.5) * 8 : 310 - 46 * Math.sin(i / 9 + s.T * 3); x.lineTo(X0 - 190 + i * 4.75, y) } x.strokeStyle = dead ? K.red : K.volt; x.lineWidth = 7; x.stroke(); if (fix) mark(x, X0 + 206, 160, ok, 0.9); if (dead) waves(x, X0, 150, s.T * 0.7, 70, -Math.PI * 0.8, -Math.PI * 0.2, K.silk, 3, 6) }); T(x, fix ? '模拟信号，接第一组' : 'WiFi 一开，第二组就被占用', 640, 540, 42, K.volt, 'center', 'b', 600); return
    }
    if (s.i === 7) { ([['ESP32', '最经典', '#14152e'], ['S3', '会听会看', '#3b2a80'], ['C3', '小巧便宜', '#0a6a70'], ['C6', '智能家居', '#1d6b3f']] as const).forEach(([n, d, c], k) => { const X0 = 205 + k * 290, q = pop(s.on(7, [0, 1.2, 2.8, 4.2][k])); at(x, X0, 290, q * (k === 0 && s.t > 6 ? 1.12 : 1), () => { board(x, 0, 0, 0.98, 'on', c) }); fade(x, q, () => { T(x, n, X0, 510, 46, K.volt, 'center', 'b', 700); T(x, d, X0, 558, 34) }) }); return }
    board(x, 300, 330, 1.35);['25', '26', '27', '32', '33'].forEach((n, k) => { const X0 = 580 + (k % 3) * 210 + (k > 2 ? 105 : 0), Y = 230 + Math.floor(k / 3) * 200, q = s.on(8, 2 + k * 0.7); disc(x, X0, Y, 80, q > 0.5 ? K.volt : '#c9473d'); if (q > 0.5) glow(x, X0, Y, 170, K.volt, 0.5); T(x, n, X0, Y + 24, 68, K.ink, 'center', 'b', 700) })
  },
}

export const level: Film = {
  id: 'level', bg: '#7a3b0c', v: { u: 3.3 }, solved: { u: 5 }, poster: { i: 0, t: 3 },
  beats: [
    { say: '一个说五伏，一个说三点三伏。两块板子见面，先看谁的嗓门大。' },
    { say: '慢慢加大送给 ESP32 的电压，看它什么时候喊疼。', stop: { kind: 'play', ctl: { key: 'u', label: '送进来的电压', min: 0, max: 5, step: 0.1, show: v => v.toFixed(1) + ' V' }, until: v => v.u >= 3.9, hint: '一直往上加，看它的表情' } },
    { say: '手册上写得很清楚，上限是三点六伏。有人直接接五伏也没坏，那只是运气好。' },
    { say: '办法很简单，让大嗓门小声一点。用两个电阻，分掉三分之一。' },
    { say: '那反过来，ESP32 的三点三伏，送给五伏的 UNO，行不行？', stop: { kind: 'choice', o: ['不行，也会烧坏', '多数可以，它听得懂', '必须先升到 5V'], a: 1, no: '小声说话，不会把人震伤。关键是对方能不能听清。' } },
    { say: 'UNO 听到三伏以上，就认作高。所以三点三伏，它听得懂。' },
    { say: 'I 方 C 的两头都要说话，看上拉接在哪里。接到三点三伏，两边就都安全。' },
    { say: '最省事的，是一开始就给传感器吃三点三伏。它吃几伏，一般就说几伏。' },
    { say: '接线之前，先问一句：你说的是几伏？这一句话，能救下很多块板子。' },
  ],
  draw(x, s) {
    const big = (X0: number, k = 1) => { chip(x, X0, 330, 270 * k, 190 * k, '', 6, '#0a7d85'); face(x, X0, 320, 'on', 1.1 * k, X0 < 640 ? 10 : -10); T(x, 'UNO', X0, 330 + 150 * k, 38, K.silk, 'center', 'b', 600) }, small = (X0: number, mood: 'on' | 'dizzy' | 'wow' = 'on') => { board(x, X0, 320, 1.05, mood); T(x, 'ESP32', X0, 530, 38, K.silk, 'center', 'b', 600) }
    if (s.i === 0) { big(250, 1.1); small(1040, s.t > 1.2 ? 'wow' : 'on'); bubble(x, 420, 150, '5V！', 0, 78, K.red, K.silk); fade(x, s.on(0, 1.2), () => bubble(x, 822, 190, '3.3V', 0, 46)); return }
    if (s.i === 1 || s.i === 2) {
      const u = s.i === 1 ? s.v.u : 5, hot = cl((u - 3.6) / 1.2), Y = (v: number) => 520 - v * 80; box(x, 260, 100, 130, 440, 16, K.ink); box(x, 276, Y(u), 98, 528 - Y(u), 8, hot > 0 ? K.red : K.volt); path(x, [240, Y(3.6), 640, Y(3.6)], K.silk, 6, [4, 14]); T(x, '上限 3.6V', 650, Y(3.6) + 13, 38, K.silk, 'left', 'b', 600); T(x, u.toFixed(1) + ' V', 230, Y(u) + 16, 56, hot > 0 ? K.red : K.volt, 'right', 'b', 700)
      if (hot > 0) glow(x, 1020, 320, 330, '#ff3d22', hot * 0.8); const sh = hot * 6 * Math.sin(s.T * 40); small(1020 + sh, hot > 0.25 ? 'dizzy' : hot > 0 ? 'wow' : 'on'); if (hot > 0.4) for (let k = 0; k < 4; k++) { const q = (s.T * 0.5 + k / 4) % 1; fade(x, (1 - q) * hot * 0.7, () => disc(x, 1020 + Math.sin(k * 9 + s.T) * 40, 190 - q * 120, 16 + q * 34, '#d9d4d0')) } return
    }
    if (s.i === 3) { big(200, 0.95); small(1090); path(x, [336, 330, 470, 330], K.red, 16); T(x, '5V', 400, 300, 46, K.red, 'center', 'b', 700); at(x, 590, 330, 0.9, () => resistor(x, 0, 0)); path(x, [706, 330, 980, 330], K.green, 16); T(x, '3.3V', 850, 300, 46, K.green, 'center', 'b', 700); path(x, [730, 330, 730, 370], K.ink, 12); at(x, 730, 450, 0.7, () => { x.rotate(Math.PI / 2); resistor(x, 0, 0) }); path(x, [690, 550, 770, 550], K.ink, 12); T(x, '1 kΩ', 590, 270, 36); T(x, '2 kΩ', 780, 462, 36, K.silk, 'left'); T(x, 'GND', 640, 562, 32); return }
    if (s.i === 4 || s.i === 5) { small(230); big(1040); arrow(x, 360, 330, 860, 330, K.volt, 14); T(x, '3.3V', 610, 300, 54, K.volt, 'center', 'b', 700); if (s.i === 4) T(x, '？', 610, 450, 100, K.volt, 'center', 'd'); else fade(x, s.on(5, 0.8), () => { box(x, 430, 390, 360, 140, 12, K.ink); T(x, '3V 以上 = 高', 610, 446, 42, K.silk, 'center', 'b', 600); T(x, '听得懂', 610, 502, 42, K.green, 'center', 'd'); mark(x, 1180, 200, true, 1.1) }); return }
    if (s.i === 6) { small(210); big(1070, 0.95); for (const [Y, n] of [[360, 'SDA'], [430, 'SCL']] as const) { path(x, [325, Y, 930, Y], K.volt, 11); T(x, n, 400, Y - 14, 28, K.silk) } for (const [X0, Y] of [[590, 360], [720, 430]]) { path(x, [X0, 150, X0, 180], K.green, 10); at(x, X0, 250, 0.52, () => { x.rotate(Math.PI / 2); resistor(x, 0, 0) }); path(x, [X0, 316, X0, Y], K.volt, 9); disc(x, X0, Y, 11, K.volt) } path(x, [500, 150, 810, 150], K.green, 14); T(x, '上拉到 3.3V', 655, 124, 44, K.green, 'center', 'b', 700); mark(x, 655, 530, true, 1.1); return }
    if (s.i === 7) { ([['吃 5V', '说 5V', K.red, 400, false], ['吃 3.3V', '说 3.3V', K.green, 880, true]] as const).forEach(([a, b, c, X0, ok], k) => fade(x, s.on(7, 0.4 + k * 1.2), () => { box(x, X0 - 110, 230, 220, 190, 16, '#2b6cb0', K.ink, 6); face(x, X0, 316, 'on', 0.9); T(x, '传感器', X0, 400, 30); arrow(x, X0, 130, X0, 214, c, 12); T(x, a, X0, 110, 46, c, 'center', 'b', 700); arrow(x, X0, 436, X0, 506, c, 12); T(x, b, X0, 562, 46, c, 'center', 'b', 700); mark(x, X0 + 160, 320, ok, 1.1) })); return }
    big(280); small(1000); const q = s.on(8, 0.8, 0.4); at(x, 640, 220, pop(q), () => bubble(x, 0, 0, '你说的是几伏？', -1, 50))
  },
}

const PLACE: [string, number][] = [['ESP32', 200], ['路由器', 640], ['互联网', 1080]]
export const cloud = (x: X, X0: number, Y: number, k: number) => at(x, X0, Y, k, () => { for (const [a, b, r] of [[-70, 20, 54], [-20, -24, 70], [54, -4, 60], [90, 30, 44]]) disc(x, a, b, r, K.silk); box(x, -120, 20, 250, 54, 27, K.silk); T(x, 'www', 0, 30, 50, K.ink, 'center', 'b', 700) })
export const wifi: Film = {
  id: 'wifi', bg: '#124f9c', v: { m: 5 }, solved: { m: 26 }, poster: { i: 2, t: 3 },
  beats: [
    { say: '一块十几块钱的板子，怎样走进互联网？一共只有三步。' },
    { say: '第一步，找到路由器，报上名字和密码。' },
    { say: '第二步，路由器发给它一个门牌号，这就是 IP 地址。' },
    { say: '第三步，数据从这个门牌出发，经过路由器，去往全世界。' },
    { say: '你家有两个网络，Home 和 Home-5G。手机都能连，ESP32 该连哪个？', stop: { kind: 'choice', o: ['Home', 'Home-5G', '哪个都行'], a: 0, no: '它的耳朵，听不见那么高的频率。' } },
    { say: '经典的 ESP32，只听得见二点四吉赫兹。连不上的时候，先查这个，再查密码。' },
    { say: '信号也会累。把板子往远处搬，搬到它掉线为止。', stop: { kind: 'play', ctl: { key: 'm', label: '离路由器', min: 1, max: 30, step: 1, show: v => v + ' 米' }, until: v => v.m >= 24, hint: '一直往右拖' } },
    { say: '低于负八十，就很勉强了。所以程序里要写一句：断了，就自己重新连。' },
    { say: '也别让灯因为断网就打不开。联网是锦上添花，本地能用，才是根本。' },
    { say: '有了门牌号，全世界都是它的朋友。去让它第一次上网吧。' },
  ],
  draw(x, s) {
    if (s.i <= 3 || s.i === 9) {
      const st = s.i === 9 ? 3 : s.i; board(x, 200, 310, 1.05); router(x, 640, 330, 1.1, s.T); cloud(x, 1080, 310, 1.05); PLACE.forEach(([n, X0]) => T(x, n, X0, 540, 38)); const p1 = [316, 310, 506, 310], p2 = [774, 310, 940, 310]
      path(x, p1, st >= 1 ? K.volt : '#3a74c4', 10, st >= 2 ? undefined : [4, 18]); path(x, p2, st >= 3 ? K.volt : '#3a74c4', 10, st >= 3 ? undefined : [4, 18])
      if (st === 0) (['1', '2', '3'] as const).forEach((n, k) => at(x, [410, 640, 860][k], 446, pop(s.on(0, 2.4 + k * 0.35)), () => { disc(x, 0, 0, 44, K.volt); T(x, n, 0, 20, 56, K.ink, 'center', 'b', 700) }))
      if (st === 1) { const q = ease((s.t % 2.6) / 1.6); at(x, lerp(300, 510, q), 220, 1, () => { box(x, -92, -44, 184, 88, 10, K.silk); T(x, 'Home', 0, -6, 32, K.ink, 'center', 'b', 600); T(x, '••••••••', 0, 30, 30, K.ink) }) }
      if (st === 2) { const q = ease(s.on(2, 1, 1.4)); at(x, lerp(520, 200, q), lerp(200, 116, q), 1, () => { box(x, -170, -38, 340, 76, 10, K.volt, K.ink, 5); T(x, '192.168.4.23', 0, 15, 44, K.ink, 'center', 'c') }) }
      if (st === 3) for (let k = 0; k < 3; k++) { const u = (s.T * 0.32 + k / 3) % 1, X0 = lerp(300, 960, u); if (X0 < 510 || X0 > 770) { box(x, X0 - 26, 290, 52, 40, 6, K.silk, K.ink, 4); path(x, [X0 - 24, 294, X0, 312, X0 + 24, 294], K.ink, 4) } } if (s.i === 9) glow(x, 1080, 310, 300, K.volt, 0.45); return
    }
    if (s.i === 4 || s.i === 5) {
      const wave = (Y: number, f: number, c: string, n: string, g: string) => { x.beginPath(); for (let i = 0; i <= 300; i++) x.lineTo(500 + i * 1.85, Y + 40 * Math.sin((i / 300) * f * 6.283 - s.T * 5)); x.strokeStyle = c; x.lineWidth = 8; x.stroke(); T(x, n, 1078, Y - 10, 40, K.silk, 'left', 'b', 700); T(x, g, 1078, Y + 32, 28, K.silk, 'left') }; board(x, 270, 320, 1.3, s.i === 5 ? 'on' : 'wow'); wave(220, 6, K.volt, 'Home', '2.4 GHz'); fade(x, s.i === 5 ? 0.35 : 1, () => wave(430, 14, K.pink, 'Home-5G', '5 GHz')); if (s.i === 5) { mark(x, 450, 220, true, 0.9); mark(x, 450, 430, false, 0.9) } return
    }
    if (s.i === 6 || s.i === 7) {
      const m = s.i === 6 ? s.v.m : 26 - 18 * ease(s.on(7, 4, 1.2)), rssi = Math.round(-38 - 30 * Math.log10(m) - m * 0.35), ok = cl((rssi + 90) / 45), X0 = 330 + m * 26; router(x, 170, 380, 1, s.T); for (let k = 0; k < 9; k++) { const r = 70 + k * 105 + ((s.T * 80) % 105); fade(x, cl(1 - r / 960) * 0.8, () => { x.beginPath(); x.arc(170, 290, r, -0.5, 0.62); x.strokeStyle = K.volt; x.lineWidth = 7; x.stroke() }) } board(x, X0, 350, 0.9, rssi < -80 ? 'dizzy' : 'on')
      for (let k = 0; k < 4; k++) box(x, 960 + k * 44, 170 - k * 24, 32, 30 + k * 24, 6, ok > k / 4 ? (rssi < -80 ? K.red : K.volt) : '#2c62ab'); T(x, rssi + ' dBm', 920, 190, 56, rssi < -80 ? K.red : K.silk, 'right', 'b', 700); path(x, [170, 566, X0, 566], K.silk, 5); T(x, Math.round(m) + ' 米', (170 + X0) / 2, 550, 34); if (s.i === 7) fade(x, s.on(7, 3), () => { box(x, 420, 80, 330, 62, 8, K.ink); T(x, 'WiFi.reconnect();', 585, 122, 30, K.volt, 'center', 'c') }); return
    }
    house(x, 640, 340, 1.75); lamp(x, 560, 420, s.T % 2.4 < 1.5 ? 1 : 0, K.volt, 1); at(x, 760, 450, 0.7, () => { box(x, -56, -70, 112, 140, 14, K.silk); box(x, -30, s.T % 2.4 < 1.5 ? -46 : 6, 60, 44, 8, K.ink) }); cloud(x, 1090, 190, 0.8); mark(x, 1090, 190, false, 1.6)
  },
}

export const ble: Film = {
  id: 'ble', bg: '#4b2a9a', v: { p: 0, n: 0 }, solved: { p: 0, n: 1 }, poster: { i: 3, t: 2.75 },
  beats: [
    { say: '院子里，没有路由器。两块板子，还能说上话吗？' },
    { say: '能，而且有两种办法。第一种是蓝牙，手机天生就会。' },
    { say: '它每隔一会儿，喊一声我在这里，喊完就歇着。省电，就省在这里。' },
    { say: '第二种叫 ESP-NOW。两块 ESP32 之间直接喊话，不用配对，也不用连网。' },
    { say: '只要知道对方的 MAC 地址就行。来，按住按钮，点亮远处的那盏灯。', stop: { kind: 'hold', key: 'p', label: '按住发送', hint: '按住，看消息飞过去，再松手', until: v => v.n === 1 } },
    { say: '从醒来到发完，只要几十毫秒，然后接着睡。空旷的地方，能传两百米。' },
    { say: '想用手机调节一盏台灯，该选哪一种？', stop: { kind: 'choice', o: ['蓝牙', 'ESP-NOW'], a: 0, no: '手机听不懂 ESP-NOW。' } },
    { say: '院子里有五个装电池的传感器，要向屋里的板子汇报呢？', stop: { kind: 'choice', o: ['蓝牙', 'ESP-NOW', '每个都连 WiFi'], a: 1, no: '想想谁最省电，又不需要手机。' } },
    { say: '连手机，用蓝牙。板子找板子，用 ESP-NOW。要去全世界，才用 WiFi。' },
  ],
  draw(x, s) {
    const v = s.v, m = s.m, tree = (X0: number, k: number) => at(x, X0, 520, k, () => { box(x, -12, -60, 24, 70, 4, '#2c1866'); disc(x, 0, -110, 62, '#2c1866'); disc(x, -40, -80, 40, '#2c1866'); disc(x, 40, -80, 40, '#2c1866') }), phone = (X0: number, k: number, on: number) => cell(x, X0, 320, k, () => { lamp(x, 0, -40, on, K.volt, 0.8); box(x, -54, 70, 108, 44, 22, on ? K.volt : K.grey); disc(x, on ? 32 : -32, 92, 17, K.ink) })
    if (s.i === 0) { tree(420, 1); tree(820, 1.3); tree(620, 0.8); path(x, [60, 526, 1220, 526], '#2c1866', 14); board(x, 200, 340, 0.95); board(x, 1080, 340, 0.95); T(x, '？', 640, 260, 130, K.volt, 'center', 'd'); return }
    if (s.i === 1 || s.i === 2 || s.i === 6) {
      const on = s.i === 6 ? 0.5 + 0.5 * Math.sin(s.T * 2) : 1, beat = s.T % 1.8; board(x, 330, 320, 1.25, s.i === 2 && beat > 0.7 ? 'off' : 'on'); phone(940, 1.15, on)
      if (s.i === 2) { if (beat < 0.7) { waves(x, 440, 300, beat / 0.7 - 0.3, 330, -0.6, 0.6, K.volt, 2, 10); bubble(x, 560, 130, '我在这里', -1, 42) } else T(x, 'Z z z', 560, 170, 54, '#b9a7ee', 'center', 'd') } else { waves(x, 440, 300, s.T * 0.6, 330, -0.5, 0.5, K.volt, 3, 9); if (s.i === 1) T(x, '10–30 米', 640, 520, 44, K.volt, 'center', 'b', 700); else { lamp(x, 640, 480, on, K.volt, 0.7) } } return
    }
    if (s.i === 3 || s.i === 4 || s.i === 5) {
      if (s.i === 4) { if (v.p) m.fly = (m.fly ?? 0) + s.dt * 1.7; else m.fly = 0; if (m.fly >= 1) v.n = 1 } else m.fly = (s.T * 0.7) % 1.4; const f = m.fly, on = s.i === 4 ? v.p && f >= 1 : f >= 1; board(x, 210, 320, 1.15, s.i === 5 && f > 1.05 ? 'off' : 'on'); board(x, 1070, 320, 1.15, on ? 'wow' : 'on'); if (on) glow(x, 1070, 120, 170, K.volt, 0.9); lamp(x, 1070, 104, on ? 1 : 0, K.volt, 0.62)
      if (f > 0 && f < 1) { const X0 = lerp(340, 940, ease(f)), Y = 320 - Math.sin(f * Math.PI) * 90; path(x, [X0 - 90, Y + 10, X0 - 44, Y + 4], K.volt, 8); path(x, [X0 - 76, Y - 18, X0 - 40, Y - 16], K.volt, 8); box(x, X0 - 34, Y - 26, 68, 52, 8, K.volt, K.ink, 4); path(x, [X0 - 30, Y - 20, X0, Y + 4, X0 + 30, Y - 20], K.ink, 5) }
      if (s.i === 4) { box(x, 880, 526, 380, 54, 8, K.ink); T(x, '24:6F:28:A1:B2:C3', 1070, 564, 32, K.volt, 'center', 'c') } if (s.i === 3) T(x, '不经过路由器', 640, 470, 44, K.volt, 'center', 'b', 600); if (s.i === 5) { path(x, [330, 520, 950, 520], K.silk, 6); path(x, [330, 502, 330, 538], K.silk, 6); path(x, [950, 502, 950, 538], K.silk, 6); T(x, '200 米', 640, 500, 52, K.volt, 'center', 'b', 700); T(x, '每包最多 250 字节', 640, 568, 34) } return
    }
    if (s.i === 7) { house(x, 1010, 340, 1.35); board(x, 1010, 390, 0.72, 'on'); path(x, [60, 526, 800, 526], '#2c1866', 12); for (let k = 0; k < 5; k++) { const X0 = 130 + k * 148, Y = 440 - (k % 2) * 40, u = (s.T * 0.6 + k * 0.2) % 1; path(x, [X0, Y, X0, 526], K.green, 9); box(x, X0 - 38, Y - 66, 76, 72, 12, K.silk, K.ink, 4); disc(x, X0, Y - 30, 14, u < 0.3 ? K.volt : K.grey); if (u < 0.8) { const q = u / 0.8; disc(x, lerp(X0, 960, q), lerp(Y - 60, 360, q) - Math.sin(q * Math.PI) * 130, 10, K.volt) } } return }
    ([['手机', '蓝牙'], ['板子', 'ESP-NOW'], ['全世界', 'WiFi']] as const).forEach(([a, b], k) => fade(x, s.on(8, [0, 1.6, 3.8][k]), () => { const Y = 190 + k * 145; T(x, a, 470, Y + 20, 60, K.silk, 'right', 'd'); arrow(x, 510, Y, 650, Y, K.silk, 9); T(x, b, 700, Y + 22, 66, K.volt, 'left', 'b', 700) }))
  },
}
