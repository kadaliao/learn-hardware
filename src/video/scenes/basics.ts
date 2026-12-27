import { along, arrow, at, battery, box, button, chip, cl, code, disc, ease, fade, glow, K, lamp, led, lerp, path, plen, pop, resistor, rnd, T, wire } from '../draw'
import type { Film } from '../types'

const LOOP = [300, 200, 980, 200, 980, 500, 300, 500, 300, 200]
export const current: Film = {
  id: 'current', bg: '#0b6b74', v: { u: 3 }, poster: { i: 4, t: 4 },
  beats: [
    { say: '把电线剪开，里面挤满了电子。它们一直都在，只是没有方向地乱晃。' },
    { say: '接上电池，就像有人从一头推了一把。所有电子几乎同时朝一个方向挪动，这就是电流。' },
    { say: '推力有多大，叫电压。每秒流过多少，叫电流。' },
    { say: '你来推一把。把电压拖到最大，看看电子跑得有多快。', stop: { kind: 'play', ctl: { key: 'u', label: '电压', min: 0, max: 9, step: 0.5, show: v => v + ' V' }, until: v => v.u >= 9, hint: '一直拖到 9V' } },
    { say: '但电子不会凭空消失，也不会堆在终点。它们必须绕一圈，回到电池。' },
    { say: '如果我把回来的这根线剪断，灯会怎样？', stop: { kind: 'choice', o: ['慢慢变暗', '立刻熄灭', '照样亮，反正电已经过去了'], a: 1, no: '不对。想想整圈电子是怎样一起动的。' } },
    { say: '立刻熄灭。整圈电子像是手拉着手，一处停，处处停。' },
    { say: '反过来，如果给它一条没有灯的近路，电子会蜂拥而过。这叫短路，电线会发烫，甚至起火。' },
    { say: '记住：先有圈，才有电。去工作台，亲手接一个吧。' },
  ],
  draw(x, s) {
    const m = s.m, u = s.i < 3 ? 3 : s.i === 3 ? s.v.u : 5, L = ease(s.on(4, 0, 1.2)); m.o = (m.o ?? 0) + s.dt * u * 34 * (s.i === 0 ? 0 : 1)
    fade(x, 1 - L, () => {
      box(x, 90, 230, 1100, 210, 105, '#e8a35c'); box(x, 90, 256, 1100, 158, 79, '#f5c386')
      const drift = s.on(1, 1, 0.8)
      for (let i = 0; i < 74; i++) { const jx = Math.sin(s.T * (4 + rnd(i) * 5) + i) * 11 * (1 - drift * 0.6), jy = Math.cos(s.T * (5 + rnd(i + 9) * 4) + i * 2) * 10 * (1 - drift * 0.6); const X = 130 + ((rnd(i) * 1020 + m.o * drift) % 1020), Y = 282 + rnd(i + 50) * 106; disc(x, X + jx, Y + jy, 13, K.volt, K.ink, 3); path(x, [X + jx - 5, Y + jy, X + jx + 5, Y + jy], K.ink, 3) }
      fade(x, s.on(1), () => battery(x, 120 + 0, 335, s.i >= 3 ? s.v.u + 'V' : '3V', pop(s.on(1)) * 0.95))
      fade(x, s.on(2), () => { arrow(x, 210, 180, 210 + 90 + u * 34, 180, K.silk, 12); T(x, '电压：推力', 210, 140, 38, K.silk, 'left') })
      fade(x, s.on(2, 1.8), () => { path(x, [900, 210, 900, 460], K.silk, 6, [4, 14]); T(x, '电流：每秒穿过这条线的数量', 1180, 520, 38, K.silk, 'right') })
    })
    fade(x, L, () => {
      const cut = s.i >= 6 && s.i < 7 ? 1 : 0, short = s.i === 7 ? s.on(7, 1.6, 0.4) : 0, b = cut ? 0 : 1 - short
      m.f = (m.f ?? 0) + s.dt * (cut ? 0 : 120); m.g = (m.g ?? 0) + s.dt * 900
      wire(x, LOOP, m.f, K.ink, 22, 1)
      if (s.i >= 6 && s.i < 7) { box(x, 610, 470, 90, 60, 0, this.bg); path(x, [612, 500, 596, 486], K.copper, 9); path(x, [698, 500, 714, 514], K.copper, 9); at(x, 655, 560 + Math.sin(s.t * 6) * 4, 1, () => T(x, '断开', 0, 14, 34, K.silk)) }
      if (short > 0) { path(x, [560, 210, 560, 490], K.ink, 22); path(x, [560, 210, 560, 490], '#ff3d22', 12 * short); glow(x, 560, 350, 220, '#ff5a2a', short * (0.7 + 0.2 * Math.sin(s.T * 20))); for (let k = 0; k < 9; k++) { const [a, c] = along([560, 210, 560, 490], m.g + k * 31); disc(x, a, c, 7, K.volt) } T(x, '近路', 600, 360, 40, K.silk, 'left') }
      if (s.i === 4 || s.i === 8) fade(x, s.on(4, 2.4), () => { T(x, '圆点沿电流的方向走：从正极到负极', 640, 336, 30); T(x, '（电子其实是反着跑的，接线时不用管它）', 640, 382, 25) }); battery(x, 300, 350, '5V', 1.1); lamp(x, 980, 350, b, K.volt, 1.25)
      if (s.i === 5) { const y = 500 - Math.abs(Math.sin(s.T * 3)) * 12; at(x, 655, y + 74, 1, () => { path(x, [-26, 0, 18, -44], K.silk, 10); path(x, [26, 0, -18, -44], K.silk, 10); disc(x, -30, 16, 15, null, K.silk, 8); disc(x, 30, 16, 15, null, K.silk, 8) }) }
    })
  },
}
export const ohm: Film = {
  id: 'ohm', bg: '#a93520', v: { r: 120 }, solved: { r: 330 }, poster: { i: 2, t: 3 },
  beats: [
    { say: '电流太大，LED 会烧。太小，又不亮。我们需要一个阀门。' },
    { say: '这个阀门叫电阻。它让路变窄，电子得挤着过去，流量就变小了。' },
    { say: '三个量的关系只有一句话：电流，等于电压除以电阻。' },
    { say: '现在电压固定是五伏。拖动电阻，让电流落进绿色区间，五到十五毫安。', stop: { kind: 'play', ctl: { key: 'r', label: '电阻', min: 100, max: 2000, step: 10, show: v => v + ' Ω' }, until: v => 3 / v.r >= 0.0068 && 3 / v.r <= 0.0132, hint: '让指针停在绿色区间中间' } },
    { say: '漂亮。两百到六百欧，就是五伏点一颗红灯最舒服的范围。' },
    { say: '要是忘了装电阻，直接把 LED 接到五伏上，会怎样？', stop: { kind: 'choice', o: ['更亮，没坏处', '亮一下，然后烧毁', '不亮'], a: 1, no: '再想想：没有阀门，电流会有多大？' } },
    { say: '亮一下，然后冒烟。LED 不会自己节制，电阻就是替它踩刹车的。' },
    { say: '所以，看到灯，就找电阻。去工作台，用万用表亲自验证一遍。' },
  ],
  draw(x, s) {
    const m = s.m, r = s.i < 3 ? 300 : s.v.r, i = 3 / r, noR = s.i === 6, burn = noR ? s.on(6, 1.1, 0.3) : 0, b = noR ? (burn > 0 ? 0 : 1.6) : cl(Math.pow(i / 0.015, 0.7), 0, 1.3)
    m.o = (m.o ?? 0) + s.dt * (noR ? 700 * (1 - burn) : 60 + i * 9000)
    const P = [210, 330, 210, 210, 1040, 210, 1040, 500, 210, 500, 210, 330]
    fade(x, 1 - s.during(2, 2) * s.on(2, 0, 0.5), () => {
      wire(x, P, m.o, K.ink, 20, burn > 0 ? 0 : 1); battery(x, 210, 360, '5V', 1)
      if (s.i >= 1 && !noR) at(x, 620, 210, pop(s.on(1, 0.3)), () => { const w = lerp(76, 12, cl(Math.log10(r / 100) / 1.3)); box(x, -150, -62, 300, 124, 20, K.silk); box(x, -150, -w / 2, 300, w, 0, K.ink); for (let k = 0; k < 8; k++) { const X = -150 + ((m.o * 1.5 + k * 37.5) % 300); disc(x, X, Math.sin(k * 9) * (w / 2 - 6) * 0.7, 6, K.volt) } T(x, r + ' Ω', 0, -84, 38, K.silk) })
      led(x, 1040, 350, b, K.red, 1.3, burn > 0); if (burn > 0) for (let k = 0; k < 6; k++) { const q = (s.t * 0.4 + k / 6) % 1; fade(x, 0.5 * (1 - q), () => disc(x, 1040 + Math.sin(q * 5 + k) * 24, 290 - q * 170, 16 + q * 34, '#d8d3da')) }
    })
    fade(x, s.during(2, 2) * s.on(2, 0.4), () => { const g = 1 + 0.25 * Math.sin(s.t * 1.6); T(x, 'I', 300, 410, 230, K.volt, 'center', 'd'); T(x, '=', 480, 390, 110, K.silk, 'center', 'd'); T(x, 'U', 690, 410, 230 * g, K.silk, 'center', 'd'); T(x, '÷', 880, 390, 110, K.silk, 'center', 'd'); T(x, 'R', 1070, 410, 230 / g, K.teal, 'center', 'd'); T(x, '电流', 300, 500, 36); T(x, '电压', 690, 500, 36); T(x, '电阻', 1070, 500, 36) })
    fade(x, s.during(3, 5), () => { const X = (a: number) => 400 + cl(a / 0.03) * 480; box(x, 400, 392, 480, 34, 17, K.ink); box(x, X(0.005), 392, X(0.015) - X(0.005), 34, 0, K.green); path(x, [X(i), 376, X(i), 442], K.volt, 9); T(x, (i * 1000).toFixed(1) + ' mA', 640, 354, 46, K.silk, 'center', 'b', 700) })
  },
}
const bx = (c: number) => 236 + c * 74, RY = [176, 214, 276, 322, 368, 414, 460]
export const breadboard: Film = {
  id: 'breadboard', bg: '#c96f82', v: { hit: 0 }, solved: { hit: 1 }, poster: { i: 2, t: 3 },
  beats: [
    { say: '这块满是小孔的塑料板，叫面包板。不用焊接，插上就能通电。' },
    { say: '把它翻过来，撕掉背胶，秘密就露出来了：一条条金属夹片。' },
    { say: '中间这些夹片是竖着的，五个孔一组。同一组里，插在哪个孔都一样。' },
    { say: '边上的长条横着贯通，专门用来分配电源。' },
    { say: '那么，电阻的两只脚插在同一列，会怎样？', stop: { kind: 'choice', o: ['正常工作', '被短路，等于没插', '会烧坏'], a: 1, no: '看看那条竖着的夹片，电流更愿意走哪边？' } },
    { say: '电流会走夹片这条近路，根本不经过电阻。所以两只脚，要插在不同的列。' },
    { say: '给你一个任务。红线已经把五伏送到了第三列。点一个孔，让灯的长脚也接上电。', stop: { kind: 'tap', until: v => v.hit === 1, hint: '哪一列和红线相通？', targets: [1, 2, 3, 4].map(c => ({ x: bx(c), y: RY[5], r: 26, name: `第 ${c + 1} 列`, set: v => { v.hit = c === 2 ? 1 : -c - 1 } })) } },
    { say: '同一列，就是连上了。看懂了夹片，你就看懂了所有的面包板电路。' },
  ],
  draw(x, s) {
    const f = s.i === 1 ? ease(cl((s.t - 0.6) / 1.4)) : s.i === 0 ? 0 : 1, back = f > 0.5 && s.i < 4, seeThrough = s.i >= 4, sx = Math.abs(Math.cos(f * Math.PI)), ghost = s.i >= 2
    x.save(); x.translate(640, 0); x.scale(Math.max(0.02, sx), 1); x.translate(-640, 0)
    box(x, 180, 138, 920, 372, 18, back ? '#e9d9b8' : K.silk)
    if (back || seeThrough) { x.globalAlpha = seeThrough ? 0.4 : 1; for (let r = 0; r < 2; r++) box(x, 212, RY[r] - 15, 856, 30, 7, K.copper); for (let c = 0; c < 12; c++) box(x, bx(c) - 17, RY[2] - 20, 34, RY[6] - RY[2] + 40, 7, K.copper); x.globalAlpha = 1 }
    for (let r = 0; r < 7; r++) for (let c = 0; c < 12; c++) box(x, bx(c) - 9, RY[r] - 9, 18, 18, 2, back ? '#6b4516' : '#33323e')
    x.restore()
    if (ghost) {
      const c2 = s.i === 2 ? Math.floor(s.t * 1.7) % 12 : -1; if (c2 >= 0) { box(x, bx(c2) - 21, RY[2] - 24, 42, RY[6] - RY[2] + 48, 9, null, K.volt, 9); glow(x, bx(c2), RY[4], 150, K.volt, 0.4) }
      if (s.i === 3) { const r = Math.floor(s.t * 0.8) % 2; box(x, 206, RY[r] - 21, 868, 42, 10, null, K.volt, 9) }
      if (s.i === 4 || s.i === 5) { const move = s.i === 5 ? ease(s.on(5, 2.6, 0.8)) : 0, X = bx(5), Y0 = RY[2], Y1 = RY[6]; if (move < 0.5) { path(x, [X, Y0, X + 90, Y0 + 20, X + 90, Y1 - 20, X, Y1], K.grey, 8); at(x, X + 90, (Y0 + Y1) / 2, 0.62, () => { x.rotate(Math.PI / 2); resistor(x, 0, 0, 1) }) } else at(x, bx(6) + 37, RY[3], 0.88, () => resistor(x, 0, 0, 1)); if (s.i === 5 && move < 0.5) for (let k = 0; k < 6; k++) disc(x, X, Y0 + ((s.T * 260 + k * 32) % (Y1 - Y0)), 8, K.volt) }
      if (s.i >= 6) { path(x, [bx(2), RY[2], bx(2) - 40, 80, 60, 90], K.red, 14); disc(x, bx(2), RY[2], 11, K.red); T(x, '5V', 70, 66, 38, K.silk, 'left', 'b', 700); const h = s.v.hit, c = s.i > 6 ? 2 : h === 1 ? 2 : h < 0 ? -h - 1 : -1; if (c >= 0) { path(x, [bx(c), RY[5], bx(c), 560, 900, 560, 950, 470], K.teal, 11); disc(x, bx(c), RY[5], 10, K.teal) } led(x, 968, 372, c === 2 ? 1 : 0, K.green, 1); if (c === 2) glow(x, bx(2), RY[4], 130, K.volt, 0.6); for (let q = 1; q < 5; q++) { disc(x, bx(q), 532, 19, q === 2 ? K.volt : K.silk); T(x, String(q + 1), bx(q), 542, 27, K.ink, 'center', 'b', 600) } }
    }
  },
}
export const mcu: Film = {
  id: 'mcu', bg: '#23377c', v: { b: 0 }, solved: { b: 1 }, poster: { i: 4, t: 5 },
  beats: [
    { say: '这一行代码，怎么就能点亮一盏灯？' },
    { say: '编译器先把它翻译成芯片认识的数字，通过 USB 线写进闪存。断电也不会丢。' },
    { say: '芯片一通电，就从第一条开始，一条接一条地执行。每秒大约一千六百万下。' },
    { say: '执行到这一行时，它往一个特殊的格子里，写下了一个 1。' },
    { say: '这个格子连着一个真实的开关。写 1，引脚就接到五伏；写 0，就接到地。' },
    { say: '你来试试。点一下发光的那一格。', stop: { kind: 'tap', until: v => v.b === 1, hint: '点亮第 5 格', targets: [{ x: 505, y: 300, r: 42, name: '第 5 格', set: v => { v.b = 1 } }] } },
    { say: '灯亮了。代码走到这里，就变成了电。' },
    { say: 'setup 只跑一遍。那 loop 呢？', stop: { kind: 'choice', o: ['也只跑一遍', '跑完自动重来，永远不停', '每秒跑一次'], a: 1, no: '不是。它叫循环，想想它的名字。' } },
    { say: '永远不停。所以让灯闪起来，只要写四行：亮，等，灭，等。去写你的第一段程序吧。' },
  ],
  draw(x, s) {
    const A = 1 - s.on(3, 0, 0.6), B = s.on(3, 0.2, 0.6) * (1 - s.on(7, 0, 0.5)), C = s.on(7, 0.2, 0.6)
    fade(x, A, () => {
      const up = ease(s.on(1, 0, 0.8)); code(x, 'digitalWrite(13, HIGH);', 640, lerp(330, 130, up), lerp(62, 42, up)); if (s.i === 0) fade(x, s.on(0, 1, 0.5), () => T(x, '？', 640, 520, 130, K.volt, 'center', 'd'))
      fade(x, up, () => { arrow(x, 640, 190, 640, 246); const n = Math.floor(s.on(1, 0.8, 2.4) * 8); for (let k = 0; k < 8; k++) if (k < n || s.i > 1) { const X = 262 + (k % 8) * 108, on = s.i === 2 && Math.floor(s.t * 5) % 8 === k; box(x, X - 48, 262, 96, 56, 7, on ? K.volt : K.ink); T(x, ['9A', '94', '2D', '98', '0E', '94', '71', '00'][k], X, 302, 32, on ? K.ink : K.teal, 'center', 'c') } fade(x, s.on(1, 2.6), () => { arrow(x, 640, 336, 640, 390); chip(x, 640, 478, 330, 124, 'ATmega328P', 7) }) })
    })
    fade(x, B, () => {
      const bit = s.i >= 6 ? 1 : s.i === 5 ? s.v.b : s.i === 4 ? (s.t % 2.6 > 1.3 ? 0 : 1) : s.on(3, 2, 0.2) > 0.5 ? 1 : 0
      T(x, 'PORTB', 226, 160, 34, K.silk, 'left', 'c'); for (let k = 0; k < 8; k++) { const X = 253 + k * 126, h = k === 2; box(x, X - 52, 248, 104, 104, 10, h && bit ? K.volt : K.ink, h ? K.volt : '#4a62b0', 5); T(x, h ? String(bit) : '0', X, 318, 54, h && bit ? K.ink : K.silk, 'center', 'c'); T(x, String(7 - k), X, 232, 26, '#a9bdf5', 'center', 'c') }
      fade(x, s.on(4), () => { const on = !!bit; path(x, [505, 352, 505, 440], K.volt, 6, [4, 12]); T(x, '5V', 300, 440, 34, K.red, 'right', 'b', 700); T(x, 'GND', 300, 544, 34, K.blue, 'right', 'b', 700); path(x, [316, 428, 430, 428], K.red, 12); path(x, [316, 532, 430, 532], K.blue, 12); path(x, [430, on ? 428 : 532, 580, 480], K.silk, 12); disc(x, 430, 428, 11, K.silk); disc(x, 430, 532, 11, K.silk); s.m.o = (s.m.o ?? 0) + s.dt * 160; wire(x, [580, 480, 880, 480], s.m.o, K.ink, 16, on ? 1 : 0); T(x, '13 号引脚', 720, 450, 30); led(x, 940, 470, on ? 1 : 0, K.red, 0.95) })
    })
    fade(x, C, () => {
      const n = Math.floor(s.T * 1.6) % 4, on = n < 2; box(x, 180, 110, 560, 470, 14, K.ink); T(x, 'void loop() {', 220, 180, 36, K.teal, 'left', 'c');['digitalWrite(13, HIGH);', 'delay(1000);', 'digitalWrite(13, LOW);', 'delay(1000);'].forEach((c, k) => { if (n === k) box(x, 208, 212 + k * 74, 504, 58, 6, K.volt); T(x, c, 246, 252 + k * 74, 32, n === k ? K.ink : K.silk, 'left', 'c') }); T(x, '}', 220, 548, 36, K.teal, 'left', 'c'); x.beginPath(); x.arc(760, 345, 130, -1.2, 1.2); x.strokeStyle = K.volt; x.lineWidth = 9; x.stroke(); arrow(x, 830, 236, 800, 218, K.volt, 9); led(x, 1050, 360, on ? 1 : 0, K.red, 1.5)
    })
  },
}
export const pullup: Film = {
  id: 'pullup', bg: '#b84a17', v: { p: 0 }, poster: { i: 3, t: 4 },
  beats: [
    { say: '没人碰这个按键，灯却自己乱闪。见鬼了吗？' },
    { say: '按键没按下时，引脚什么都没连。它就像一根天线，把空气里的杂波都收了进来。' },
    { say: '这叫悬空。芯片读到的是高还是低，全凭运气。' },
    { say: '解决办法很简单：用一个大电阻，把它轻轻拉到五伏。这就是上拉。' },
    { say: '按住按键试试，看看引脚的电压怎么变。', stop: { kind: 'hold', key: 'p', label: '按住我', hint: '按住，再松开' } },
    { say: '按下去的时候，引脚读到的是什么？', stop: { kind: 'choice', o: ['HIGH，高电平', 'LOW，低电平'], a: 1, no: '看看按键的另一头接在哪里。' } },
    { say: '是低电平。按键把它直接拽到了地，比那个大电阻有力得多。' },
    { say: '最后一个坑：金属触点会弹跳。你按一下，芯片可能数成五下。等它稳定二十毫秒，再相信它。' },
    { say: '上拉、反逻辑、消抖。三件事，你已经全会了。' },
  ],
  draw(x, s) {
    const m = s.m, pull = s.on(3, 0.6, 0.6), p = s.i === 4 ? s.v.p : s.i === 6 ? 1 : 0, noisy = pull < 0.5; m.n = (m.n ?? 0) + s.dt; if (m.n > 0.09) { m.n = 0; m.r = Math.random() }
    const v = p ? 0 : noisy ? (m.r ?? 0.5) * 5 : 5, B = s.during(7, 7) * s.on(7, 0, 0.5)
    m.h ??= []; m.a = (m.a ?? 0) + s.dt; while (m.a > 1 / 60) { m.a -= 1 / 60; m.h.push(v); if (m.h.length > 330) m.h.shift() }
    fade(x, 1 - B, () => {
      chip(x, 260, 330, 230, 190, 'UNO', 5); path(x, [375, 330, 640, 330], K.ink, 14); T(x, '2 号引脚', 506, 306, 32)
      path(x, [640, 330, 640, 420], K.ink, 14); if (p) glow(x, 640, 456, 130, K.volt, 0.9); button(x, 640, 456, !!p, 0.82); path(x, [640, 508, 640, 566], K.ink, 14); [[600, 680, 566], [614, 666, 580], [628, 652, 594]].forEach(([a, b, y]) => path(x, [a, y, b, y], K.ink, 7)); T(x, 'GND', 720, 580, 32, K.silk, 'left')
      fade(x, pull, () => { path(x, [640, 330, 640, 96], K.ink, 12); at(x, 640, 210, 0.62, () => { x.rotate(Math.PI / 2); resistor(x, 0, 0) }); T(x, '5V', 640, 76, 38, K.volt, 'center', 'b', 700); T(x, '10 kΩ', 700, 222, 34, K.silk, 'left') })
      if (noisy && s.i >= 1) for (let k = 0; k < 4; k++) { const q = (s.T * 0.8 + k / 4) % 1; x.beginPath(); x.arc(640, 330, 60 + (1 - q) * 170, -1, 0.7); x.strokeStyle = K.silk; x.globalAlpha = q * 0.8; x.lineWidth = 5; x.stroke(); x.globalAlpha = 1 }
      if (s.i > 0) box(x, 850, 150, 370, 240, 12, K.ink); if (s.i > 0) { x.beginPath(); m.h.forEach((q: number, k: number) => x.lineTo(870 + k, 360 - q * 36)); x.strokeStyle = K.volt; x.lineWidth = 5; x.stroke() } if (s.i > 0) T(x, v.toFixed(1) + ' V', 1034, 442, 46, K.silk, 'center', 'b', 700); if (s.i > 0) T(x, v > 3 ? 'HIGH' : v < 1.5 ? 'LOW' : '？？', 1034, 500, 40, v > 3 ? K.volt : K.silk, 'center', 'c')
      if (s.i === 0) led(x, 1000, 330, (m.r ?? 0) > 0.5 ? 1 : 0, K.volt, 1.7)
    })
    fade(x, B, () => { box(x, 120, 170, 1040, 330, 14, K.ink); const E = [0, .06, .1, .15, .18, .25, .28, .34, .37], q = s.on(7, 1, 3.2); x.beginPath(); x.moveTo(150, 230); let lv = 230; for (let k = 0; k < 9; k++) { const X = 420 + E[k] * 700; x.lineTo(X, lv); lv = lv === 230 ? 440 : 230; x.lineTo(X, lv) } lv = 440; x.lineTo(760, lv); x.lineTo(1130, lv); x.save(); x.strokeStyle = K.volt; x.lineWidth = 8; x.setLineDash([3400 * q, 9999]); x.stroke(); x.restore(); x.setLineDash([]); fade(x, s.on(7, 4.6, 0.6), () => { box(x, 700, 200, 230, 270, 8, null, K.green, 7); T(x, '等 20 毫秒', 815, 186 - 34, 34) }); T(x, '按下的一瞬间', 420, 550, 34) })
  },
}
export { cl, plen }
