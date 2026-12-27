import { arrow, at, battery, box, chip, cl, code, disc, ease, fade, fan, glow, K, lamp, led, lerp, path, pop, rnd, T, wire } from '../draw'
import type { Film } from '../types'

export const adc: Film = {
  id: 'adc', bg: '#4c3699', v: { n: 3 }, poster: { i: 2, t: 4 },
  beats: [
    { say: '声音、光线、温度，世界上的东西都在连续变化。可芯片只认识数字。' },
    { say: '模数转换器做的事，就是拿一把尺子，去量电压。' },
    { say: '尺子上有多少格，决定了它看得多细。三位，只有八格。' },
    { say: '把位数拖到十位，看看台阶变成什么样。', stop: { kind: 'play', ctl: { key: 'n', label: '位数', min: 2, max: 12, step: 1, show: v => `${v} 位，${2 ** v} 格` }, until: v => v.n >= 10, hint: '拖到 10 位以上' } },
    { say: '十位，一千零二十四格，这就是 UNO。ESP32 是十二位，四千零九十六格。' },
    { say: '旋钮、光敏电阻、土壤传感器，输出的都是一个变化的电压，都能这样读进来。' },
    { say: 'UNO 上读到 512，大约是几伏？', stop: { kind: 'choice', o: ['5.12 伏', '2.5 伏', '0.5 伏'], a: 1, no: '一共 1024 格，对应 5 伏。512 是第几分之几？' } },
    { say: '一半的格子，一半的电压，两点五伏。去工作台，拧一拧真正的旋钮。' },
  ],
  draw(x, s) {
    const n = s.i < 3 ? 3 : s.i === 3 ? s.v.n : 10, N = 2 ** n, f = (u: number) => 0.5 + 0.34 * Math.sin(u * 1.15) + 0.12 * Math.sin(u * 2.7 + 1), Y = (v: number) => 540 - v * 420, show = s.on(1, 0.5, 0.8), D = s.during(5, 5) * s.on(5, 0, 0.5)
    fade(x, 1 - D * 0.86, () => {
      x.beginPath(); for (let k = 0; k <= 900; k += 5) x.lineTo(200 + k, Y(f(k / 130 + s.T * 0.7))); x.strokeStyle = K.silk; x.lineWidth = 9; x.lineJoin = 'round'; x.stroke()
      fade(x, show, () => { box(x, 100, 104, 74, 452, 8, K.volt); const st = Math.max(1, Math.ceil(N / 32)); for (let k = 0; k <= N; k += st) path(x, [k % (st * 4) ? 150 : 128, Y(k / N), 170, Y(k / N)], K.ink, N > 16 ? 2.5 : 5); T(x, '5V', 137, 92, 30); T(x, '0V', 137, 592, 30) })
      fade(x, s.on(2, 0.6, 0.8), () => { x.beginPath(); const cols = Math.min(90, N < 40 ? 45 : 90); for (let k = 0; k < cols; k++) { const u = (k * 900) / cols, q = Math.round(f(u / 130 + s.T * 0.7) * N) / N; x.lineTo(200 + u, Y(q)); x.lineTo(200 + u + 900 / cols, Y(q)) } x.strokeStyle = K.volt; x.lineWidth = 7; x.stroke() })
      if (s.i >= 2 && s.i !== 5) { const q = f(900 / 130 + s.T * 0.7); disc(x, 1100, Y(q), 14, K.volt); T(x, String(Math.round(q * (N - 1))), 1124, Y(q) + 14, 40, K.silk, 'left', 'b', 700); T(x, `${n} 位  ${N} 格`, 1180, 96, 44, K.silk, 'right', 'b', 600) }
    })
    fade(x, D, () => { const P: [string, number][] = [['旋钮', 330], ['光线', 640], ['湿度', 950]]; P.forEach(([t, X], k) => at(x, X, 300, pop(s.on(5, 0.5 + k * 0.9)), () => { disc(x, 0, 0, 104, K.ink); if (k === 0) { disc(x, 0, 0, 60, K.silk); x.save(); x.rotate(Math.sin(s.T * 1.4) * 1.6); path(x, [0, -12, 0, -50], K.ink, 11); x.restore() } if (k === 1) { const b = 0.5 + 0.5 * Math.sin(s.T * 1.7); glow(x, 0, 0, 150, K.volt, b); disc(x, 0, 0, 38, K.volt); for (let q = 0; q < 8; q++) path(x, [Math.cos(q * .785) * 52, Math.sin(q * .785) * 52, Math.cos(q * .785) * (62 + b * 14), Math.sin(q * .785) * (62 + b * 14)], K.volt, 8) } if (k === 2) { const y = 20 + 24 * Math.sin(s.T * 1.2); x.beginPath(); x.moveTo(0, -66); x.bezierCurveTo(58, 6, 46, 62, 0, 62); x.bezierCurveTo(-46, 62, -58, 6, 0, -66); x.save(); x.clip(); x.fillStyle = K.silk; x.fillRect(-70, -70, 140, 140); x.fillStyle = K.blue; x.fillRect(-70, y - 20, 140, 140); x.restore() } T(x, t, 0, 168, 40) })) })
  },
}
export const pwm: Film = {
  id: 'pwm', bg: '#17653f', v: { f: 2, d: 50 }, poster: { i: 4, t: 3 },
  beats: [
    { say: '引脚只会两件事：开，和关。那半亮，是怎么来的？' },
    { say: '先让它慢慢闪。一半时间开，一半时间关。你看得清清楚楚。' },
    { say: '现在把频率往上拖，一直拖到你看不出它在闪。', stop: { kind: 'play', ctl: { key: 'f', label: '每秒开关', min: 1, max: 100, step: 1, show: v => v + ' 次' }, until: v => v.f >= 60, hint: '拖到 60 次以上' } },
    { say: '看，变成了一盏稳定的、半亮的灯。其实它还在闪，只是你的眼睛跟不上了。' },
    { say: '开着的时间占多少，就有多亮。这个比例，叫占空比。' },
    { say: '你来调。把占空比拖到四分之一左右。', stop: { kind: 'play', ctl: { key: 'd', label: '占空比', min: 0, max: 100, step: 1, show: v => v + '%' }, until: v => v.d >= 22 && v.d <= 28, hint: '停在 25% 附近' } },
    { say: 'analogWrite 最大能写 255。写 128，大约多亮？', stop: { kind: 'choice', o: ['一半', '四分之一', '最亮'], a: 0, no: '128 除以 255，大约是多少？' } },
    { say: '一半。同样的办法，还能控制马达的快慢，和加热片的温度。' },
    { say: '只会开关的东西，也能做出无穷的层次。去做一盏会呼吸的灯吧。' },
  ],
  draw(x, s) {
    const f = s.i < 2 ? 1.6 : s.i === 2 ? s.v.f : 90, breathe = s.i >= 8 || s.i === 4, d = s.i < 4 ? 0.5 : s.i === 5 ? s.v.d / 100 : breathe ? 0.5 + 0.46 * Math.sin(s.T * 1.5) : 0.5, m = s.m
    m.p = (m.p ?? 0) + s.dt * f; const fast = f > 24, b = fast ? d + (f < 60 ? (m.p % 1 < d ? 1 - d : -d) * 0.35 * (60 - f) / 36 : 0) : m.p % 1 < d ? 1 : 0
    led(x, 1010, 300, Math.pow(cl(b), 0.7), K.red, 1.9)
    const W = 700, per = lerp(230, 46, cl((f - 1) / 50)), o = fast ? (s.T * 60) % per : (m.p % 1) * per
    x.save(); x.beginPath(); x.rect(90, 100, W, 420); x.clip(); x.beginPath(); for (let k = -1; k < W / per + 2; k++) { const X = 90 + W - o - k * per; x.moveTo(X, 480); x.lineTo(X, 170); x.lineTo(X + per * d, 170); x.lineTo(X + per * d, 480); x.lineTo(X + per, 480); x.fillStyle = 'rgba(255,208,46,.28)'; x.fillRect(X, 170, per * d, 310) } x.strokeStyle = K.volt; x.lineWidth = per < 60 ? 5 : 9; x.stroke(); x.restore()
    T(x, '开', 70, 184, 36, K.silk, 'right'); T(x, '关', 70, 492, 36, K.silk, 'right')
    fade(x, s.on(3, 0.8), () => { const y = 480 - 310 * d; path(x, [90, y, 790, y], K.silk, 7, [4, 16]) }); if (s.i === 3) fade(x, s.on(3, 0.8), () => T(x, '虚线：眼睛看到的平均亮度', 440, 566, 34))
    fade(x, s.on(4), () => T(x, '占空比 ' + Math.round(d * 100) + '%', 440, 574, 50, K.silk, 'center', 'b', 700))
    if (s.i === 0) { const q = s.on(0, 2.6, 0.5); fade(x, q, () => T(x, '？', 1010, 330, 120, K.silk, 'center', 'd')) }
  },
}
export const pan = (x: CanvasRenderingContext2D, X: number, Y: number, kind: 'noodle' | 'egg', T0: number, burn: number) => { if (kind === 'noodle') { box(x, X - 74, Y - 60, 148, 96, 14, K.grey); box(x, X - 82, Y - 70, 164, 20, 8, K.silk); for (let k = 0; k < 3; k++) { const q = (T0 * 0.5 + k / 3) % 1; fade(x, 0.7 * (1 - q), () => disc(x, X - 30 + k * 30 + Math.sin(q * 6 + k) * 9, Y - 90 - q * 70, 9 + q * 13, K.silk)) } } else { box(x, X + 64, Y - 4, 110, 18, 8, K.ink); x.beginPath(); x.ellipse(X, Y + 6, 88, 28, 0, 0, 7); x.fillStyle = K.ink; x.fill(); x.beginPath(); x.ellipse(X, Y - 4, 58, 17, 0, 0, 7); x.fillStyle = burn > 0.5 ? '#4a342b' : K.silk; x.fill(); x.beginPath(); x.ellipse(X - 4, Y - 9, 20, 10, 0, 0, 7); x.fillStyle = burn > 0.5 ? '#2a1a14' : K.volt; x.fill(); if (burn > 0) for (let k = 0; k < 4; k++) { const q = (T0 * 0.6 + k / 4) % 1; fade(x, burn * 0.7 * (1 - q), () => disc(x, X + Math.sin(q * 5 + k) * 22, Y - 30 - q * 130, 13 + q * 26, '#3b2a30')) } } }
export const cook = (x: CanvasRenderingContext2D, X: number, Y: number, name: string, eyes: 'shut' | number, k = 1) => at(x, X, Y, k, () => { box(x, -56, 34, 112, 130, 24, K.silk); disc(x, 0, -10, 58, '#f3c7a5'); box(x, -46, -106, 92, 56, 20, K.silk); box(x, -52, -64, 104, 20, 6, K.silk); if (eyes === 'shut') { path(x, [-32, -10, -22, -4, -12, -10], K.ink, 6); path(x, [12, -10, 22, -4, 32, -10], K.ink, 6) } else { for (const e of [-22, 22]) { disc(x, e, -10, 14, '#fff'); disc(x, e + Math.cos(eyes) * 6, -10 + Math.sin(eyes) * 6, 7, K.ink) } } T(x, name, 0, 108, 27, K.ink, 'center', 'c') })
const clock = (x: CanvasRenderingContext2D, X: number, Y: number, r: number, p: number, hot = false) => { disc(x, X, Y, r, K.silk); x.beginPath(); x.moveTo(X, Y); x.arc(X, Y, r * 0.84, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cl(p, 0, 0.9999)); x.closePath(); x.fillStyle = hot ? K.volt : K.pink; x.fill(); disc(x, X, Y, r, null, hot ? K.volt : K.ink, 7) }
export const millis: Film = {
  id: 'millis', bg: '#9c2747', v: { h: 0, a: 0, b: 0 }, solved: { h: 3 }, poster: { i: 3, t: 3 },
  beats: [
    { say: '一个厨房，要同时煮面，还要煎蛋。' },
    { say: '第一位厨师叫 delay。他把面下了锅，然后闭上眼睛，数到一百八十。' },
    { say: '蛋糊了。因为他数数的时候，什么都看不见。' },
    { say: '第二位叫 millis。他从不闭眼，只是不停地抬头看钟。面到时间了吗？蛋到时间了吗？' },
    { say: '想按时翻蛋，又不耽误煮面，该请谁？', stop: { kind: 'choice', o: ['delay', 'millis'], a: 1, no: '他一闭眼，蛋就糊了。' } },
    { say: '写成代码，就是这一句：现在，减去上次，大于等于间隔。到点了就做，没到点就继续往下走。' },
    { say: '你来当 millis。看着两个计时器，哪个满了，就点哪个。', stop: { kind: 'tap', until: v => v.h >= 3, hint: '满了再点，点中 3 次', no: '还没到时间，再等等。', need: 3, targets: [{ x: 420, y: 300, r: 104, name: '面的计时器', ok: v => v.a >= 1, set: v => { v.a = 0; v.h++ } }, { x: 860, y: 300, r: 104, name: '蛋的计时器', ok: v => v.b >= 1, set: v => { v.b = 0; v.h++ } }] } },
    { say: '每件事记自己的时间，就能同时照看很多件事。' },
    { say: '以后每次想写 delay，先问自己：这段时间里，我能不能闭上眼睛？' },
  ],
  draw(x, s) {
    const code5 = s.during(5, 5) * s.on(5, 0, 0.5), game = s.during(6, 7) * s.on(6, 0, 0.5), v = s.v
    if (s.i >= 6) { v.a = Math.min(1.35, v.a + s.dt / 3.4); v.b = Math.min(1.35, v.b + s.dt / 2.1); if (s.i > 6) { if (v.a >= 1) v.a = 0; if (v.b >= 1) v.b = 0 } }
    fade(x, (1 - code5) * (1 - game), () => {
      box(x, 60, 508, 1160, 26, 6, K.ink); const burn = s.i === 2 ? 1 : s.i === 1 ? s.on(1, 4, 1.5) : 0
      pan(x, 330, 470, 'noodle', s.T, 0); pan(x, 880, 484, 'egg', s.T, burn)
      if (s.i === 1 || s.i === 2) { cook(x, 620, 350, 'delay', 'shut', pop(s.i === 1 ? s.on(1) : 1)); fade(x, s.on(1, 1.6), () => T(x, String(Math.min(180, Math.floor((s.i === 1 ? s.t : 9) * 22))), 620, 190, 62, K.silk, 'center', 'b', 700)) }
      if (s.i >= 3) { const e = [Math.PI, -Math.PI / 2, 0][Math.floor(s.T * 1.6) % 3]; cook(x, 620, 350, 'millis', e, pop(s.i === 3 ? s.on(3) : 1)); clock(x, 620, 160, 50, (s.T * 0.16) % 1); if (s.i === 8) T(x, 'delay(1000);', 1010, 210, 44, K.volt, 'center', 'c') }
    })
    fade(x, code5, () => { code(x, 'if (millis() - last >= 500)', 640, 250, 46); const W: [string, number, number][] = [['现在', 520, 1.4], ['上次', 734, 2.2], ['间隔', 944, 3.6]]; W.forEach(([t, X, d]) => fade(x, s.on(5, d), () => { path(x, [X - (t === '现在' ? 60 : 0), 296, X - (t === '现在' ? 60 : 0), 356], K.volt, 6); T(x, t, X - (t === '现在' ? 60 : 0), 408, 44, K.volt, 'center', 'd') })); fade(x, s.on(5, 5.4), () => T(x, '没到点？那就先去忙别的。', 640, 520, 38)) })
    fade(x, game, () => { ([['煮面', 420, v.a], ['煎蛋', 860, v.b]] as const).forEach(([t, X, p]) => { const hot = p >= 1; if (hot) glow(x, X, 300, 230, K.volt, 0.6 + 0.3 * Math.sin(s.T * 12)); clock(x, X, 300, 104, p, hot); T(x, t, X, 470, 42) }); for (let k = 0; k < 3; k++) disc(x, 600 + k * 40, 120, 13, k < v.h ? K.volt : null, K.volt, 5) })
  },
}
export const mosfet: Film = {
  id: 'mosfet', bg: '#343775', v: { g: 0 }, solved: { g: 3.3 }, poster: { i: 3, t: 5 },
  beats: [
    { say: '单片机的引脚，力气很小。最多二十毫安，刚够点亮一颗灯。' },
    { say: '可是一台小风扇，要两三百毫安。硬让引脚去带，芯片会受伤。' },
    { say: '所以我们请来一扇闸门：MOS 管。G 是把手，D 和 S 是水道的两头。' },
    { say: '给 G 一点电压，闸门就打开。大电流从电池出发，穿过风扇，再流回电池。' },
    { say: '推一推把手。拖动 G 的电压，看它几伏的时候打开。', stop: { kind: 'play', ctl: { key: 'g', label: 'G 的电压', min: 0, max: 5, step: 0.1, show: v => v.toFixed(1) + ' V' }, until: v => v.g >= 3.2, hint: '推到 3.3V 看看' } },
    { say: '风扇有独立的电池。还有哪根线，绝对不能忘？', stop: { kind: 'choice', o: ['电池正极接到引脚', '电池负极接到板子的 GND', '不用再接了'], a: 1, no: 'G 的电压是相对谁来说的？' } },
    { say: '两边的地必须连在一起。不然 G 的电压，就没有可以比较的零点。' },
    { say: '再给马达并一个二极管，接住它断电时反冲的高压。这套组合，能带动灯带、水泵和电磁锁。' },
  ],
  draw(x, s) {
    const m = s.m, g = s.i < 3 ? 0 : s.i === 4 ? s.v.g : s.i === 3 ? ease(s.on(3, 0.8, 1.2)) * 3.3 : s.i === 6 && s.t < 1.6 ? 0 : 3.3, op = ease((g - 1.3) / 1.9), main = s.on(2, 0, 0.7)
    m.a = (m.a ?? 0) + s.dt * op * 15; m.o = (m.o ?? 0) + s.dt * op * 300; m.s = (m.s ?? 0) + s.dt * 60
    fade(x, 1 - main, () => { chip(x, 330, 330, 260, 180, 'UNO', 5); const one = s.i === 0; wire(x, [460, 330, 820, 330], m.s, K.ink, 14, 1); if (one) led(x, 890, 320, 0.8, K.green, 1.3); else { fan(x, 940, 330, Math.sin(s.T * 9) * 0.06, 1.15); glow(x, 330, 330, 260, '#ff3d22', 0.35 + 0.3 * Math.sin(s.T * 8)); T(x, '250 mA！', 640, 280, 46, K.red, 'center', 'b', 700) } if (one) T(x, '20 mA', 640, 290, 46, K.volt, 'center', 'b', 700) })
    fade(x, main, () => {
      const Px = 800; wire(x, [1120, 190, 1120, 110, Px, 110, Px, 300], m.o, K.ink, 20, op); wire(x, [Px, 420, Px, 540, 1120, 540, 1120, 360], m.o, K.ink, 20, op); battery(x, 1120, 280, '6V', 0.86); fan(x, Px, 190, m.a, 0.86)
      box(x, Px - 54, 296, 108, 130, 12, K.silk); T(x, 'D', Px + 74, 322, 32, K.silk, 'left', 'b', 700); T(x, 'S', Px + 74, 420, 32, K.silk, 'left', 'b', 700); x.fillStyle = K.volt; if (op > 0.02) x.fillRect(Px - 24 * op, 296, 48 * op, 130); box(x, Px - 54, 344, 54 - 26 * op - 0, 36, 4, K.ink); box(x, Px + 26 * op, 344, 54 - 26 * op, 36, 4, K.ink)
      path(x, [Px - 54, 362, Px - 130, 362], K.grey, 13); disc(x, Px - 130, 362, 20, K.volt); T(x, 'G', Px - 130, 326, 32, K.silk, 'center', 'b', 700); chip(x, 250, 362, 240, 170, 'UNO', 5); path(x, [370, 362, Px - 150, 362], K.teal, 9); T(x, g.toFixed(1) + ' V', 510, 336, 40, K.teal, 'center', 'b', 700)
      const gnd = s.i < 6 ? (s.i === 5 ? 0 : 1) : s.on(6, 1.2, 0.6); if (gnd > 0) fade(x, gnd, () => { path(x, [250, 468, 250, 540, Px, 540], s.i === 6 ? K.volt : K.ink, s.i === 6 ? 18 : 14); T(x, 'GND', 500, 590, 34) }); if (s.i === 5) { path(x, [250, 468, 250, 540, 340, 540], K.ink, 14); T(x, '？', 420, 560, 70, K.volt, 'center', 'd') }
      fade(x, s.on(7, 0.5), () => { path(x, [Px, 90, Px - 130, 90, Px - 130, 286, Px, 286], K.grey, 7); x.beginPath(); x.moveTo(Px - 162, 214); x.lineTo(Px - 98, 214); x.lineTo(Px - 130, 164); x.closePath(); x.fillStyle = K.silk; x.fill(); path(x, [Px - 164, 160, Px - 96, 160], K.silk, 9); T(x, '续流二极管', Px - 180, 200, 34, K.silk, 'right') })
    })
  },
}
export { arrow, lamp, rnd }
