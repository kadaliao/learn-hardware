import { arrow, at, battery, box, bubble, chip, cl, code, disc, ease, face, fade, fan, glow, hue, K, lamp, led, lerp, mark, path, plot, pop, rec, T, waves, wire } from '../draw'
import type { Film, S } from '../types'
import { brain, plant } from './make'
import { board } from './radio'

type X = CanvasRenderingContext2D
const RED = '#c4281c', PALE = '#ff9a8c'

/** 顶上的章节条：走到第几章了 */
const bar = (x: X, s: S, ch: { i: number; name: string }[]) => {
  if (s.poster) return
  let k = 0; ch.forEach((c, n) => { if (s.i >= c.i) k = n }); const q = ease(s.on(ch[k].i, 0, 0.5))
  ch.forEach((_, n) => { box(x, 60 + n * 46, 40, 36, 12, 6, n < k ? K.volt : n === k ? K.volt : '#ffffff40') }); T(x, ch[k].name, 60 + ch.length * 46 + 14 - (1 - q) * 20, 57, 32, K.silk, 'left', 'd')
}
/** 工单：这一章要去工作台做的事 */
const todo = (x: X, s: S, title: string, rows: [string, string, string][]) => {
  const h = 130 + rows.length * 70, y0 = 330 - h / 2; at(x, 640, y0, 1, () => { box(x, -360, 12, 740, h, 12, '#00000040'); box(x, -370, 0, 740, h, 12, K.silk); box(x, -70, -22, 140, 44, 8, K.grey, K.ink, 5); T(x, title, 0, 78, 46, K.ink, 'center', 'd'); rows.forEach(([a, b, c], k) => fade(x, s.on(s.i, 0.6 + k * 0.45), () => { const y = 140 + k * 70; T(x, a, -80, y, 36, K.ink, 'right', 'b', 600); path(x, [-54, y - 12, 54, y - 12], c, 12); T(x, b, 80, y, 36, K.ink, 'left', 'b', 600) })) })
}
const lines = (x: X, L: string[], X0: number, Y: number, w: number, hot: number, size = 32) => { box(x, X0, Y, w, L.length * size * 1.75 + 36, 12, '#0f1130', K.silk, 4); L.forEach((q, k) => { const y = Y + 22 + size * 1.2 + k * size * 1.75; if (k === hot) box(x, X0 + 10, y - size * 1.12, w - 20, size * 1.62, 6, '#3a3d78'); T(x, q, X0 + 28, y, size, k === hot ? K.volt : K.silk, 'left', 'c') }) }
const oled = (x: X, X0: number, Y: number, k: number, f: (() => void) | null) => at(x, X0, Y, k, () => { box(x, -150, -100, 300, 200, 14, '#1c4f9c', K.ink, 6); box(x, -130, -70, 260, 150, 6, '#05060f'); for (let i = 0; i < 4; i++) disc(x, -45 + i * 30, -86, 7, K.copper); if (f) { x.save(); x.beginPath(); x.rect(-130, -70, 260, 150); x.clip(); f(); x.restore() } })
const uno = (x: X, X0: number, Y: number, k: number, mood: 'on' | 'off' | 'dizzy' | 'wow' = 'on') => at(x, X0, Y, k, () => { box(x, -190, -120, 380, 240, 18, '#0a7f88', K.ink, 7); box(x, -214, -86, 70, 66, 6, K.grey, K.ink, 5); box(x, -120, -112, 290, 22, 4, K.ink); box(x, -80, 90, 250, 22, 4, K.ink); for (let i = 0; i < 13; i++) disc(x, -108 + i * 22, -101, 4.5, K.volt); for (let i = 0; i < 11; i++) disc(x, -68 + i * 22, 101, 4.5, K.volt); face(x, 10, -6, mood, 0.95); T(x, 'UNO', 136, 66, 30, K.silk, 'center', 'b', 700) })
const cards = (x: X, s: S, L: string[], at0: number, gap: number, icon: (k: number) => void, q?: number) => L.forEach((n, k) => { const w = 1080 / L.length, X0 = 100 + w * (k + 0.5); at(x, X0, 310, q ?? pop(s.on(s.i, at0 + k * gap)), () => { box(x, -w / 2 + 16, -150, w - 32, 310, 18, K.silk, K.ink, 6); icon(k); T(x, n, 0, 122, 46, K.ink, 'center', 'd') }) })

/** 三只脚的温湿度模块 */
const dht = (x: X, X0: number, Y: number, k: number) => at(x, X0, Y, k, () => { for (const p of [-45, 0, 45]) path(x, [p, 100, p, 150], K.grey, 9); box(x, -80, -120, 160, 220, 14, K.silk, K.ink, 6); for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) box(x, -58 + c * 31, -96 + r * 34, 22, 22, 4, '#b9b3ad') })

/* ————— 跟着做：桌面气象站 ————— */
const CH1 = [{ i: 0, name: '先想清楚' }, { i: 3, name: '接传感器' }, { i: 6, name: '接屏幕' }, { i: 10, name: '读懂代码' }, { i: 14, name: '变成你的' }]
const weather = (x: X, t: number, h: number) => { T(x, t.toFixed(1) + '°', -112, 0, 62, K.volt, 'left', 'b', 700); T(x, Math.round(h) + '%', -112, 58, 44, '#8fd3ff', 'left', 'b', 700); x.beginPath(); x.moveTo(82, -46); x.quadraticCurveTo(112, 4, 82, 12); x.quadraticCurveTo(52, 4, 82, -46); x.fillStyle = '#8fd3ff'; x.fill() }
export const station: Film = {
  id: 'station', bg: '#0b5666', v: {}, chapters: CH1, poster: { i: 0, t: 6 },
  beats: [
    { say: '今天，做一个摆在桌上的气象站。一个传感器，一块屏幕，它会一直替你看着屋里的冷暖。' },
    { say: '先把它拆成三件事：读到数字，显示出来，过一会儿再来一遍。每件事，都单独做通。' },
    { say: '这几件事里，先做哪一件？', stop: { kind: 'choice', o: ['先画一个漂亮的外壳', '先读到传感器的数字', '先学会画图标'], a: 1, no: '要是没有数字，它又能显示什么呢？' } },
    { say: '传感器有三只脚：电源，地，数据。先接电源和地，信号线留到最后。这是一个好习惯。' },
    { say: '数据线，插在四号脚。换成别的也行，只要代码里跟着改。' },
    { say: '现在，去工作台，把这三根线接好，再回来。', stop: { kind: 'bench', lab: 'station', to: 1, name: '接好传感器的三根线' } },
    { say: '接好了。先别急着往下走，在心里过一遍：电从哪里来，又回到哪里去。' },
    { say: '屏幕有四只脚。两根管电，两根管信号。在 UNO 上，数据走 A4，时钟走 A5。' },
    { say: '要是把数据和时钟接反了，会怎样？', stop: { kind: 'choice', o: ['屏幕会烧坏', '屏幕一片漆黑，但是不会坏', '字会倒过来'], a: 1, no: '这两根线上，都只是很小的信号。' } },
    { say: '黑着，但没有坏，换过来就好。去把屏幕接上，然后通电，看它亮起来。', stop: { kind: 'bench', lab: 'station', to: 3, name: '接上屏幕，通电，让它亮起来' } },
    { say: '它亮了！现在，来看看代码。开头这几行，是在请帮手：一个会读传感器，一个会管屏幕。' },
    { say: '循环里面，只有四步：量一次，擦掉旧的，写上新的，亮出来。带屏幕的作品，几乎都是这四步。' },
    { say: '要是忘了擦掉旧的，会怎样？', stop: { kind: 'choice', o: ['新旧数字叠在一起', '屏幕会变暗', '什么都不会变'], a: 0, no: '屏幕很听话，你没让它擦，它就一直留着。' } },
    { say: '数字会叠成一团，谁也认不出来。再去工作台，给传感器哈一口气，看湿度往上爬。', stop: { kind: 'bench', lab: 'station', to: 4, name: '把湿度调到 85% 以上，看屏幕跟着变' } },
    { say: '有一天，屏幕上可能会冒出一个 N A N。不是天气坏了，是没有读到数。先查线，再查型号。' },
    { say: '接下来，把它变成你的。太热了，就亮一颗红灯。太干了，就画一张口渴的脸。' },
    { say: '搬到真桌子上的时候，让传感器离板子远一点。板子自己会发热，会把温度带高两三度。' },
    { say: '你的第一件作品，做好了。把它摆在桌上，每天看它一眼。' },
  ],
  draw(x, s) {
    const temp = 26.5 + 0.3 * Math.sin(s.T * 0.7)
    const desk = (screen: (() => void) | null, w1: number, w2: number, mood: 'on' | 'off' | 'wow' = 'on') => { if (w1 > 0) fade(x, w1, () => { wire(x, [250, 330, 250, 470, 440, 470], s.T * 70, K.volt, 14, 1); path(x, [225, 330, 225, 500, 440, 500], K.red, 11); path(x, [275, 330, 275, 440, 440, 440], K.ink, 11) }); if (w2 > 0) fade(x, w2, () => { for (const [k, c] of [[0, K.red], [1, K.ink], [2, K.teal], [3, K.volt]] as const) path(x, [820, 420 + k * 24, 1040 - k * 18, 420 + k * 24, 1040 - k * 18, 330], c, 11) }); dht(x, 250, 220, 0.95); uno(x, 630, 440, 0.98, mood); oled(x, 1010, 230, 1.15, screen) }
    if (s.i === 0 || s.i === 17) { if (s.i === 17) for (let k = 0; k < 16; k++) { const u = (s.T * 0.24 + k / 16) % 1; fade(x, 1 - u, () => box(x, (k * 97) % 1240, 90 + u * 480, 15, 22, 3, [K.volt, K.red, K.teal, K.green][k % 4])) } desk(() => weather(x, temp, 55), 1, 1, s.i === 17 ? 'wow' : 'on') }
    else if (s.i === 1 || s.i === 2) { cards(x, s, ['读到数字', '显示出来', '再来一遍'], 2.2, 1.3, k => { if (k === 0) dht(x, 0, -46, 0.62); if (k === 1) oled(x, 0, -30, 0.72, () => T(x, '26.5°', 0, 28, 70, K.volt, 'center', 'b', 700)); if (k === 2) { const a = s.T * 2; x.beginPath(); x.arc(0, -30, 62, a, a + 5); x.strokeStyle = K.ink; x.lineWidth = 15; x.lineCap = 'round'; x.stroke(); const e = a + 5; disc(x, 62 * Math.cos(e), -30 + 62 * Math.sin(e), 17, RED) } }, s.i === 2 ? 1 : undefined); if (s.i === 2) T(x, '先做哪一件？', 640, 550, 50, K.volt, 'center', 'd') }
    else if (s.i === 3) { dht(x, 330, 270, 1.4); ([['电源', K.red, 2], ['地', K.ink, 2.7], ['数据', K.volt, 4.4]] as const).forEach(([n, c, d], k) => { const q = ease(s.on(3, d, 0.7)), X0 = [267, 330, 393][k]; if (q > 0) { path(x, [X0, 470, X0, 560 - k * 26, lerp(X0, 760, q), 560 - k * 26], c, 15); fade(x, q, () => { box(x, 790, 190 + k * 110, 320, 84, 12, c, K.ink, 5); T(x, `${k + 1}  ${n}`, 950, 247 + k * 110, 48, c === K.ink ? K.silk : K.ink, 'center', 'b', 700) }) } }) }
    else if (s.i === 4) { uno(x, 360, 330, 1.4); disc(x, 360 + 1.4 * (-108 + 22 * 9), 330 - 141, 24, null, K.volt, 8); T(x, '4', 360 + 1.4 * 90, 140, 56, K.volt, 'center', 'b', 700); lines(x, ['#include <DHT.h>', 'DHT dht(4, DHT22);'], 690, 230, 520, 1, 36); arrow(x, 860, 480, 860, 400, K.volt, 9); T(x, '线插哪，这里就写哪', 900, 536, 40, K.volt, 'center', 'd') }
    else if (s.i === 5) todo(x, s, '第一张工单', [['传感器 ＋', '5V', K.red], ['传感器 −', 'GND', K.ink], ['数据', '4', '#d9a800']])
    else if (s.i === 6) { dht(x, 1000, 250, 1.25); uno(x, 330, 330, 1.25); const P = [566, 240, 740, 240, 740, 490, 944, 490, 944, 430], Q = [1056, 430, 1056, 546, 480, 546, 480, 480]; wire(x, P, s.T * 130, K.red, 20, 1); wire(x, Q, s.T * 130, K.ink, 20, 1); T(x, '出发', 660, 214, 42, K.volt, 'center', 'd'); T(x, '回家', 780, 594, 42, K.volt, 'center', 'd') }
    else if (s.i === 7 || s.i === 8) { const bad = s.i === 8; oled(x, 330, 280, 1.45, null); ([['GND', 'GND', K.ink], ['VCC', '5V', K.red], ['SCL', bad ? 'A4' : 'A5', K.volt], ['SDA', bad ? 'A5' : 'A4', K.teal]] as const).forEach(([a, b, c], k) => fade(x, bad ? 1 : s.on(7, [1.8, 1.8, 5.6, 4.2][k]), () => { const y = 170 + k * 104; box(x, 650, y - 40, 170, 76, 10, K.silk, K.ink, 5); T(x, a, 735, y + 12, 40, K.ink, 'center', 'c'); path(x, [830, y, 960, y], c, 14); box(x, 970, y - 40, 170, 76, 10, c, K.ink, 5); T(x, b, 1055, y + 12, 40, c === K.ink || c === K.red ? K.silk : K.ink, 'center', 'c') })); T(x, bad ? '接反了，会怎样？' : '四只脚', 330, 540, 44, K.volt, 'center', 'd') }
    else if (s.i === 9) todo(x, s, '第二张工单', [['VCC、GND', '5V、GND', K.red], ['SCL（时钟）', 'A5', '#d9a800'], ['SDA（数据）', 'A4', K.teal], ['然后', '通电', K.green]])
    else if (s.i === 10) { lines(x, ['#include <DHT.h>', '#include <Adafruit_SSD1306.h>', '', 'DHT dht(4, DHT22);', 'Adafruit_SSD1306 display(…);'], 90, 150, 690, s.t < s.d * 0.62 ? -1 : s.t < s.d * 0.8 ? 3 : 4, 32); at(x, 960, 250, pop(s.on(10, s.d * 0.62)), () => dht(x, 0, 0, 0.9)); at(x, 1120, 430, pop(s.on(10, s.d * 0.8)), () => oled(x, 0, 0, 0.62, () => weather(x, temp, 55))) }
    else if (s.i === 11) { const N = ['量一次', '擦掉旧的', '写上新的', '亮出来'], k = s.t < 1.8 ? -1 : s.t < 6.5 ? Math.min(3, Math.floor((s.t - 1.8) / 1.15)) : Math.floor(s.T * 1.6) % 4; lines(x, ['float t = dht.readTemperature();', 'display.clearDisplay();', 'display.print(t);', 'display.display();'], 80, 160, 720, k, 32); N.forEach((n, i) => { const y = 200 + i * 56; if (k === i) T(x, n, 830, y + 10, 46, K.volt, 'left', 'd') }); oled(x, 1030, 494, 0.85, () => { if (k !== 1) T(x, k === 0 ? '26.4°' : '26.5°', 0, 26, 74, K.volt, 'center', 'b', 700) }) }
    else if (s.i === 12) { lines(x, ['float t = dht.readTemperature();', 'display.clearDisplay();', 'display.print(t);', 'display.display();'], 80, 180, 720, -1, 32); path(x, [100, 296, 520, 296], K.red, 9); oled(x, 1020, 310, 1.1, null); T(x, '？', 1020, 360, 130, K.volt, 'center', 'd') }
    else if (s.i === 13) { const a = s.t < 3.4; if (a) oled(x, 640, 320, 2, () => { for (let k = 0; k < Math.min(6, 1 + s.t * 2); k++) T(x, (26.1 + k * 0.7).toFixed(1) + '°', 0, 28, 78, K.volt, 'center', 'b', 700) }); else { const h = lerp(55, 92, ease((s.t - 4.4) / 2.4)); dht(x, 380, 300, 1.35); disc(x, 110, 300, 80, '#f3c7a5'); disc(x, 140, 284, 9, K.ink); x.beginPath(); x.ellipse(176, 326, 12, 17, 0, 0, 7); x.fillStyle = K.ink; x.fill(); waves(x, 170, 326, s.T * 0.7, 120, -0.5, 0.5, '#d9f3ff', 3, 11); oled(x, 900, 300, 1.6, () => weather(x, temp, h)) } }
    else if (s.i === 14) { oled(x, 340, 300, 1.6, () => T(x, 'nan', 0, 34, 100, PALE, 'center', 'c')); (['先查线', '再查引脚号', '最后查型号'] as const).forEach((n, k) => fade(x, s.on(14, 5 + k * 0.7), () => { disc(x, 730, 200 + k * 120, 32, K.volt, K.ink, 5); T(x, String(k + 1), 730, 215 + k * 120, 42, K.ink, 'center', 'b', 700); T(x, n, 790, 216 + k * 120, 46, K.silk, 'left', 'b', 600) })) }
    else if (s.i === 15) { const q = s.on(15, 2.6), r = s.on(15, 5); fade(x, q, () => { led(x, 330, 260, 0.6 + 0.4 * Math.sin(s.T * 5), K.red, 1.5); T(x, '31.0°  太热了', 330, 530, 46, PALE, 'center', 'b', 700) }); fade(x, r, () => { oled(x, 900, 270, 1.35, () => { face(x, 0, -16, 'dizzy', 0.8); path(x, [6, 36, 6, 64], '#ff8fa0', 22) }); T(x, '22%  好渴', 900, 530, 46, '#8fd3ff', 'center', 'b', 700) }); if (q < 0.1) T(x, '变成你的', 640, 350, 90, K.volt, 'center', 'd') }
    else if (s.i === 16) { const far = ease((s.t - 3) / 1.8), X0 = lerp(560, 1010, far); uno(x, 300, 330, 1.2); glow(x, 300, 330, 380, '#ff5a45', 0.55); dht(x, X0, 290, 1.1); T(x, (29.2 - 2.7 * far).toFixed(1) + '°', X0, 534, 62, far > 0.6 ? K.green : PALE, 'center', 'b', 700); path(x, [530, 574, X0, 574], K.silk, 7, [4, 16]); mark(x, 1150, 180, true, far) }
    bar(x, s, CH1)
  },
}

/* ————— 跟着做：会浇水的花盆 ————— */
const CH2 = [{ i: 0, name: '请一个管家' }, { i: 3, name: '摸一摸土' }, { i: 8, name: '接上水泵' }, { i: 11, name: '学会看脸色' }, { i: 14, name: '放心出门' }]
const fork = (x: X, X0: number, Y: number, k: number, rust = 0) => at(x, X0, Y, k, () => { box(x, -40, -110, 80, 70, 8, K.ink); for (const e of [-24, 24]) { box(x, e - 11, -44, 22, 150, 4, rust ? '#8a4a22' : K.grey); if (rust) for (let i = 0; i < 5; i++) disc(x, e + (i % 2 ? 6 : -5), -20 + i * 26, 7, '#5e2e12') } })
const probe = (x: X, X0: number, Y: number, k: number) => at(x, X0, Y, k, () => { x.beginPath(); x.moveTo(-34, -110); x.lineTo(34, -110); x.lineTo(34, 80); x.lineTo(0, 118); x.lineTo(-34, 80); x.closePath(); x.fillStyle = '#26305e'; x.fill(); x.strokeStyle = K.silk; x.lineWidth = 5; x.stroke(); box(x, -20, -100, 40, 34, 4, K.ink); path(x, [-18, -44, -18, 66], '#4a5796', 6); path(x, [18, -44, 18, 66], '#4a5796', 6) })
const bucket = (x: X, X0: number, Y: number, k: number, q: number) => at(x, X0, Y, k, () => { const p = () => { x.beginPath(); x.moveTo(-80, -80); x.lineTo(80, -80); x.lineTo(62, 90); x.lineTo(-62, 90); x.closePath() }; p(); x.fillStyle = '#17345c'; x.fill(); x.save(); x.clip(); box(x, -90, 90 - 160 * q, 180, 200, 0, K.blue); x.restore(); p(); x.strokeStyle = K.silk; x.lineWidth = 6; x.lineJoin = 'round'; x.stroke() })
export const garden: Film = {
  id: 'garden', bg: '#2c6330', v: { w: 0 }, solved: { w: 100 }, chapters: CH2, poster: { i: 13, t: 4 },
  beats: [
    { say: '要出门一个星期，花怎么办？我们来给它，请一个管家。' },
    { say: '管家只做三件事：摸一摸土，想一想，再决定，要不要打开水泵。' },
    { say: '买传感器的时候要小心。两根金属叉子的那种，插在湿土里，几个星期就锈光了。要选电容式的，它的铜片包在里面。' },
    { say: '它说出来的，是电压。土越湿，电压反而越低，跟你想的正好相反。' },
    { say: '你来加水。一直加到湿透，看看它的读数，掉到了多少。', stop: { kind: 'play', ctl: { key: 'w', label: '往土里加水', min: 0, max: 100, step: 1, show: v => v + '%' }, until: v => v.w >= 96, hint: '拖到最右边，记住那个数' } },
    { say: '干的时候三千六，湿透了一千六。把这两头记下来，中间这一段，就是从零到一百。这叫标定。' },
    { say: '每个传感器，每一盆土，都不一样。所以这两个数，一定要用自己的花盆量出来。' },
    { say: '去工作台，把传感器接上。它的信号，接在三十四号脚。', stop: { kind: 'bench', lab: 'plant', to: 1, name: '接好土壤传感器' } },
    { say: '水泵吃的电，比芯片给得出的多得多。所以中间要站一个 MOS 管，水泵自己吃电池。' },
    { say: '这一步有六根线。漏掉哪一根，最难发现？', stop: { kind: 'choice', o: ['水泵的正极', '电池负极和板子的地', '信号线'], a: 1, no: '漏了它，你用万用表一量就知道了。' } },
    { say: '是共地。少了它，MOS 管就不知道零在哪里，水泵时转时不转。去把水泵接好吧。', stop: { kind: 'bench', lab: 'plant', to: 2, name: '接好水泵、电池和 MOS 管' } },
    { say: '现在它会浇水了，可是还不够聪明。只用一条线，水泵会在边上，开开关关抖个不停。' },
    { say: '所以要用两条线。低于三十才开，高过六十才关。去通电，看它自己照顾花。', stop: { kind: 'bench', lab: 'plant', to: 3, name: '通电，等它自己浇完一轮' } },
    { say: '看着土慢慢变湿，水泵自己停下，是不是很安心？可是还差最后一步，也是最重要的一步。' },
    { say: '要是传感器掉了线，它会以为土一直是干的。哪一道保险，能防止淹了房间？', stop: { kind: 'choice', o: ['水泵一次最多只开几秒', '换一个更大的水桶', '多插几个花盆'], a: 0, no: '那样漏出来的水，只会更多。' } },
    { say: '一次最多几秒，浇完就歇一会儿。水桶也别太大，就算全漏了，也不过是一杯水。' },
    { say: '水和电要分开放。板子在上面，水在下面。水管的出口，要高过水面，不然水会自己流个不停。' },
    { say: '先在家里，看着它跑三天，再放心出门。你的花，会好好地等你回来。' },
  ],
  draw(x, s) {
    const m = s.m
    const sys = (wet: number, on: boolean, a = 1) => { bucket(x, 170, 440, 1, 0.75); if (a) path(x, [170, 400, 170, 200, 400, 200, 400, 250], K.teal, 15); plant(x, 450, 420, 1.1, wet, s.T); probe(x, 530, 340, 0.62); path(x, [530, 272, 530, 190, 760, 190, 760, 250], K.volt, 10); board(x, 850, 330, 1.05, 'on'); box(x, 1020, 250, 110, 100, 10, K.grey, K.ink, 5); T(x, 'MOS', 1075, 314, 36, K.ink, 'center', 'b', 700); path(x, [955, 300, 1020, 300], K.volt, 10); path(x, [1075, 350, 1075, 500, 1140, 500], K.ink, 10); battery(x, 1170, 460, '6V', 0.7); if (on) for (let k = 0; k < 5; k++) { const q = (s.T * 2 + k / 5) % 1; disc(x, 400, 256 + q * 90, 9, K.blue) } }
    if (s.i === 0) { plant(x, 400, 380, 1.4, 1 - 0.85 * cl(s.t / 4), s.T); at(x, 930, 340, 1, () => { box(x, -110, -120, 220, 240, 24, K.orange, K.ink, 7); box(x, -44, -160, 88, 48, 14, null, K.ink, 14); for (const e of [-70, 70]) disc(x, e, 132, 17, K.ink); T(x, '7 天', 0, 20, 66, K.ink, 'center', 'd') }) }
    else if (s.i === 1) cards(x, s, ['摸一摸土', '想一想', '打开水泵'], 1.6, 1.1, k => { if (k === 0) { box(x, -90, 0, 180, 70, 12, '#7a4a2a'); probe(x, 0, -30, 0.72) } if (k === 1) { chip(x, 0, -30, 150, 110, '', 4); face(x, 0, -36, 'on', 0.7) } if (k === 2) { m.a = (m.a ?? 0) + s.dt * 6; fan(x, 0, -30, m.a, 0.72, K.blue) } })
    else if (s.i === 2) { const r = s.on(2, 3.2, 1.2), b = s.on(2, s.d * 0.62); box(x, 110, 400, 1060, 160, 18, '#6b4022'); fork(x, 380, 360, 1.35, 0); fade(x, r, () => fork(x, 380, 360, 1.35, 1)); if (r > 0.5) mark(x, 500, 180, false, 1); T(x, '几周就锈', 200, 260, 42, r > 0.5 ? K.volt : K.silk, 'center', 'd'); fade(x, 0.3 + 0.7 * b, () => { probe(x, 880, 350, 1.35); if (b > 0.5) mark(x, 1000, 180, true, 1); T(x, '电容式', 1110, 300, 46, K.volt, 'center', 'd') }) }
    else if (s.i >= 3 && s.i <= 5) { const w = s.i === 4 ? s.v.w : s.i === 3 ? 50 - 50 * Math.cos(s.T * 0.8) : 100, raw = Math.round(3600 - 19.9 * w); box(x, 90, 350, 460, 210, 18, w > 50 ? '#4a2c18' : '#8a5a34'); box(x, 90, 560 - 2.1 * w, 460, 2.1 * w, 14, 'rgba(111,164,255,.45)'); probe(x, 320, 330, 1.45); if (s.i === 4) for (let k = 0; k < 4; k++) { const u = (s.T * 1.2 + k / 4) % 1; if (w < 96) disc(x, 170 + k * 14, 130 + u * 210, 9, K.blue) } if (s.i < 5) { T(x, '湿度 ' + Math.round(w) + '%', 880, 210, 50, '#a9d0ff', 'center', 'b', 600); T(x, String(raw), 880, 370, 150, K.volt, 'center', 'b', 700); T(x, '读数', 880, 440, 42); arrow(x, 1130, 210, 1130, 410, K.volt, 12) } else { path(x, [680, 330, 1160, 330], K.silk, 14); for (const [X0, a, b, d] of [[680, '3600', '干 = 0', 0.4], [1160, '1610', '湿 = 100', 2.2]] as const) at(x, X0, 330, pop(s.on(5, d)), () => { disc(x, 0, 0, 24, K.volt, K.ink, 6); T(x, a, 0, -56, 60, K.volt, 'center', 'b', 700); T(x, b, 0, 78, 38) }); const u = 0.5 + 0.5 * Math.sin(s.T * 1.2); if (s.t > 4) { disc(x, lerp(680, 1160, u), 330, 17, K.teal, K.ink, 5) } T(x, 'map(raw, 3600, 1610, 0, 100)', 920, 520, 30, K.silk, 'center', 'c') } }
    else if (s.i === 6) { for (const [X0, a, b, w] of [[270, '3600', '1610', 0.9], [650, '3380', '1450', 0.5], [1030, '3710', '1890', 0.75]] as const) { plant(x, X0, 360, 0.95, w, s.T + X0); T(x, a + '  ' + b, X0, 540, 44, K.volt, 'center', 'b', 700) } }
    else if (s.i === 7) todo(x, s, '第一张工单', [['传感器 VCC', '3V3', K.red], ['传感器 GND', 'GND', K.ink], ['信号 AO', '34', '#d9a800']])
    else if (s.i === 8) { chip(x, 210, 300, 210, 150, 'ESP32', 5); T(x, '20 mA', 210, 470, 50, K.volt, 'center', 'b', 700); arrow(x, 340, 300, 440, 300, K.volt, 9); box(x, 460, 220, 170, 160, 14, K.grey, K.ink, 6); T(x, 'MOS', 545, 318, 50, K.ink, 'center', 'b', 700); m.a = (m.a ?? 0) + s.dt * 8; wire(x, [640, 300, 780, 300], s.T * 240, K.ink, 28, 1, 34); fan(x, 900, 300, m.a, 1.1, K.blue); T(x, '300 mA', 900, 490, 50, PALE, 'center', 'b', 700); battery(x, 1150, 310, '6V', 1); path(x, [1090, 300, 1020, 300], K.red, 14) }
    else if (s.i === 9) { sys(0.4, false); T(x, '六根线，漏掉哪一根？', 640, 130, 48, K.volt, 'center', 'd') }
    else if (s.i === 10) todo(x, s, '第二张工单', [['26', '栅极电阻', '#d9a800'], ['水泵', 'MOS 管和电池', K.blue], ['电池 −', '板子的 GND', K.green]])
    else if (s.i === 11 || s.i === 12) {
      const two = s.i === 12, lo = two ? 30 : 45, hi = two ? 60 : 45; m.w ??= 48; m.on ??= 0; if (m.two !== two) { m.two = two; m.q = []; m.w = 48; m.on = 0 } const read = m.w + 1.4 * Math.sin(s.T * 29); if (read < lo) m.on = 1; else if (read > hi) m.on = 0; m.w += s.dt * (m.on ? 14 : -11); const q = rec(m, 'q', read, s.dt, 260), Y = (v: number) => 500 - ((v - 10) / 70) * 380; box(x, 80, 120, 720, 400, 14, '#143018', K.silk, 4); if (two) { path(x, [90, Y(60), 790, Y(60)], K.teal, 7, [4, 14]); path(x, [90, Y(30), 790, Y(30)], K.orange, 7, [4, 14]); T(x, '60 以上才关', 110, Y(60) - 16, 34, K.teal, 'left', 'b', 600); T(x, '30 以下才开', 110, Y(30) + 42, 34, K.orange, 'left', 'b', 600) } else path(x, [90, Y(45), 790, Y(45)], K.orange, 7, [4, 14]); plot(x, q, 90, 120, 700, 380, 10, 80, K.volt, 7, 260)
      const sh = !two ? Math.sin(s.T * 70) * 4 : 0; plant(x, 1030 + sh, 370, 1.25, cl(m.w / 70), s.T); if (m.on) for (let k = 0; k < 5; k++) { const u = (s.T * 2 + k / 5) % 1; disc(x, 900, 150 + u * 150, 10, K.blue) } T(x, m.on ? '正在浇' : '停下了', 1030, 584, 50, m.on ? '#a9d0ff' : K.silk, 'center', 'd')
    }
    else if (s.i === 13) sys(0.95, false)
    else if (s.i === 14) { m.fl = cl((m.fl ?? 0) + s.dt * 0.1); sys(0.9, true); mark(x, 640, 190, false, 0.8); x.fillStyle = 'rgba(111,164,255,.7)'; const h = 40 + m.fl * 110; x.beginPath(); x.moveTo(0, 720); for (let k = 0; k <= 64; k++) x.lineTo(k * 20, 600 - h + Math.sin(k / 3 + s.T * 3) * 6); x.lineTo(1280, 720); x.closePath(); x.fill(); bubble(x, 850, 118, '还是很干！', 0, 36) }
    else if (s.i === 15) { const u = s.T % 4, on = u < 1.3; disc(x, 380, 310, 150, K.silk, K.ink, 10); const f = on ? u / 1.3 : (u - 1.3) / 2.7; x.beginPath(); x.moveTo(380, 310); x.arc(380, 310, 130, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cl(f, 0, 0.999)); x.closePath(); x.fillStyle = on ? K.blue : '#d8d0c9'; x.fill(); T(x, on ? '浇几秒' : '歇一会儿', 380, 540, 50, on ? '#a9d0ff' : K.silk, 'center', 'd'); bucket(x, 920, 320, 1.6, 0.35); T(x, '一杯水就够', 920, 540, 50, K.volt, 'center', 'd') }
    else if (s.i === 16) { box(x, 700, 210, 460, 22, 6, K.copper); board(x, 930, 130, 0.42); T(x, '电', 1110, 180, 60, K.volt, 'center', 'd'); bucket(x, 330, 430, 1.35, 0.6); T(x, '水', 380, 512, 48, K.ink, 'center', 'd'); path(x, [330, 470, 330, 240, 560, 240, 560, 290], K.teal, 17); path(x, [170, 406, 820, 406], K.volt, 6, [4, 16]); T(x, '水面', 880, 420, 38, K.volt, 'left', 'b', 600); arrow(x, 640, 396, 640, 300, K.volt, 9); T(x, '出口要更高', 680, 344, 40, K.silk, 'left', 'd') }
    else { plant(x, 640, 420, 1.25, 1, s.T); (['第 1 天', '第 2 天', '第 3 天'] as const).forEach((n, k) => at(x, 230, 190 + k * 130, pop(s.on(17, 0.4 + k * 0.7)), () => { box(x, -120, -48, 240, 96, 12, K.silk, K.ink, 5); T(x, n, -22, 15, 40, K.ink, 'center', 'b', 600); mark(x, 82, 0, true, 0.6) })); at(x, 1060, 330, pop(s.on(17, 3.4)), () => { box(x, -100, -110, 200, 220, 22, K.orange, K.ink, 7); box(x, -40, -146, 80, 44, 14, null, K.ink, 13); T(x, '出发', 0, 20, 58, K.ink, 'center', 'd') }) }
    bar(x, s, CH2)
  },
}

/* ————— 跟着做：桌面 AI 小搭子 ————— */
const CH3 = [{ i: 0, name: '拆开看看' }, { i: 3, name: '脸和心情' }, { i: 5, name: '耳朵' }, { i: 8, name: '一句话的旅行' }, { i: 12, name: '守住底线' }]
/** 小搭子：屏幕是脸，一圈彩灯是心情，头顶的按键是耳朵 */
const buddy = (x: X, X0: number, Y: number, k: number, o: { mood?: 'on' | 'off' | 'dizzy' | 'wow'; c?: string | null; btn?: boolean; txt?: string; ring?: number }) => at(x, X0, Y, k, () => {
  if (o.c) glow(x, 0, 0, 330, o.c, 0.55); box(x, -170, -150, 340, 300, 60, '#e9e4f5', K.ink, 9); box(x, -120, -100, 240, 150, 16, '#05060f', K.ink, 5); if (o.txt) T(x, o.txt, 0, -8, 40, '#8fd3ff', 'center', 'b', 600); else face(x, 0, -34, o.mood ?? 'on', 1)
  for (let i = 0; i < 8; i++) { const on = i < (o.ring ?? 8) * 1 && o.c; box(x, -124 + i * 32, 80, 24, 24, 5, on ? o.c! : '#6b6786', K.ink, 3) } box(x, -34, o.btn ? -166 : -178, 68, 26, 10, K.red, K.ink, 5); path(x, [-90, 150, -90, 178], K.ink, 18); path(x, [90, 150, 90, 178], K.ink, 18)
})
const letter = (x: X, X0: number, Y: number, k: number, c: string = K.silk) => at(x, X0, Y, k, () => { box(x, -62, -42, 124, 84, 8, c, K.ink, 5); path(x, [-56, -36, 0, 10, 56, -36], K.ink, 5) })
export const pal: Film = {
  id: 'pal', bg: '#552a80', v: { a: 0 }, solved: { a: 1 }, chapters: CH3, poster: { i: 8, t: 4 },
  beats: [
    { say: '桌上放一个小东西。你跟它说一句话，它想一想，亮起一片光，再回你一句。' },
    { say: '拆开来看，它有四个部分：一张脸，一份心情，一只耳朵，还有一个大脑。' },
    { say: '这四个部分里，哪一个，不在你的桌子上？', stop: { kind: 'tap', until: v => v.a === 1, hint: '有一个，住在很远的地方', no: '它就在桌上，你摸得到。', targets: ['脸', '心情', '耳朵', '大脑'].map((n, k) => ({ x: 235 + k * 270, y: 290, r: 104, name: n, ok: () => k === 3, set: v => { v.a = 1 } })) } },
    { say: '大脑在网上，剩下的都归你。先接脸：屏幕的两根信号线，在 ESP32 上，是二十一号和二十二号脚。' },
    { say: '再接心情。彩灯要吃五伏，所以从 VIN 取电，数据接二十六号脚。去把这两样接好吧。', stop: { kind: 'bench', lab: 'ai-pal', to: 2, name: '接好屏幕和彩灯' } },
    { say: '轮到耳朵了。先不用麦克风，先用一个按键，代替它听见的话。' },
    { say: '为什么不一上来，就接麦克风？', stop: { kind: 'choice', o: ['麦克风太贵了', '一次只加一样，出了错，才知道该怪谁', '按键比较好看'], a: 1, no: '不是这个原因，想想上次排错的时候。' } },
    { say: '先让整条路跑通，再把零件，一个一个换成更好的。去接上按键，通电，跟它打个招呼。', stop: { kind: 'bench', lab: 'ai-pal', to: 4, name: '接上按键，通电，按一下跟它打招呼' } },
    { say: '它回你了！刚才那一两秒里，到底发生了什么？' },
    { say: '你的话，被装进一个信封，寄给大模型。大模型想好了，也寄回来一个信封。' },
    { say: '信封里不是一篇作文，而是几个格子：说什么话，亮什么颜色。格子是你定的，它只管往里填。' },
    { say: '再按一次，告诉它，你很热。看看它的心情，会变成什么颜色。', stop: { kind: 'bench', lab: 'ai-pal', to: 5, name: '再按一次，让它感到热' } },
    { say: '可是大模型，偶尔也会乱填。该写颜色的格子里，写了一句诗。谁来把关？', stop: { kind: 'choice', o: ['相信它，它很聪明', '你的代码，收到以后先检查', '让用户自己看着办'], a: 1, no: '它再聪明，也有走神的时候。' } },
    { say: '先检查，再执行。不认识的，就用默认的颜色。这几行代码，比模型本身更重要。' },
    { say: '钥匙，要放在你自己的服务器上，别写进板子里。不然把它送给朋友，就等于把钱包也一起送了。' },
    { say: '想让它真的听见你，就换一块带麦克风的 ESP32-S3。开源的小智，刷进去就能说话。' },
    { say: '最后，给它取一个名字吧。从今天起，它就是你的小搭子了。' },
  ],
  draw(x, s) {
    const v = s.v, warm = '#ff7a3a', cool = hue(0.52 + 0.06 * Math.sin(s.T))
    const parts = (k: number) => { if (k === 0) oled(x, 0, -30, 0.68, () => face(x, 0, 0, 'on', 0.9)); if (k === 1) for (let i = 0; i < 6; i++) disc(x, -60 + (i % 3) * 60, -62 + Math.floor(i / 3) * 62, 24, hue(i / 6 + s.T * 0.2), K.ink, 4); if (k === 2) { box(x, -56, -86, 112, 112, 14, K.ink); disc(x, 0, -30, 40, K.red) } if (k === 3) brain(x, 0, -26, 0.85, s.T, '#d9ccf2') }
    if (s.i === 0) { const u = s.T % 5; if (u < 1.8) bubble(x, 270, 200, '今天好累', 0, 44); disc(x, 270, 330, 54, '#f3c7a5'); box(x, 190, 390, 160, 170, 40, K.teal); buddy(x, 800, 350, 1.05, { mood: u < 1.8 ? 'on' : 'wow', c: u > 2.4 ? cool : null }); if (u > 2.6) bubble(x, 1030, 130, '那就歇一会儿', 0, 40, K.volt) }
    else if (s.i === 1 || s.i === 2) { cards(x, s, ['脸', '心情', '耳朵', '大脑'], 1.8, 0.9, k => { if (s.i === 2 && v.a && k === 3) box(x, -118, -146, 236, 300, 16, K.volt); parts(k) }, s.i === 2 ? 1 : undefined); if (s.i === 2 && v.a) T(x, '它住在网上', 1045, 540, 46, K.volt, 'center', 'd') }
    else if (s.i === 3) { cloudBrain(x, 1090, 170, s.T); board(x, 300, 330, 1.4); oled(x, 880, 390, 1.25, () => face(x, 0, 0, 'on', 0.95)); for (const [y, n, c, w] of [[300, '21', K.teal, 'SDA'], [400, '22', K.volt, 'SCL']] as const) { path(x, [440, y, 692, y], c, 15); T(x, n, 490, y - 20, 42, c, 'center', 'b', 700); T(x, w, 630, y - 20, 32, K.silk, 'center', 'c') } }
    else if (s.i === 4) todo(x, s, '第一张工单', [['屏幕 SDA', '21', K.teal], ['屏幕 SCL', '22', '#d9a800'], ['彩灯 VCC', 'VIN（5V）', K.red], ['彩灯 DIN', '26', K.green]])
    else if (s.i === 5) { buddy(x, 420, 340, 1.1, { mood: 'on', c: cool, btn: Math.sin(s.T * 3) > 0.4 }); arrow(x, 640, 110, 500, 140, K.volt, 10); T(x, '先用按键，当耳朵', 660, 124, 48, K.volt, 'left', 'd'); at(x, 990, 370, 1.1, () => { box(x, -44, -110, 88, 150, 44, K.grey, K.ink, 7); for (let i = 0; i < 4; i++) path(x, [-26, -80 + i * 26, 26, -80 + i * 26], K.ink, 6); path(x, [0, 44, 0, 100], K.ink, 12); path(x, [-44, 104, 44, 104], K.ink, 12) }); T(x, '以后再换', 990, 560, 42, K.silk, 'center', 'd') }
    else if (s.i === 6) { (['屏幕', '彩灯', '按键', '麦克风'] as const).forEach((n, k) => { const X0 = 220 + k * 280, q = k === 3; box(x, X0 - 110, 230, 220, 170, 16, q ? '#7a5aa6' : K.silk, K.ink, 6); T(x, n, X0, 334, 50, q ? K.silk : K.ink, 'center', 'b', 600); if (!q) mark(x, X0 + 92, 236, true, 0.7); else T(x, '？', X0 + 92, 250, 80, K.volt, 'center', 'd'); if (k) T(x, '＋', X0 - 140, 336, 54, K.volt, 'center', 'b', 700) }) }
    else if (s.i === 7) todo(x, s, '第二张工单', [['按键一脚', '27', '#d9a800'], ['按键另一脚', 'GND', K.ink], ['然后', '通电，按一下', K.green]])
    else if (s.i === 8 || s.i === 9) {
      const u = (s.T * 0.27) % 1, go = cl(u / 0.4), bk = cl((u - 0.55) / 0.4), happy = u > 0.93 || u < 0.06; buddy(x, 280, 350, 0.98, { mood: u > 0.12 && u < 0.93 ? 'off' : 'wow', c: happy ? K.volt : null }); cloudBrain(x, 1010, 330, s.T, 1.5); path(x, [480, 250, 830, 250], '#8a63b8', 8, [4, 18]); path(x, [480, 430, 830, 430], '#8a63b8', 8, [4, 18]); if (u < 0.42) letter(x, lerp(490, 820, ease(go)), 250, 1); if (u > 0.55) letter(x, lerp(820, 490, ease(bk)), 430, 1, K.volt); if (s.i === 9) { T(x, '{"message": "hello"}', 650, 180, 30, K.silk, 'center', 'c'); T(x, '回信', 650, 520, 42, K.volt, 'center', 'd') } else T(x, '？', 655, 372, 110, K.volt, 'center', 'd')
    }
    else if (s.i === 10) { at(x, 640, 330, 1, () => { box(x, -430, -210, 860, 400, 16, K.silk, K.ink, 7); T(x, '回信', 0, -150, 44, K.ink, 'center', 'd'); ([['说什么话', '歇会儿吧，我陪你', 1.8], ['亮什么颜色', '#ff7a3a', 3.4]] as const).forEach(([a, b, d], k) => { const y = -60 + k * 130; T(x, a, -390, y + 14, 42, K.ink, 'left', 'b', 600); box(x, -130, y - 42, 520, 92, 10, '#efe9f7', K.ink, 5); fade(x, s.on(10, d), () => { T(x, b, -100, y + 18, 44, '#552a80', 'left', k ? 'c' : 'd'); if (k) disc(x, 320, y + 4, 30, warm, K.ink, 5) }) }) }) }
    else if (s.i === 11) { const u = s.T % 3 > 1.2; buddy(x, 640, 340, 1.25, { mood: u ? 'wow' : 'on', c: u ? warm : cool, btn: !u }); bubble(x, 240, 220, '35 度，好热', 1, 42) }
    else if (s.i === 12 || s.i === 13) {
      const ok = s.i === 13; at(x, 300, 320, 1, () => { box(x, -210, -120, 420, 240, 14, K.silk, K.ink, 6); T(x, '亮什么颜色', 0, -56, 40, K.ink, 'center', 'b', 600); box(x, -180, -24, 360, 100, 10, '#ffe1dc', RED, 6); T(x, '像秋天的晚霞', 0, 42, 46, RED, 'center', 'd') }); arrow(x, 540, 320, 640, 320, K.volt, 11); if (ok) { at(x, 740, 320, pop(s.on(13, 0.2)), () => { box(x, -80, -110, 160, 220, 16, K.volt, K.ink, 7); T(x, '检查', 0, -20, 52, K.ink, 'center', 'd'); path(x, [-40, 40, -12, 68, 44, 12], K.ink, 14) }); const q = s.on(13, 2.2); arrow(x, 850, 320, 940, 320, K.volt, 11); buddy(x, 1100, 330, 0.72, { mood: 'on', c: q > 0.5 ? K.volt : null }); fade(x, q, () => T(x, '不认识？用默认色', 740, 510, 44, K.volt, 'center', 'd')) } else { T(x, '？', 750, 390, 190, K.volt, 'center', 'd'); buddy(x, 1060, 340, 0.85, { mood: 'dizzy', c: null }) }
    }
    else if (s.i === 14) { const key = (X0: number, Y: number, k: number) => at(x, X0, Y, k, () => { disc(x, -46, 0, 32, null, K.volt, 17); path(x, [-14, 0, 84, 0, 84, 30], K.volt, 17); path(x, [52, 0, 52, 24], K.volt, 17) }); buddy(x, 260, 340, 0.85, { mood: 'on', c: cool }); box(x, 560, 170, 200, 300, 16, K.silk, K.ink, 7); for (let k = 0; k < 3; k++) { box(x, 582, 200 + k * 86, 156, 62, 8, K.ink); disc(x, 716, 231 + k * 86, 9, Math.sin(s.T * 5 + k) > 0 ? K.green : K.volt) } T(x, '你的服务器', 660, 530, 42, K.volt, 'center', 'd'); key(650, 120 + Math.sin(s.T * 2) * 8, 1); cloudBrain(x, 1060, 330, s.T, 1.1); path(x, [440, 330, 540, 330], K.silk, 9, [4, 16]); path(x, [780, 330, 900, 330], K.silk, 9, [4, 16]) }
    else if (s.i === 15) { disc(x, 200, 300, 64, '#f3c7a5'); disc(x, 224, 288, 8, K.ink); box(x, 110, 372, 180, 180, 44, K.teal); waves(x, 270, 316, s.T * 0.7, 260, -0.45, 0.45, K.volt, 4, 10); buddy(x, 740, 340, 1, { mood: 'wow', c: cool }); at(x, 1100, 200, pop(s.on(15, 1.6)), () => { chip(x, 0, 0, 190, 110, 'S3', 5); T(x, '自带麦克风', 0, 116, 36, K.volt, 'center', 'b', 600) }); fade(x, s.on(15, 4), () => code(x, 'xiaozhi-esp32', 1096, 470, 32)) }
    else { buddy(x, 640, 360, 1.2, { mood: 'wow', c: hue(s.T * 0.12) }); at(x, 640, 552, pop(s.on(16, 0.8)), () => { box(x, -170, -34, 340, 70, 10, K.volt, K.ink, 6); T(x, '你好，我叫 ＿＿', 0, 14, 38, K.ink, 'center', 'd') }); lamp(x, 200, 400, 0.7 + 0.2 * Math.sin(s.T * 2), K.volt, 0.9) }
    bar(x, s, CH3)
  },
}
function cloudBrain(x: X, X0: number, Y: number, T0: number, k = 1) { at(x, X0, Y, k, () => { for (const [a, b, r] of [[-86, 24, 50], [-34, -26, 66], [44, -22, 60], [92, 22, 46]]) disc(x, a, b, r, K.silk); box(x, -136, 18, 274, 54, 27, K.silk); brain(x, 0, 8, 0.52, T0, '#d9ccf2') }) }
