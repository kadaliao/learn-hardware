import { along, arrow, at, box, bubble, chip, cl, code, disc, ease, face, fade, glow, house, K, lamp, laptop, lerp, mark, path, plen, plot, pop, rec, rnd, T, waves } from '../draw'
import type { Film } from '../types'

type X = CanvasRenderingContext2D
const packet = (x: X, X0: number, Y: number, k = 1, c: string = K.volt) => at(x, X0, Y, k, () => { box(x, -30, -30, 60, 60, 10, c, K.ink, 5); T(x, '01', 0, 12, 32, K.ink, 'center', 'c') })
export const toolchain: Film = {
  id: 'toolchain', bg: '#1d6b3f', v: { c: 0, p: 0 }, solved: { c: 0, p: 1 }, poster: { i: 4, t: 3 },
  beats: [
    { say: '你写的是字，芯片只懂零和一。中间的这条路，就叫工具链。' },
    { say: '编译，是把字翻译成机器码。上传，是把它存进芯片里。' },
    { say: 'Arduino IDE 够你用很久。项目大了，再换 PlatformIO，它会替你记住每个库的版本。' },
    { say: '灯已经装到天花板上了，你想改一行代码。怎么办？', stop: { kind: 'choice', o: ['搬梯子，拆下来插线', '从 WiFi 传上去'], a: 1, no: '每次都爬上去，太累了。' } },
    { say: '这叫 OTA，隔空更新。按住按钮，把新程序送上去。', stop: { kind: 'hold', key: 'c', label: '按住上传', hint: '按到 100% 再松手', until: v => v.p >= 1 } },
    { say: '芯片里有两个房间。新程序先住进空的那间，检查没问题，才搬过去。传到一半断了，旧的还在。' },
    { say: '两件事别忘。第一次，还是得插线。还有，一定要设密码，不然邻居也能给你换程序。' },
    { say: '让 AI 帮你写代码也很好。但引脚号、库的版本和供电，要你自己盯住。' },
    { say: '能跑的版本，先用 git 存一份，再动手改。改坏了，随时退得回来。' },
  ],
  draw(x, s) {
    const v = s.v
    if (s.i <= 1) { laptop(x, 270, 310, 0.98, () => { ['void loop() {', '  led(ON);', '  delay(500);', '}'].forEach((q, k) => T(x, q, -172, -88 + k * 56, 36, K.ink, 'left', 'c')) }); chip(x, 1050, 310, 260, 190, '', 6); const q = s.on(1, 3.4); face(x, 1050, 300, s.i === 1 && q > 0.5 ? 'on' : 'off', 1.1); path(x, [510, 320, 910, 320], K.ink, 60); for (let k = 0; k < 6; k++) { const u = (s.T * 0.25 + k / 6) % 1, X0 = lerp(520, 900, u); T(x, u < 0.5 ? ['l', 'e', 'd', '(', ')', ';'][k] : String(k % 2), X0, 334, 42, u < 0.5 ? K.silk : K.volt, 'center', 'c') } at(x, 710, 320, 1, () => { box(x, -52, -74, 104, 148, 14, K.volt, K.ink, 6); T(x, '编译', 0, 14, 40, K.ink, 'center', 'd') }); if (s.i === 1) { T(x, '字', 590, 440, 40); T(x, '机器码', 840, 440, 40, K.volt) } return }
    if (s.i === 2) { ([['Arduino IDE', '装好就能用', K.teal], ['PlatformIO', '记住每个库的版本', K.orange]] as const).forEach(([n, d, c], k) => at(x, 360 + k * 560, 310, pop(s.on(2, k ? 2.6 : 0)), () => { box(x, -240, -170, 480, 330, 18, K.ink); box(x, -240, -170, 480, 56, 18, c); T(x, n, 0, -40, 58, K.silk, 'center', 'b', 700); T(x, d, 0, 30, 36, c); if (k) { T(x, 'lib_deps = DHT @ 1.4.6', 0, 104, 30, K.silk, 'center', 'c') } else for (let j = 0; j < 3; j++) disc(x, -40 + j * 40, 98, 11, K.silk) })); arrow(x, 612, 310, 668, 310, K.silk, 9); return }
    if (s.i === 3 || s.i === 4) {
      if (s.i === 4) v.p = v.c ? cl(v.p + s.dt / 1.7) : v.p >= 1 ? 1 : 0; const p = s.i === 4 ? v.p : 0; path(x, [560, 96, 1220, 96], K.ink, 22); path(x, [900, 106, 900, 180], K.ink, 8); chip(x, 900, 228, 190, 96, '', 5); face(x, 900, 220, p >= 1 ? 'wow' : 'on', 0.62); lamp(x, 900, 370, 0.35 + (p >= 1 ? 0.5 + 0.15 * Math.sin(s.T * 8) : 0), p >= 1 ? K.teal : K.volt, 1); laptop(x, 270, 390, 0.86, () => { if (s.i === 3) { T(x, 'delay(500);', 0, -50, 44, K.ink, 'center', 'c'); T(x, '改成 200', 0, 30, 44, '#c4281c', 'center', 'b', 600) } else { T(x, Math.round(p * 100) + '%', 0, 0, 90, K.ink, 'center', 'b', 700); box(x, -150, 40, 300, 28, 14, '#d9d2cc'); box(x, -150, 40, 28 + 272 * p, 28, 14, K.green) } })
      if (s.i === 3) { path(x, [720, 560, 790, 130], K.silk, 11); path(x, [800, 560, 850, 130], K.silk, 11); for (let k = 0; k < 7; k++) path(x, [728 + k * 10.5, 510 - k * 58, 807 + k * 7, 510 - k * 58], K.silk, 8); T(x, '？', 1080, 380, 130, K.volt, 'center', 'd') } else if (v.c && p < 1) for (let k = 0; k < 4; k++) { const u = (s.T * 0.9 + k / 4) % 1; packet(x, lerp(440, 800, u), lerp(330, 230, u) - Math.sin(u * Math.PI) * 60, 0.8) } return
    }
    if (s.i === 5) { const cut = s.t > s.d * 0.66, q = cut ? 0.55 : ease(s.on(5, 1.6, 2)), move = !cut && s.t > s.d * 0.44 ? ease((s.t - s.d * 0.44) / 0.7) : 0; box(x, 150, 120, 980, 400, 22, K.ink); (['旧程序', '新程序'] as const).forEach((n, k) => { const X0 = 410 + k * 460; box(x, X0 - 200, 170, 400, 270, 14, '#2c2e5c'); const live = k === Math.round(move); if (k === 0) { box(x, X0 - 170, 200, 340, 210, 8, K.teal) } else { box(x, X0 - 170, 410 - 210 * q, 340, 210 * q, 8, cut ? K.red : K.volt) } T(x, k && cut ? '断了' : n, X0, k && cut ? 372 : 322, 50, k && q < 0.5 ? K.silk : K.ink, 'center', 'd'); if (live) { face(x, X0, 226 + 14, 'on', 0.01); T(x, '正在运行', X0, 494, 36, K.green, 'center', 'b', 600) } }); arrow(x, lerp(410, 870, move), 74, lerp(410, 870, move), 112, K.green, 12); return }
    if (s.i === 6) { const b = s.on(6, 3.4, 0.4); at(x, 340, 310, 1, () => { chip(x, 80, 0, 200, 140, '', 5); face(x, 80, -6, 'on', 0.8); path(x, [-220, 0, -60, 0], K.grey, 20); box(x, -100, -26, 60, 52, 8, K.silk); T(x, '第一次，插线', 0, 180, 42) }); fade(x, b, () => { at(x, 930, 290, 1.1, () => { x.beginPath(); x.arc(0, -40, 52, Math.PI, 0); x.strokeStyle = K.silk; x.lineWidth = 20; x.stroke(); box(x, -86, -44, 172, 140, 18, K.volt, K.ink, 6); disc(x, 0, 14, 18, K.ink); path(x, [0, 20, 0, 58], K.ink, 13) }); T(x, '一定设密码', 930, 490, 42, K.volt, 'center', 'b', 600) }); return }
    if (s.i === 7) { laptop(x, 330, 310, 1.15, () => { ['#include <DHT.h>', '#define PIN 6', 'DHT dht(PIN);'].forEach((q, k) => T(x, q, -176, -76 + k * 66, 34, K.ink, 'left', 'c')); T(x, 'AI', 150, 82, 44, '#1d6b3f', 'center', 'b', 700) }); (['引脚号', '库的版本', '供电'] as const).forEach((n, k) => fade(x, s.on(7, 2.2 + k * 0.75), () => { box(x, 720, 150 + k * 130, 420, 100, 14, K.ink); disc(x, 780, 200 + k * 130, 28, '#fff'); disc(x, 780 - 8, 200 + k * 130, 13, K.ink); T(x, n, 840, 217 + k * 130, 48, K.volt, 'left', 'b', 600) })); return }
    path(x, [160, 330, 1120, 330], K.ink, 14); (['灯亮了', '加了按键', '连上网', '改坏了'] as const).forEach((n, k) => at(x, 220 + k * 270, 330, pop(s.on(8, 0.2 + k * 0.7)), () => { disc(x, 0, 0, 46, k === 3 ? K.red : K.volt, K.ink, 7); T(x, n, 0, 110, 40) })); fade(x, s.on(8, 3.6), () => { x.beginPath(); x.moveTo(1020, 270); x.quadraticCurveTo(895, 130, 772, 262); x.strokeStyle = K.silk; x.lineWidth = 9; x.stroke(); arrow(x, 790, 236, 768, 268, K.silk, 9); T(x, '退回来', 895, 160, 44, K.silk, 'center', 'd') })
  },
}

export const PCB = '#0c5a3a'; const pcbBoard = (x: X, a: number, ant = 0, pour = 0) => { box(x, 340, 90, 600, 470, 22, PCB, K.silk, 5); if (pour > 0) fade(x, pour, () => { x.save(); x.beginPath(); x.roundRect(344, 94, 592, 462, 18); x.clip(); x.fillStyle = '#1c7a50'; const top = ant ? 214 : 94; x.fillRect(344, top, 592, 556 - top); for (let k = 0; k < 44; k++) path(x, [344 + k * 30 - (556 - top), 556, 344 + k * 30, top], '#23895b', 3); x.restore() }); fade(x, a, () => { for (const p of [[560, 300, 440, 300, 440, 440], [560, 330, 480, 330, 480, 480, 600, 480], [720, 300, 830, 300, 830, 420], [720, 330, 790, 330, 790, 480, 720, 480]]) path(x, p, K.copper, 9) }); box(x, 555, 130, 170, 230, 8, '#c5c9d6', K.ink, 4); box(x, 555, 130, 170, 62, 8, ant ? K.volt : '#2b2d4a', K.ink, 4); path(x, [575, 176, 575, 146, 600, 146, 600, 176, 625, 176, 625, 146, 650, 146, 650, 176, 675, 176, 675, 146, 700, 146], ant ? K.ink : K.volt, 6); face(x, 640, 262, 'on', 0.7); box(x, 400, 430, 90, 70, 8, K.ink); box(x, 600, 446, 120, 66, 8, K.ink); disc(x, 830, 450, 38, K.orange, K.ink, 5) }
export const pcb: Film = {
  id: 'pcb', bg: '#123f63', v: { w: 0.3, a: 0 }, solved: { w: 1.2, a: 1 }, poster: { i: 1, t: 5 },
  beats: [
    { say: '面包板上跑通了，可是一碰就松。该给它一个正式的家了。' },
    { say: '先画原理图，写清楚谁和谁相连。再画板子，决定零件放在哪里，铜线从哪里走。' },
    { say: '铜线就是马路。电流越大，路就要越宽。一安培，至少半毫米。' },
    { say: '水泵要走两安培。把这条线加宽，直到它不再发烫。', stop: { kind: 'play', ctl: { key: 'w', label: '线宽', min: 0.2, max: 2, step: 0.1, show: v => v.toFixed(1) + ' mm' }, until: v => v.w >= 1, hint: '一安培半毫米，两安培呢？' } },
    { say: '背面整片铺成地，每颗芯片旁边放一只小电容。这两条，能挡掉大半的怪毛病。' },
    { say: '不过有一块地方，千万不能铺铜。点出来。', stop: { kind: 'tap', until: v => v.a === 1, hint: '想一想，信号从哪里飞出去', no: '这里可以铺，再找找。', targets: [{ x: 640, y: 160, r: 60, name: '天线', ok: () => true, set: v => { v.a = 1 } }, { x: 445, y: 465, r: 52, name: '左下的芯片', ok: () => false }, { x: 660, y: 480, r: 52, name: '下面的芯片', ok: () => false }, { x: 830, y: 450, r: 48, name: '电容', ok: () => false }] } },
    { say: '天线周围一有金属，信号就飞不出去。画完了，导出文件，几十块钱，等上一周，它就寄到家。' },
    { say: '轮到你焊了。哪一个，才是好焊点？', stop: { kind: 'choice', o: ['圆圆的一颗球', '像一座小火山', '薄薄的一层'], a: 1, no: '好的锡，会自己流开，贴住焊盘。' } },
    { say: '先把焊盘和引脚一起烫热，再送锡，它就会自己流成小火山。' },
    { say: '第一版，几乎一定会有错。没关系，记下来，下一版改掉。每块好板子，都是这么来的。' },
  ],
  draw(x, s) {
    if (s.i === 0) { const sh = s.t > 2 ? Math.sin(s.T * 30) * 5 * Math.max(0, 1 - (s.t % 2.2)) : 0; box(x, 250 + sh, 140, 780, 400, 16, K.silk); for (let r = 0; r < 8; r++) for (let c = 0; c < 24; c++) disc(x, 286 + sh + c * 31, 180 + r * 46, 5, '#b9aea8'); const cs = [K.red, K.volt, K.teal, K.green, K.pink, K.orange, K.blue]; for (let k = 0; k < 16; k++) { const a = 290 + rnd(k) * 680, b = 290 + rnd(k + 40) * 680, off = k === 5 && s.t > 2.2 ? 70 : 0; x.beginPath(); x.moveTo(a + sh, 190 + rnd(k + 9) * 300); x.bezierCurveTo(a + 60, 60 + rnd(k + 3) * 120, b - 60, 70 + rnd(k + 5) * 160, b + off, 200 + rnd(k + 7) * 290 - off); x.strokeStyle = cs[k % 7]; x.lineWidth = 11; x.lineCap = 'round'; x.stroke() } return }
    if (s.i === 1) { const q = s.on(1, 3.4, 0.7), k = 1 - ease(q); fade(x, k, () => { const n = (a: number, b: number, t: string) => { box(x, a - 90, b - 50, 180, 100, 8, null, K.silk, 7); T(x, t, a, b + 14, 38) }; n(640, 320, 'ESP32'); n(300, 200, '传感器'); n(300, 450, '按键'); n(980, 200, '水泵'); n(980, 450, '屏幕'); for (const p of [[390, 200, 470, 200, 470, 300, 550, 300], [390, 450, 470, 450, 470, 345, 550, 345], [730, 300, 810, 300, 810, 200, 890, 200], [730, 345, 810, 345, 810, 450, 890, 450]]) path(x, p, K.volt, 7) }); fade(x, ease(q), () => pcbBoard(x, s.on(1, 4.6, 1))); return }
    if (s.i === 2 || s.i === 3) {
      const amp = s.i === 2 ? 1 : 2, w = s.i === 3 ? s.v.w : 0.25 + 0.55 * ease(s.on(2, 2.4, 1.6)), hot = cl((amp * 0.5 - w) / (amp * 0.5) * 1.5), h = 30 + w * 110; box(x, 130, 130, 1020, 380, 22, PCB, K.silk, 5); if (hot > 0) glow(x, 640, 320, 460, '#ff3d22', hot * 0.8); x.save(); x.beginPath(); x.roundRect(170, 320 - h / 2, 940, h, 14); x.fillStyle = hot > 0.05 ? `rgb(${Math.round(lerp(211, 255, hot))},${Math.round(lerp(150, 70, hot))},${Math.round(lerp(74, 40, hot))})` : K.copper; x.fill(); x.clip(); for (let k = 0; k < amp * 14; k++) disc(x, 170 + ((s.T * 170 + rnd(k) * 940) % 940), 320 + (rnd(k + 60) - 0.5) * (h - 14), 8, K.volt); x.restore()
      T(x, amp + ' A', 250, 200, 60, K.volt, 'center', 'b', 700); T(x, w.toFixed(1) + ' mm', 640, 200, 56, K.silk, 'center', 'b', 700); T(x, hot > 0.5 ? '好烫！' : hot > 0 ? '有点热' : '凉快', 1010, 200, 50, hot > 0 ? K.red : K.green, 'center', 'd'); return
    }
    if (s.i === 4) { pcbBoard(x, 1, 0, s.on(4, 0.3, 1)); for (const [a, b, d] of [[752, 250, 3], [512, 410, 3.3], [742, 430, 3.6]]) at(x, a, b, pop(s.on(4, d)), () => { box(x, -18, -28, 36, 56, 6, K.orange, K.ink, 4); disc(x, 0, 0, 40, null, K.volt, 5) }); T(x, '背面 = GND', 170, 330, 34); fade(x, s.on(4, 3), () => T(x, '0.1 µF', 1080, 264, 40, K.volt, 'center', 'b', 700)); return }
    if (s.i === 5) { pcbBoard(x, 1, s.v.a ? 1 : 0, 1); return }
    if (s.i === 6) { const q = s.on(6, 3.2); if (q < 0.5) { pcbBoard(x, 1, 1, 1); waves(x, 640, 130, s.T * 0.6, 260, -Math.PI, 0, K.volt, 4, 9) } else { house(x, 960, 330, 1.35); path(x, [90, 500, 1180, 500], K.ink, 14); const X0 = lerp(200, 900, ease((s.t - 3.4) / 3)); at(x, X0, 420, 1, () => { box(x, -90, -74, 180, 148, 8, '#c98a4a', K.ink, 6); box(x, -16, -74, 32, 148, 0, '#e8b779'); T(x, 'PCB', -50, 50, 30, K.ink, 'center', 'b', 700) }) } return }
    if (s.i === 7 || s.i === 8) {
      const one = (X0: number, k: number, kind: number, q = 1) => at(x, X0, 400, k, () => { box(x, -150, 0, 300, 60, 6, PCB); box(x, -80, -10, 160, 14, 3, K.copper); path(x, [0, -150, 0, 50], K.grey, 18); x.beginPath(); if (kind === 0) x.ellipse(0, -58, 58, 52, 0, 0, 7); else if (kind === 1) { x.moveTo(-78 * q, -10); x.quadraticCurveTo(-20, -24, -12, -30 - 82 * q); x.lineTo(12, -30 - 82 * q); x.quadraticCurveTo(20, -24, 78 * q, -10) } else x.rect(-50, -16, 100, 8); x.closePath(); x.fillStyle = '#e3e6ee'; x.fill(); x.strokeStyle = K.ink; x.lineWidth = 4; x.stroke() })
      if (s.i === 7) { [0, 1, 2].forEach(k => one(260 + k * 380, 1.05, k)); return }
      const q = ease((s.t - 2.4) / 1.4), heat = cl(s.t / 2); glow(x, 600, 370, 200, '#ff5a45', heat * 0.7); one(600, 1.7, 1, Math.max(0.12, q)); at(x, 470, 378, 1, () => { path(x, [0, 0, -70, -60], K.copper, 20); path(x, [-70, -60, -250, -220], K.ink, 40); path(x, [-90, -78, -140, -122], K.volt, 40) }); if (s.t > 2) { path(x, [lerp(760, 690, q), lerp(250, 330, q), 960, 130], '#e3e6ee', 12) } T(x, '烙铁 350 °C', 280, 540, 38); T(x, '锡丝', 1010, 150, 38, K.silk, 'left'); return
    }
    (['第一版', '第二版', '第三版'] as const).forEach((n, k) => at(x, 260 + k * 380, 300, pop(s.on(9, 0.2 + k * 1.5)), () => { box(x, -140, -110, 280, 230, 16, [PCB, '#1d4f9a', '#5b2a86'][k], K.silk, 5); chip(x, 0, 0, 100, 80, '', 4); path(x, [-90, -60, -90, 60, -50, 60], K.copper, 7); path(x, [90, -60, 90, 60], K.copper, 7); if (k < 2) { x.beginPath(); x.moveTo(-70, 30); x.bezierCurveTo(-40, -120, 60, -110, 80, -30); x.strokeStyle = K.red; x.lineWidth = 9; x.stroke(); if (k === 0) { x.beginPath(); x.moveTo(-60, 80); x.bezierCurveTo(0, 130, 50, 90, 96, 40); x.strokeStyle = K.volt; x.stroke() } } else mark(x, 140, -110, true, 1.1); T(x, n, 0, 190, 44, K.silk, 'center', 'd') }))
  },
}

export const plant = (x: X, X0: number, Y: number, k: number, wet: number, T0: number) => at(x, X0, Y, k, () => { const d = (1 - wet) * 0.9; for (const [e, l, h] of [[-1, 90, 170], [1, 100, 190], [-1, 60, 250], [1, 50, 260]]) { const ex = e * (l + d * 40), ey = -h + d * 110 + Math.sin(T0 * 1.6 + h) * 4; x.beginPath(); x.moveTo(0, -20); x.quadraticCurveTo(e * 10, -h * 0.8, ex, ey); x.strokeStyle = '#2f9e5a'; x.lineWidth = 11; x.lineCap = 'round'; x.stroke(); x.save(); x.translate(ex, ey); x.rotate(e * (0.5 + d)); x.beginPath(); x.ellipse(e * 22, 0, 46, 24, 0, 0, 7); x.fillStyle = wet > 0.4 ? K.green : '#c9b23a'; x.fill(); x.restore() } x.beginPath(); x.moveTo(-90, -20); x.lineTo(90, -20); x.lineTo(68, 120); x.lineTo(-68, 120); x.closePath(); x.fillStyle = '#d9663a'; x.fill(); box(x, -102, -44, 204, 40, 8, '#ef7d4d'); face(x, 0, 46, wet > 0.4 ? 'on' : 'dizzy', 0.5) })
export const project: Film = {
  id: 'project', bg: '#7c5a10', v: { g: 0 }, solved: { g: 14 }, poster: { i: 1, t: 4 },
  beats: [
    { say: '一盆花，一个传感器，一台小水泵。怎样让它们自己过日子？' },
    { say: '所有聪明的东西，都在转同一个圈：感知，判断，执行。然后，再看一眼。' },
    { say: '土干了就浇，湿了就停。听起来很简单，可是它会在界线上，疯狂地开开关关。' },
    { say: '把停止浇水的那条线往上抬，让水泵安静下来。', stop: { kind: 'play', ctl: { key: 'g', label: '两条线的距离', min: 0, max: 20, step: 1, show: v => v + '%' }, until: v => v.g >= 10, hint: '听一听，看一看，水泵什么时候不再抽风' } },
    { say: '低于一条线才开，高过另一条线才关。这叫迟滞。空调和冰箱，也都这么干。' },
    { say: '要是传感器的线掉了，它一直报告说很干。会发生什么？', stop: { kind: 'choice', o: ['水泵会自己停下来', '一直浇，直到水漫出来', '什么也不会发生'], a: 1, no: '程序只相信它看到的数。' } },
    { say: '所以要上保险。一次最多浇五秒，浇完歇十分钟。传感器坏了，也淹不了房间。' },
    { say: '先让每个零件单独跑通，再两个两个合起来。最后，放着跑三天。' },
    { say: '换个传感器，换个水泵，就是鱼缸，是温室，是喂猫的机器。去做你的第一个作品吧。' },
  ],
  draw(x, s) {
    const m = s.m
    if (s.i === 1 || s.i === 8) {
      const a = s.T * 1.1, R = 170, C = 640, Y0 = 325, items = s.i === 1 ? (['感知', '判断', '执行'] as const) : (['鱼缸', '温室', '喂猫'] as const); x.beginPath(); x.arc(C, Y0, R, 0, 7); x.strokeStyle = K.ink; x.lineWidth = 26; x.stroke(); for (let k = 0; k < 5; k++) disc(x, C + R * Math.cos(a - k * 0.13), Y0 + R * Math.sin(a - k * 0.13), 13 - k * 2, K.volt)
      items.forEach((n, k) => { const g = -Math.PI / 2 + (k * Math.PI * 2) / 3, X0 = C + R * 1.05 * Math.cos(g), Y = Y0 + R * 1.05 * Math.sin(g), near = Math.cos(a - g) > 0.85, q = s.i === 1 ? s.on(1, 2.6 + k * 0.6) : s.on(8, 1.8 + k * 0.8); at(x, X0, Y, pop(q), () => { if (near) glow(x, 0, 0, 170, K.volt, 0.7); disc(x, 0, 0, 78, near ? K.volt : K.silk, K.ink, 6); T(x, n, 0, 18, 50, K.ink, 'center', 'd') }) }); if (s.i === 1) { plant(x, 200, 420, 0.85, 0.8, s.T); plant(x, 1080, 420, 0.85, 0.8, s.T) } return
    }
    if (s.i === 0 || s.i === 5 || s.i === 6) {
      const bad = s.i === 5, safe = s.i === 6, u = safe ? s.T % 4 : 0, on = bad || (safe && u < 1.6); m.fl = bad ? cl((m.fl ?? 0) + s.dt * 0.13) : 0; plant(x, 520, 400, 1.15, s.i === 0 ? 0.35 : 0.85, s.T); path(x, [600, 330, 600, 420], K.silk, 14); path(x, [600, 330, bad ? 690 : 900, bad ? 250 : 210, ...(bad ? [] : [900, 260])], bad ? K.red : K.silk, 6); if (bad) { path(x, [740, 230, 900, 210, 900, 260], K.red, 6); mark(x, 716, 238, false, 0.75) } chip(x, 960, 320, 200, 140, '', 5); face(x, 960, 312, 'on', 0.8, -8); box(x, 170, 400, 130, 140, 14, K.blue, K.ink, 6); T(x, '水', 235, 488, 50, K.ink, 'center', 'd'); path(x, [235, 400, 235, 210, 460, 210, 460, 250], K.teal, 14); if (on) for (let k = 0; k < 5; k++) { const q = (s.T * 2 + k / 5) % 1; disc(x, 460, 256 + q * 90, 9, K.blue) }
      if (bad) { x.fillStyle = 'rgba(111,164,255,.75)'; const h = m.fl * 150; x.beginPath(); x.moveTo(0, 720); for (let k = 0; k <= 64; k++) x.lineTo(k * 20, 548 - h + Math.sin(k / 3 + s.T * 3) * 6); x.lineTo(1280, 720); x.closePath(); x.fill(); bubble(x, 960, 170, '很干！继续浇', 0, 38) } if (safe) { disc(x, 960, 500, 58, K.silk, K.ink, 7); path(x, [960, 500, 960 + 40 * Math.sin(Math.min(u / 1.6, 1) * 6.283), 500 - 40 * Math.cos(Math.min(u / 1.6, 1) * 6.283)], on ? K.red : K.ink, 9); T(x, on ? '浇 5 秒' : '歇 10 分钟', 1050, 514, 42, on ? K.volt : K.silk, 'left', 'b', 600) } return
    }
    if (s.i <= 4) {
      const g = s.i === 2 ? 0 : s.i === 3 ? s.v.g : 14, lo = 40; m.w ??= 46; m.on ??= 0; const noise = 1.6 * Math.sin(s.T * 31) + 1.1 * Math.sin(s.T * 47), read = m.w + noise, was = m.on; if (read < lo) m.on = 1; else if (read > lo + g) m.on = 0; m.w += s.dt * (m.on ? 11 : -6); m.sw = Math.max(0, (m.sw ?? 0) - s.dt); if (was !== m.on) { m.sw = 0.12; m.k = (m.k ?? 0) + 1 }
      const q = rec(m, 'q', read, s.dt, 260), p = rec(m, 'p', m.on, s.dt, 260); box(x, 90, 110, 760, 330, 14, K.ink); const Y = (v: number) => 440 - ((v - 20) / 55) * 330; path(x, [90, Y(lo), 850, Y(lo)], K.orange, 6, [4, 14]); T(x, '开始浇', 106, Y(lo) + 38, 30, K.orange, 'left', 'b', 600); if (g > 0) path(x, [90, Y(lo + g), 850, Y(lo + g)], K.teal, 6, [4, 14]); fade(x, g > 3 ? 1 : 0, () => T(x, '停止浇', 106, Y(lo + g) - 14, 30, K.teal, 'left', 'b', 600)); plot(x, q, 90, 110, 760, 330, 20, 75, K.volt, 7, 260)
      box(x, 90, 462, 760, 86, 10, K.ink); p.forEach((o, i) => { if (o) { x.fillStyle = K.blue; x.fillRect(90 + (760 * i) / 259, 474, 4, 62) } }); T(x, '水泵', 74, 516, 0.1); const sh = m.sw > 0 ? Math.sin(s.T * 90) * 6 : 0; at(x, 1050 + sh, 300, 1, () => { box(x, -90, -80, 180, 170, 20, m.on ? K.blue : K.grey, K.ink, 7); face(x, 0, -4, g < 6 ? 'dizzy' : 'on', 0.95) }); T(x, m.on ? '水泵：开' : '水泵：关', 1050, 460, 48, m.on ? K.volt : K.silk, 'center', 'b', 600); if (g < 6) T(x, '咔咔咔咔', 1050, 180, 56, K.red, 'center', 'd'); return
    }
    const st = s.t < s.d * 0.32 ? 0 : s.t < s.d * 0.62 ? 1 : 2, N = ['传感器', '芯片', '水泵', '屏幕']; if (st < 2) N.forEach((n, k) => { const pair = st === 1 ? ease((s.t - s.d * 0.32) / 0.8) : 0, X0 = 205 + k * 290 + pair * (k % 2 ? -38 : 38); box(x, X0 - 105, 230, 210, 180, 16, [K.teal, K.volt, K.blue, K.orange][k], K.ink, 6); T(x, n, X0, 334, 44, K.ink, 'center', 'b', 600); mark(x, X0 + 88, 236, true, 0.7) }); else (['第 1 天', '第 2 天', '第 3 天'] as const).forEach((n, k) => at(x, 270 + k * 370, 310, pop((s.t - s.d * 0.62 - k * 0.5) / 0.4), () => { box(x, -150, -140, 300, 280, 18, K.silk); box(x, -150, -140, 300, 66, 18, K.red); T(x, n, 0, -93, 40, K.silk, 'center', 'b', 600); plant(x, 0, 74, 0.44, 0.9, s.T + k) }))
  },
}

const TOOL: [string, string, number][] = [['light', '开灯', 0], ['heater', '开暖风', 1], ['fan', '开风扇', 0], ['beep', '响一声', 0]]
export const brain = (x: X, X0: number, Y: number, k: number, T0: number, c: string = K.silk) => at(x, X0, Y, k, () => { for (const [a, b, r] of [[-60, 10, 62], [0, -34, 74], [62, 6, 62], [-10, 40, 66]]) disc(x, a, b, r, c); for (let i = 0; i < 6; i++) { const a = [-70, -24, 30, 74, -30, 34][i], b = [6, -50, -44, 10, 44, 46][i], j = (i + 1 + Math.floor(T0 * 2) % 4) % 6; path(x, [a, b, [-70, -24, 30, 74, -30, 34][j], [6, -50, -44, 10, 44, 46][j]], K.pink, 6); disc(x, a, b, 11, '#d63f63') } })
export const aiot: Film = {
  id: 'aiot', bg: '#8a1c4a', v: { a: 0, q: 26 }, solved: { a: 1, q: 90 }, poster: { i: 2, t: 4 },
  beats: [
    { say: '大模型会写诗，会聊天，可是它连桌上的一盏灯，都按不亮。' },
    { say: 'ESP32 正好相反。它有眼睛，有手脚，就是不太会想。' },
    { say: '那就让它们搭伙。你说一句话，模型想好了，递回一张字条，板子照着字条去做。' },
    { say: '字条不能写得像聊天。要用固定的格式，写明用哪个工具，给什么参数。' },
    { say: '你说：有点冷。替模型选一个工具。', stop: { kind: 'tap', until: v => v.a === 1, hint: '四张卡片里，点最合适的那张', no: '这个帮不上忙，再选选。', targets: TOOL.map(([, n, ok], k) => ({ x: 250 + k * 260, y: 420, r: 66, name: n, ok: () => ok === 1, set: v => { v.a = 1 } })) } },
    { say: '调用模型要用密钥。这把钥匙，该放在哪里？', stop: { kind: 'choice', o: ['写进 ESP32 的程序里', '放在自己的服务器上，由它去调用'], a: 1, no: '板子一旦丢了，里面的钥匙也能被人读出来。' } },
    { say: '再试一件危险的事。让模型要求加热到九十度，看板子听不听。', stop: { kind: 'play', ctl: { key: 'q', label: '模型要求的温度', min: 18, max: 90, step: 1, show: v => v + '°C' }, until: v => v.q >= 80, hint: '一直拖到最右边' } },
    { say: '它停在了三十度。模型可以想错，板子不能做错。底线，永远写在你自己的代码里。' },
    { say: '现在有了 MCP 这样的约定，设备能自己告诉模型：我会做什么。去做一个桌面小伙伴吧。' },
  ],
  draw(x, s) {
    const bot = (X0: number, k: number, mood: 'on' | 'off' | 'dizzy' | 'wow' = 'on', arm = 0) => at(x, X0, 330, k, () => { path(x, [-120, 0, -180, 40 - arm * 90], K.ink, 20); path(x, [120, 0, 180, 40 - arm * 90], K.ink, 20); path(x, [-50, 90, -50, 160, -80, 160], K.ink, 20); path(x, [50, 90, 50, 160, 80, 160], K.ink, 20); chip(x, 0, 0, 240, 180, '', 6); face(x, 0, -10, mood, 1) }), slip = (X0: number, Y: number, k: number) => at(x, X0, Y, k, () => { box(x, -130, -56, 260, 112, 8, K.silk, K.ink, 5); T(x, '{ "tool": "light",', -112, -8, 21, K.ink, 'left', 'c'); T(x, '  "on": true }', -112, 30, 21, K.ink, 'left', 'c') })
    if (s.i === 0) { brain(x, 380, 300, 1.5, s.T); bubble(x, 640, 130, '床前明月光……', 0, 40); at(x, 940, 0, 1, () => { path(x, [0, 520, 0, 420], K.ink, 14); path(x, [-70, 526, 70, 526], K.ink, 16) }); lamp(x, 940, 370, 0, K.volt, 1.4); T(x, '？', 1100, 330, 110, K.volt, 'center', 'd'); return }
    if (s.i === 1) { bot(640, 1.4, 'on', 0.5 + 0.5 * Math.sin(s.T * 4)); T(x, '温度 26°', 240, 210, 42, K.volt); T(x, '有人来了', 1050, 210, 42, K.volt); fade(x, s.on(1, 3.4), () => T(x, '？', 640, 136, 90, K.volt, 'center', 'd')); return }
    if (s.i === 2 || s.i === 8) {
      const u = (s.T % 5) / 5, on = u > 0.8; bubble(x, 200, 190, '帮我开灯', 0, 42); if (s.i === 8) bubble(x, 838, 130, '我会开灯', 1, 38, K.volt); disc(x, 200, 330, 50, K.pink); disc(x, 200, 450, 80, K.pink); box(x, 100, 470, 200, 90, 0, this.bg); brain(x, 640, 240, 1.05, s.T); bot(1040, 0.86, on ? 'wow' : 'on', on ? 1 : 0); lamp(x, 1040, 130, on ? 1 : 0, K.volt, 0.8); const P1 = [300, 300, 500, 260], P2 = [760, 260, 900, 300]; path(x, P1, '#c04a7c', 8, [4, 16]); path(x, P2, '#c04a7c', 8, [4, 16]); if (u < 0.35) { const [a, b] = along(P1, plen(P1) * (u / 0.35)); disc(x, a, b, 17, K.volt) } if (u > 0.45) { const q = ease((u - 0.45) / 0.32); slip(lerp(640, 860, q), lerp(400, 470, q), 0.9) } if (s.i === 8) fade(x, s.on(8, 0.8), () => { box(x, 560, 512, 180, 62, 10, K.volt); T(x, 'MCP', 650, 557, 42, K.ink, 'center', 'b', 700) }); return
    }
    if (s.i === 3) { fade(x, 1, () => { bubble(x, 640, 180, '好的，我这就帮你把灯调暖一点～', 0, 42); mark(x, 1090, 180, false, 1.1) }); fade(x, s.on(3, 2.4), () => { code(x, '{ "tool": "light", "color": "warm" }', 640, 410, 44, K.silk); mark(x, 1180, 410, true, 1.1); path(x, [436, 456, 608, 456], K.volt, 8); path(x, [674, 456, 1056, 456], K.volt, 8); T(x, '用哪个工具', 522, 516, 36, K.volt); T(x, '给什么参数', 865, 516, 36, K.volt) }); return }
    if (s.i === 4) { bubble(x, 640, 160, '有点冷', 0, 60); TOOL.forEach(([id, n, ok], k) => { const X0 = 250 + k * 260, on = ok && s.v.a; if (on) glow(x, X0, 420, 190, '#ff7a3a', 0.9); box(x, X0 - 112, 320, 224, 200, 16, on ? K.volt : K.silk, K.ink, 6); T(x, n, X0, 420, 46, K.ink, 'center', 'b', 600); T(x, id, X0, 476, 32, '#8a1c4a', 'center', 'c') }); return }
    if (s.i === 5) { bot(270, 0.95); box(x, 560, 200, 180, 260, 14, K.silk, K.ink, 6); for (let k = 0; k < 3; k++) { box(x, 580, 224 + k * 76, 140, 54, 8, K.ink); disc(x, 700, 251 + k * 76, 8, Math.sin(s.T * 5 + k) > 0 ? K.green : K.volt) } T(x, '服务器', 650, 516, 40); brain(x, 1030, 320, 1, s.T); path(x, [452, 330, 546, 330], K.silk, 9, [4, 16]); path(x, [754, 330, 890, 330], K.silk, 9, [4, 16]); at(x, 650, 130, 1.1, () => { disc(x, -50, 0, 28, null, K.volt, 14); path(x, [-22, 0, 74, 0, 74, 24], K.volt, 14); path(x, [44, 0, 44, 20], K.volt, 14) }, Math.sin(s.T * 2) * 0.1); T(x, '？', 270, 180, 90, K.volt, 'center', 'd'); return }
    const want = s.i === 6 ? s.v.q : 90, got = Math.min(30, want), Y = (v: number) => 510 - ((v - 10) / 85) * 380; ([['模型要求', want, 330, K.red], ['板子执行', got, 950, K.green]] as const).forEach(([n, v, X0, c]) => { box(x, X0 - 46, 110, 92, 420, 46, K.ink); box(x, X0 - 30, Y(v), 60, 514 - Y(v), 30, c); T(x, Math.round(v) + '°', X0 + (X0 < 640 ? -70 : 70), Y(v) + 22, 74, c, X0 < 640 ? 'right' : 'left', 'b', 700); T(x, n, X0, 584, 38) }); path(x, [430, Y(30), 890, Y(30)], K.volt, 9); T(x, 'min(要求, 30)', 640, Y(30) + 52, 38, K.volt, 'center', 'c'); at(x, 640, 230, 1, () => { chip(x, 0, 0, 200, 140, '', 5); face(x, 0, -8, want > 45 ? 'wow' : 'on', 0.85) }); if (want > 30) arrow(x, 450, Y(want), 500, Y(Math.max(36, want - 26)), K.red, 9)
  },
}
