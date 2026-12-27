import { arrow, at, battery, box, chip, cl, disc, ease, fade, glow, K, lamp, lerp, path, pop, rnd, T } from '../draw'
import type { Film } from '../types'

const DEV: [string, string, number][] = [['屏幕', '3C', 0b0111100], ['气压计', '76', 0b1110110], ['时钟', '68', 0b1101000], ['光照', '23', 0b0100011]]
export const i2c: Film = {
  id: 'i2c', bg: '#085b63', v: { k: 0 }, solved: { k: 1 }, poster: { i: 4, t: 3 },
  beats: [
    { say: '屏幕、气压计、时钟、光照。如果每个都要好几根线，引脚很快就不够用了。' },
    { say: 'I 方 C 的办法是，所有人共用两根线。一根传数据，一根打拍子。' },
    { say: '那怎么知道，现在在跟谁说话？点名。每个设备都有自己的地址。' },
    { say: '屏幕的地址是 3C。点一下，把它喊出来。', stop: { kind: 'tap', until: v => v.k === 1, hint: '找到地址是 3C 的设备', targets: DEV.map((d, i) => ({ x: 470 + i * 210, y: 480, r: 72, name: d[0] + '，地址 ' + d[1], set: v => { v.k = i === 0 ? 1 : -i } })) } },
    { say: '只有它回答。其他人也听见了，但不出声。' },
    { say: '如果喊了半天没人应，要么线接反了，要么地址不对。' },
    { say: '屏幕不亮，你最先做什么？', stop: { kind: 'choice', o: ['换一块屏幕', '跑一遍 I²C 扫描器', '重装软件'], a: 1, no: '先弄清楚它在不在线。' } },
    { say: '扫描器会把一百多个地址全喊一遍，谁在线，一目了然。去做一台气象站吧。' },
  ],
  draw(x, s) {
    const bus = s.on(1, 0.2, 0.9), X = (i: number) => 470 + i * 210, call = s.i === 3 ? (s.v.k === 1 ? 0 : s.v.k < 0 ? -s.v.k : -1) : s.i === 4 ? 0 : s.i === 7 ? Math.floor(s.t * 3) % 4 : -1, none = s.i === 5
    fade(x, 1 - bus, () => { for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) { x.beginPath(); x.moveTo(290, 180 + (i * 6 + k) * 11); x.bezierCurveTo(400 + rnd(i * k) * 90, 200 + rnd(i + k) * 280, X(i) - 60, 200 + rnd(k) * 170, X(i) - 45 + k * 18, 410); x.strokeStyle = [K.red, K.orange, K.volt, K.green, K.blue, K.silk][k]; x.lineWidth = 7; x.stroke() } })
    fade(x, bus, () => { path(x, [280, 230, 280 + 960 * bus, 230], K.volt, 14); path(x, [280, 306, 280 + 960 * bus, 306], K.silk, 14); T(x, 'SDA 数据', 300, 206, 30, K.volt, 'left', 'b', 600); T(x, 'SCL 节拍', 300, 354, 30, K.silk, 'left', 'b', 600); for (let i = 0; i < 4; i++) { path(x, [X(i) - 22, 230, X(i) - 22, 420], K.volt, 9); path(x, [X(i) + 22, 306, X(i) + 22, 420], K.silk, 9) } })
    chip(x, 180, 300, 210, 260, '主机', 5)
    DEV.forEach(([n, a], i) => { const on = call === i, q = on ? 1 : call >= 0 || none ? 0.42 : 1; fade(x, q, () => { if (on) glow(x, X(i), 480, 190, K.volt, 0.6); box(x, X(i) - 84, 412, 168, 136, 14, on ? K.volt : K.ink); T(x, n, X(i), 470, 36, on ? K.ink : K.silk, 'center', 'b', 600); fade(x, s.on(2, 0.8 + i * 0.35), () => T(x, '0x' + a, X(i), 524, 36, on ? K.ink : K.teal, 'center', 'c')) }); if (on && (s.i === 4 || s.i === 3)) at(x, X(i), 384, pop(cl(s.t * 2 - 1)), () => { box(x, -48, -40, 96, 58, 12, K.silk); T(x, '到', 0, 4, 40, K.ink, 'center', 'd') }) })
    if (call >= 0 || none) { const bits = (none ? 0b0111101 : DEV[call][2]).toString(2).padStart(7, '0'); [...bits].forEach((b, k) => { const p = ((s.T * 0.55 + (7 - k) * 0.06) % 1.5); if (p < 1) fade(x, Math.min(1, (1 - p) * 4), () => { const Q = 300 + p * 900; box(x, Q - 19, 208, 38, 44, 6, K.ink); T(x, b, Q, 242, 32, K.volt, 'center', 'c') }) }) }
    if (none) fade(x, s.on(5, 1), () => T(x, '……', 790, 160, 90, K.silk, 'center', 'd'))
    if (s.i === 7) T(x, '0x' + (1 + Math.floor(s.t * 24) % 126).toString(16).toUpperCase().padStart(2, '0') + ' ?', 180, 120, 46, K.volt, 'center', 'c')
  },
}
const phone = (x: CanvasRenderingContext2D, X: number, Y: number, on: boolean, k = 1) => at(x, X, Y, k, () => { box(x, -88, -170, 176, 340, 26, K.ink); box(x, -74, -148, 148, 296, 12, K.silk); T(x, '台灯', 0, -84, 34, K.ink, 'center', 'b', 600); box(x, -46, -32, 92, 50, 25, on ? K.volt : K.grey); disc(x, on ? 21 : -21, -7, 20, '#fff'); T(x, on ? '开' : '关', 0, 76, 34, K.ink, 'center', 'd') })
const note = (x: CanvasRenderingContext2D, X: number, Y: number, s: string, c: string = K.silk) => { x.font = '600 32px "PingFang SC","Noto Sans SC",sans-serif'; const w = x.measureText(s).width + 44; box(x, X - w / 2, Y - 32, w, 60, 9, c); path(x, [X - w / 2 + 6, Y - 26, X, Y + 6, X + w / 2 - 6, Y - 26], '#00000022', 4); T(x, s, X, Y + 11, 32, K.ink, 'center', 'b', 600) }
export const message: Film = {
  id: 'message', bg: '#2a52b8', v: { on: 0, z: 0 }, solved: { on: 1, z: 5 }, poster: { i: 1, t: 4 },
  beats: [
    { say: '你在手机上点了一下，桌上的灯就亮了。中间发生了什么？' },
    { say: '手机先把一句话交给路由器：请把“开灯”，送到 192 点 168 点 4 点 23 号。' },
    { say: '那是 ESP32 的门牌号。它收到以后，把引脚拉高，再回一句：好了。' },
    { say: '你来发一条。点手机上的开关。', stop: { kind: 'tap', until: v => v.on === 1, hint: '点一下开关', targets: [{ x: 190, y: 313, r: 62, name: '手机上的开关', set: v => { v.on = 1; v.z = 0 } }] } },
    { say: '这就是 HTTP，一问，一答。' },
    { say: '可要是家里有二十个设备呢？一个个去问，太累了。于是有了公告栏，MQTT。' },
    { say: '温度计把二十六度贴上去。谁关心，谁自己来看。' },
    { say: '再加一块显示屏，温度计的代码要改吗？', stop: { kind: 'choice', o: ['要改，得告诉它屏幕在哪', '不用改'], a: 1, no: '温度计只管往公告栏上贴，它不知道谁在看。' } },
    { say: '不用改。发布的人，不必知道谁在听。去工作台，把灯接到你自己的手机上。' },
  ],
  draw(x, s) {
    const B = s.on(5, 1.4, 0.8), user = s.i === 3 && s.v.on === 1; if (user) s.v.z += s.dt
    const go = s.i === 1 ? Math.min(0.999, s.t / Math.max(2, s.d - 1.5)) : s.i === 2 ? (s.t < s.d * 0.62 ? 1 : 1 + (s.t - s.d * 0.62) * 0.7) : s.i === 3 ? (user ? s.v.z * 1.1 : -1) : s.i === 4 ? (s.t * 0.9) % 2.4 : s.i === 0 ? s.t * 0.8 - 0.8 : -1
    const lit = s.i === 0 ? go > 1 : s.i === 2 ? s.t > 1.8 : s.i === 3 ? user && go > 1 : s.i === 4 || (s.i === 5 && B < 1), tapped = s.i !== 3 || user
    fade(x, 1 - B, () => {
      path(x, [280, 320, 560, 320], '#8fb0ff', 7, [2, 18]); path(x, [720, 320, 900, 320], '#8fb0ff', 7, [2, 18]); phone(x, 190, 320, tapped)
      fade(x, s.i === 0 ? 0.25 : 1, () => { box(x, 560, 290, 160, 74, 14, K.ink); path(x, [592, 290, 572, 206], K.ink, 11); path(x, [688, 290, 708, 206], K.ink, 11); for (let k = 0; k < 3; k++) disc(x, 604 + k * 36, 328, 8, Math.sin(s.T * 6 + k * 2) > 0 ? K.green : '#2a5a3c'); T(x, '路由器', 640, 420, 34) }); chip(x, 960, 420, 190, 110, 'ESP32', 5); lamp(x, 960, 210, lit ? 1 : 0, K.volt, 1); if (s.i >= 1) T(x, '192.168.4.23', 960, 548, 32, K.silk, 'center', 'c')
      if (go > 0 && go < 1) note(x, lerp(290, 860, ease(go)), 236 - Math.sin(go * Math.PI) * 40, '开灯'); if (go > 1 && go < 2 && s.i !== 0) note(x, lerp(850, 300, ease(go - 1)), 484, '好了', K.volt)
    })
    fade(x, B, () => {
      box(x, 500, 110, 280, 440, 16, K.volt); T(x, '公告栏', 640, 170, 46, K.ink, 'center', 'd'); T(x, 'Broker', 640, 206, 28, K.ink, 'center', 'c')
      const L: [string, number, number][] = [['温度计', 210, 330]], R: [string, number, number][] = [['空调', 1060, 200], ['手机', 1060, 330], ...(s.i >= 7 ? [['显示屏', 1060, 460] as [string, number, number]] : [])]
      ;[...L, ...R].forEach(([n, X, Y]) => { path(x, X < 640 ? [X + 90, Y, 500, Y] : [780, Y, X - 90, Y], '#8fb0ff', 7, [2, 18]); box(x, X - 100, Y - 44, 200, 88, 14, K.ink); T(x, n, X, Y + 13, 38, K.silk, 'center', 'b', 600) })
      if (s.i >= 6) { const q = (s.T * 0.5) % 2; if (q < 0.7) note(x, lerp(300, 640, ease(q / 0.7)), 330, '26°', K.silk); else { note(x, 640, 330, '26°', K.silk); if (q > 1 && q < 1.8) R.forEach(([, X, Y]) => note(x, lerp(700, X - 60, ease((q - 1) / 0.8)), lerp(330, Y, ease((q - 1) / 0.8)), '26°', K.silk)) } T(x, 'home/temp', 640, 420, 32, K.ink, 'center', 'c') }
    })
  },
}
export const sleep: Film = {
  id: 'sleep', bg: '#1d1f52', v: { w: 30 }, poster: { i: 2, t: 4 },
  beats: [
    { say: 'ESP32 连着 WiFi 时，要喝掉一百毫安。一块两千毫安时的电池，不到一天就空了。' },
    { say: '可是它大部分时间在干什么呢？发呆。' },
    { say: '不如让它睡觉。深度睡眠时只耗十几微安，不到醒着时的千分之一。' },
    { say: '假设每十分钟醒一次。拖动每次醒着的时间，让电池撑过半年。', stop: { kind: 'play', ctl: { key: 'w', label: '每次醒着', min: 1, max: 60, step: 1, show: v => v + ' 秒' }, until: v => v.w <= 2, hint: '醒得越短越好' } },
    { say: '每次只醒两秒，就能用上半年。省电的秘诀，不是睡得更沉，而是醒得更短。' },
    { say: '睡醒之后，程序从哪里继续？', stop: { kind: 'choice', o: ['从睡着的那一行', '从 setup 重新开始'], a: 1, no: '对芯片来说，深度睡眠醒来就像重新开机。' } },
    { say: '从头开始。所以要记住的东西，得放进 RTC 内存，睡觉也不会丢。' },
    { say: '还有一个坑。普通开发板的电源灯，自己就要好几毫安。芯片睡了，灯还醒着。' },
    { say: '量一次，发出去，马上睡。去工作台，让它学会睡觉吧。' },
  ],
  draw(x, s) {
    const nap = s.i >= 2 && !(s.i === 8 && s.t % 3 < 0.8), w = s.i < 3 ? 600 : s.i === 3 ? s.v.w : 2, avg = (100 * w + 0.05 * (600 - w)) / 600 + (s.i === 7 ? 5 * s.on(7, 1.6, 2.5) : 0), days = (2000 * 0.85) / avg / 24
    for (let k = 0; k < 60; k++) { const a = 0.3 + 0.7 * Math.abs(Math.sin(s.T * 0.6 + k * 2.1)); fade(x, a * (nap ? 0.9 : 0.35), () => disc(x, rnd(k) * 1280, rnd(k + 70) * 560, 1.5 + rnd(k + 30) * 2.6, K.silk)) }
    fade(x, s.on(2, 0, 1), () => { disc(x, 1180, 104, 62, '#fff1b8'); disc(x, 1206, 88, 56, this.bg) })
    const cx = 380, cy = 330 + (nap ? Math.sin(s.T * 1.2) * 7 : 0); chip(x, cx, cy, 330, 220, '', 7); if (nap) { for (const e of [-62, 62]) { x.beginPath(); x.arc(cx + e, cy - 14, 26, 0.3, Math.PI - 0.3); x.strokeStyle = K.silk; x.lineWidth = 8; x.stroke() } for (let k = 0; k < 3; k++) { const q = (s.T * 0.32 + k / 3) % 1; fade(x, Math.sin(q * Math.PI), () => T(x, 'z', cx + 170 + q * 110, cy - 90 - q * 130, 38 + q * 44, K.silk, 'center', 'd')) } } else { const lx = s.i === 1 ? Math.sin(s.T * 0.9) * 9 : 0, ly = s.i === 1 ? -6 : 0; for (const e of [-62, 62]) { disc(x, cx + e, cy - 14, 32, '#fff'); disc(x, cx + e + lx, cy - 14 + ly, 15, K.ink) } } path(x, [cx - 24, cy + 48, cx, cy + (nap ? 54 : s.i === 1 ? 48 : 62), cx + 24, cy + 48], K.silk, 7); T(x, 'ESP32', cx, cy + 170, 36, K.silk, 'center', 'c')
    if (s.i === 7) { const X = cx + 128, Y = cy - 78; glow(x, X, Y, 170, '#ff5a45', 0.75 + 0.2 * Math.sin(s.T * 3)); disc(x, X, Y, 14, K.red); T(x, '5 mA', X, Y - 74, 50, K.red, 'center', 'b', 700) }
    if (s.i !== 6 && s.i !== 5) { const lv = s.i === 0 ? 1 - ease(s.t / Math.max(4, s.d)) * 0.94 : s.i < 3 ? 0.06 + s.on(2, 1, 2) * 0.7 : cl(Math.log10(1 + days) / Math.log10(200)), X = 780, Y = 250; box(x, X, Y, 340, 160, 18, null, K.silk, 9); box(x, X + 348, Y + 50, 18, 60, 5, K.silk); box(x, X + 14, Y + 14, Math.max(14, 312 * lv), 132, 9, lv < 0.25 ? K.red : lv < 0.6 ? K.volt : K.green); fade(x, s.i >= 3 ? 1 : 0, () => T(x, days < 60 ? days.toFixed(days < 10 ? 1 : 0) + ' 天' : (days / 30.4).toFixed(1) + ' 个月', X + 170, Y + 240, 66, K.silk, 'center', 'b', 700)); if (s.i === 0) T(x, '100 mA', X + 170, Y - 34, 44, K.red, 'center', 'b', 700); if (s.i === 2) fade(x, s.on(2, 1.5), () => T(x, '0.01 mA', X + 170, Y - 34, 44, K.green, 'center', 'b', 700)) }
    if (s.i === 5 || s.i === 6) { box(x, 740, 190, 440, 300, 14, K.ink); ['void setup() {', '  count++;', '  measure();', '  sleep();', '}'].forEach((c, k) => { const hl = s.i === 6 ? Math.floor(s.t * 1.4) % 4 === k : k === 3; if (hl) box(x, 760, 212 + k * 52, 400, 48, 5, K.volt); T(x, c, 780, 248 + k * 52, 31, hl ? K.ink : K.silk, 'left', 'c') }); fade(x, s.on(6, 2.2), () => T(x, 'RTC_DATA_ATTR int count', 960, 546, 31, K.volt, 'center', 'c')) }
  },
}
export { arrow, battery }
