import { arrow, at, battery, box, bubble, chip, cl, disc, ease, face, fade, fan, glow, K, laptop, lerp, mark, path, plot, pop, rec, resistor, T, waves, wire } from '../draw'
import type { Film } from '../types'
import { dmm } from './measure'
import { sonar } from './move'
import { board } from './radio'

type X = CanvasRenderingContext2D
const RED = '#c4281c', PALE = '#ff9a8c'

/** 侦探：戴帽子的芯片，举着放大镜 */
const sleuth = (x: X, X0: number, Y: number, k: number, T0: number, look = 1) => at(x, X0, Y, k, () => {
  chip(x, 0, 0, 210, 160, '', 5); face(x, 0, -4, 'on', 0.95, 9 * look); x.beginPath(); x.moveTo(-92, -84); x.quadraticCurveTo(-88, -176, 0, -172); x.quadraticCurveTo(88, -176, 92, -84); x.closePath(); x.fillStyle = '#8a5a2b'; x.fill(); x.strokeStyle = K.ink; x.lineWidth = 6; x.stroke(); box(x, -132, -96, 264, 24, 12, '#8a5a2b', K.ink, 6); box(x, -92, -116, 184, 18, 0, K.ink)
  const a = Math.sin(T0 * 1.7) * 0.12; at(x, look * 150, 20, 1, () => { path(x, [0, 40, 0, 108], '#8a5a2b', 18); disc(x, 0, 0, 44, '#ffffff33', K.volt, 11) }, a)
})
/** 一束手电光，照着案发现场 */
const beam = (x: X, X0: number, Y: number, r: number) => { x.save(); x.fillStyle = 'rgba(0,0,0,.42)'; x.beginPath(); x.rect(0, 0, 1280, 720); x.moveTo(X0 + r, Y); x.arc(X0, Y, r, 0, Math.PI * 2); x.closePath(); x.fill('evenodd'); x.restore() }
const stamp = (x: X, X0: number, Y: number, k: number, s: string) => at(x, X0, Y, k, () => { box(x, -150, -62, 300, 124, 12, null, '#ff6a55', 11); T(x, s, 0, 28, 82, '#ff6a55', 'center', 'd') }, -0.13)
const closed = (x: X, q: number, X0 = 1080, Y = 150) => stamp(x, X0, Y, q <= 0 ? 0 : lerp(2.4, 1, ease(q)), '结案')
/** 证物牌 */
const tag = (x: X, X0: number, Y: number, w: number, h: number, n: string, hot = false, small = '') => { box(x, X0 - w / 2, Y - h / 2, w, h, 14, hot ? K.volt : K.silk, hot ? RED : K.ink, hot ? 9 : 5); T(x, n, X0, Y + h / 2 - (small ? 54 : 24), 36, K.ink, 'center', 'b', 700); if (small) T(x, small, X0, Y + h / 2 - 20, 26, '#5a5c78') }
const ldr = (x: X, X0: number, Y: number, k: number) => at(x, X0, Y, k, () => { disc(x, 0, 0, 52, '#e9b48a', K.ink, 6); path(x, [-30, -24, 28, -24, 28, -8, -28, -8, -28, 8, 28, 8, 28, 24, -30, 24], RED, 7); path(x, [-20, 50, -20, 96], K.grey, 7); path(x, [20, 50, 20, 96], K.grey, 7) })
const sun = (x: X, X0: number, Y: number, k: number, T0: number) => at(x, X0, Y, k, () => { glow(x, 0, 0, 150, K.volt, 0.6); for (let i = 0; i < 10; i++) { const a = i * 0.628 + T0 * 0.3; path(x, [66 * Math.cos(a), 66 * Math.sin(a), 90 * Math.cos(a), 90 * Math.sin(a)], K.volt, 9) } disc(x, 0, 0, 50, K.volt) })

/* ————— 一联网，就变成零 ————— */
const ADC: [string, number][] = [['25', 0], ['26', 0], ['27', 0], ['32', 1], ['33', 1], ['34', 1]], AX = (k: number) => 190 + k * 180
export const zero: Film = {
  id: 'zero', bg: '#1a2350', v: { a: 0, p: 0 }, solved: { a: 1, p: 34 }, poster: { i: 0, t: 8.4 },
  beats: [
    { say: '案发现场，一个光照计。单独跑，一切正常。可是加上 WiFi，读数就永远是零。' },
    { say: '传感器没换，光线没变。唯一的变化，是连上了网。' },
    { say: '有三个嫌疑人。你先猜猜，是谁干的？', stop: { kind: 'tap', until: v => v.a === 1, hint: '点一个你怀疑的', no: '它有不在场的证明。关掉 WiFi，它马上就好好的。', targets: [{ x: 250, y: 320, r: 110, name: '光敏电阻', ok: () => false }, { x: 640, y: 320, r: 110, name: '26 号脚', ok: () => true, set: v => { v.a = 1 } }, { x: 1030, y: 320, r: 110, name: '导线', ok: () => false }] } },
    { say: '二十六号脚。可是一只脚，怎么会跟 WiFi 扯上关系？' },
    { say: 'ESP32 里面，有两支量电压的队伍。一支叫 ADC1，另一支叫 ADC2。' },
    { say: 'WiFi 一开工，就把第二队，整个借走了。二十六号，正好是第二队的人。' },
    { say: '该把这根线，搬到哪只脚上？', stop: { kind: 'tap', until: v => v.p > 0, hint: '找一个第一队的', no: '它也是第二队的，照样会被借走。', targets: ADC.map(([n, ok], k) => ({ x: AX(k), y: 330, r: 66, name: `GPIO ${n}`, ok: () => ok === 1, set: v => { v.p = +n } })) } },
    { say: '搬过去，读数立刻回来了。别忘了，代码里的数字，也要跟着一起改。' },
    { say: '结案。开着 WiFi 的时候，模拟传感器，只接三十二号往后的脚。去诊所，亲手修好它吧。' },
  ],
  draw(x, s) {
    const v = s.v, m = s.m
    if (s.i <= 1 || s.i === 7) {
      const net = s.i === 1 ? 1 : s.i === 7 ? 1 : s.on(0, 4.6, 0.3), ok = s.i === 7 && s.on(7, 1) > 0.5, val = net > 0.5 && !ok ? 0 : 2100 + 260 * Math.sin(s.T * 1.6); sun(x, 150, 160, 0.95, s.T); ldr(x, 330, 330, 1.15); wire(x, [330, 450, 330, 510, 540, 510, 540, 420], s.T * 70, ok ? '#0a9aa3' : '#5467c4', 14); board(x, 620, 300, 1.15, net > 0.5 && !ok ? 'dizzy' : 'on'); T(x, ok ? '34' : '26', 480, 566, 44, K.volt, 'center', 'b', 700); if (net > 0) fade(x, net, () => waves(x, 620, 110, s.T * 0.6, 130, -Math.PI * 0.85, -Math.PI * 0.15, K.volt, 3, 8))
      const q = rec(m, 'q', val, s.dt, 150); box(x, 800, 150, 400, 300, 12, '#0d1230', K.silk, 5); plot(x, q, 820, 250, 360, 180, -200, 2700, ok || net < 0.5 ? K.green : K.red, 8, 150); T(x, String(Math.round(val)), 1000, 226, 66, ok || net < 0.5 ? K.green : PALE, 'center', 'b', 700); T(x, net > 0.5 ? 'WiFi 开着' : 'WiFi 关着', 1000, 510, 40, net > 0.5 ? K.volt : K.silk, 'center', 'b', 600); if (s.i === 1) beam(x, lerp(330, 620, ease((s.t - 2.2) / 1.4)), 260, 250); return
    }
    if (s.i === 2 || s.i === 3) { const hot = s.i === 3 || v.a === 1; ([['光敏电阻', 250], ['26 号脚', 640], ['导线', 1030]] as const).forEach(([n, X0], k) => { const on = k === 1 && hot; fade(x, hot && k !== 1 ? 0.35 : 1, () => { tag(x, X0, 320, 300, 340, n, on); if (k === 0) ldr(x, X0, 270, 0.95); if (k === 1) { box(x, X0 - 24, 190, 48, 150, 8, K.copper, K.ink, 5); face(x, X0, 250, on ? 'wow' : 'on', 0.42) } if (k === 2) { x.beginPath(); x.moveTo(X0 - 90, 330); x.bezierCurveTo(X0 - 60, 150, X0 + 40, 190, X0 + 90, 330); x.strokeStyle = '#0a9aa3'; x.lineWidth = 17; x.lineCap = 'round'; x.stroke() } }) }); if (s.i === 3) { waves(x, 640, 110, s.T * 0.6, 120, -Math.PI * 0.85, -Math.PI * 0.15, K.volt, 3, 8); T(x, '？', 880, 122, 104, K.volt, 'center', 'd') } return }
    if (s.i === 4 || s.i === 5) {
      const gone = s.i === 5 ? ease((s.t - 1.4) / 1.6) : 0; box(x, 120, 110, 1040, 440, 24, '#11173a', K.silk, 5); ([['ADC1', ['32', '33', '34', '35'], 0, K.green], ['ADC2', ['25', '26', '27', '14'], 1, K.orange]] as const).forEach(([n, ps, r, c]) => { const y = 220 + r * 210; T(x, n, 160, y + 20, 58, c, 'left', 'b', 700); ps.forEach((p, k) => { const X0 = 460 + k * 185, Y = y - (r ? gone * 14 : 0); fade(x, r && gone > 0.6 ? 0.9 : 1, () => { disc(x, X0, Y - 34, 26, '#f3c7a5'); box(x, X0 - 38, Y - 4, 76, 70, 16, c); T(x, p, X0, Y + 44, 34, K.ink, 'center', 'b', 700); if (p === '26') disc(x, X0, Y + 12, 72, null, K.volt, 7) }) }) })
      if (s.i === 5) fade(x, gone, () => { box(x, 392, 340, 700, 176, 22, null, K.volt, 9); waves(x, 1180, 430, s.T * 0.6, 60, -Math.PI * 0.35, Math.PI * 0.35, K.volt, 3, 9); T(x, 'WiFi 借走了', 742, 328, 36, K.volt, 'center', 'd') }); return
    }
    if (s.i === 6) { chip(x, 640, 170, 1040, 110, 'ESP32', 0); ADC.forEach(([n, ok], k) => { const on = v.p === +n; path(x, [AX(k), 225, AX(k), 280], K.grey, 18); disc(x, AX(k), 330, 58, on ? K.volt : K.silk, K.ink, 6); T(x, n, AX(k), 348, 50, K.ink, 'center', 'b', 700); if (v.p) T(x, ok ? '第一队' : '第二队', AX(k), 432, 36, ok ? K.green : K.orange, 'center', 'b', 600) }); if (v.p) wire(x, [AX(ADC.findIndex(q => +q[0] === v.p)), 456, AX(ADC.findIndex(q => +q[0] === v.p)), 540, 160, 540], s.T * 90, '#0a9aa3', 16); else path(x, [160, 540, 480, 540, 500, 500], '#0a9aa3', 16); return }
    sleuth(x, 270, 370, 1.2, s.T); fade(x, s.on(8, 1.4), () => { T(x, '开着 WiFi 时', 780, 250, 48, K.silk, 'center', 'b', 600); (['32', '33', '34', '35', '36', '39'] as const).forEach((n, k) => { box(x, 540 + k * 92, 300, 80, 90, 10, K.green, K.ink, 5); T(x, n, 580 + k * 92, 362, 44, K.ink, 'center', 'b', 700) }); T(x, '经典 ESP32', 780, 460, 34) }); closed(x, s.on(8, 0.1, 0.35), 1080, 150)
  },
}

/* ————— 接上按键，它就不醒 ————— */
const SAFE: [string, number][] = [['0', 0], ['2', 0], ['5', 0], ['12', 0], ['15', 0], ['27', 1]]
export const strap: Film = {
  id: 'strap', bg: '#4a1238', v: { a: 0, p: 0 }, solved: { a: 1, p: 1 }, poster: { i: 0, t: 6 },
  beats: [
    { say: '案发现场，一块 ESP32。拔掉按键，一切正常。插回去，它就再也醒不过来。' },
    { say: '屏幕上只留下一句话，说读不出存储芯片。看起来，像是板子坏了。' },
    { say: '先别急着扔。芯片睁开眼的头一瞬间，在做什么？', stop: { kind: 'choice', o: ['直接跑你的代码', '先看几只脚是高是低，再决定怎么启动', '先去连 WiFi'], a: 1, no: '那件事，比这还要早。' } },
    { say: '它就像刚起床的人，先摸几个开关。十二号脚要是高的，它就以为，存储芯片只吃一点八伏。' },
    { say: '可是它的存储芯片，吃的是三点三伏。没吃饱，就读不出程序，也就醒不过来。' },
    { say: '现场有两样东西，接在十二号脚上。是谁，把它拉高了？', stop: { kind: 'tap', until: v => v.a === 1, hint: '开机的时候，没有人按按键', no: '没人按它的时候，它是断开的。', targets: [{ x: 420, y: 330, r: 130, name: '按键', ok: () => false }, { x: 860, y: 330, r: 130, name: '上拉电阻', ok: () => true, set: v => { v.a = 1 } }] } },
    { say: '是上拉电阻。它没有做错事，只是站错了地方。' },
    { say: '给按键，换一只开机时没人看的脚。', stop: { kind: 'tap', until: v => v.p === 1, hint: '哪一只，不在开机的检查名单上？', no: '开机的时候，这只脚也要被看一眼。', targets: SAFE.map(([n, ok], k) => ({ x: 190 + k * 180, y: 330, r: 66, name: `GPIO ${n}`, ok: () => ok === 1, set: v => { v.p = 1 } })) } },
    { say: '二十七号。插回去，它醒了。' },
    { say: '结案。零，二，五，十二，十五，这五只脚，能不用就不用。去诊所，亲手修好它吧。' },
  ],
  draw(x, s) {
    const v = s.v
    const btn = (X0: number, Y: number, k: number) => at(x, X0, Y, k, () => { box(x, -62, -62, 124, 124, 14, K.ink); disc(x, 0, 0, 44, '#a8241f'); disc(x, 0, -8, 42, K.red) })
    if (s.i === 0 || s.i === 8) {
      const inn = s.i === 8 ? s.t > 0.8 : s.t > s.d * 0.5, awake = s.i === 8 ? inn && s.t > 1.5 : !inn, gap = inn ? 0 : 90; board(x, 830, 310, 1.45, awake ? (s.i === 8 ? 'wow' : 'on') : 'off'); btn(260, 310, 1.35); path(x, [345, 310, 560 - gap, 310], K.teal, 16); box(x, 540 - gap, 290, 70, 40, 7, K.ink); box(x, 616, 296, 76, 28, 4, K.copper); T(x, s.i === 8 ? '27' : '12', 650, 280, 46, K.volt, 'center', 'b', 700); if (!awake) for (let k = 0; k < 3; k++) T(x, 'z', 960 + k * 34, 150 - k * 34 + Math.sin(s.T * 2 + k) * 6, 50 + k * 14, K.silk, 'center', 'd'); T(x, inn ? '插上' : '拔掉', 260, 500, 50, K.silk, 'center', 'd'); if (awake) { disc(x, 1010, 200, 13, K.green); glow(x, 1010, 200, 80, K.green, 0.8) } if (s.i === 8 && awake) T(x, '醒了！', 1110, 330, 64, K.volt, 'center', 'd'); return
    }
    if (s.i === 1) { laptop(x, 420, 310, 1.5, () => { x.fillStyle = '#12142e'; x.fillRect(-192, -142, 384, 244); for (let k = 0; k < 5; k++) if (s.T * 3 - k > 0) T(x, 'flash read err, 1000', -178, -98 + k * 44, 28, k % 2 ? PALE : K.volt, 'left', 'c') }); board(x, 1010, 320, 1.25, 'off'); T(x, '坏了？', 1010, 580, 52, K.volt, 'center', 'd'); return }
    if (s.i === 2) { const q = (s.T * 0.5) % 1; board(x, 640, 310, 1.6, q > 0.5 ? 'on' : 'off'); T(x, '0.001 秒', 250, 290, 60, K.volt, 'center', 'b', 700); T(x, '刚睁开眼', 250, 350, 40); T(x, '？', 1030, 380, 190, K.volt, 'center', 'd'); return }
    if (s.i === 3 || s.i === 4) {
      const hi = s.i === 4 || s.t > 3; if (s.i === 3) { (['0', '2', '5', '12', '15'] as const).forEach((n, k) => { const on = n === '12' && hi, look = Math.floor(s.t * 2.4) === k; at(x, 170 + k * 150, 300, 1, () => { box(x, -52, -110, 104, 210, 16, look ? K.volt : K.silk, K.ink, 6); box(x, -18, -84, 36, 120, 18, K.ink); disc(x, 0, on ? -64 : 16, 24, on ? K.red : K.grey, K.ink, 5); T(x, n, 0, 84, 44, K.ink, 'center', 'b', 700) }) }); board(x, 1060, 300, 1.25, 'on'); if (hi) { T(x, '12 是高的', 620, 480, 46, K.volt, 'center', 'b', 600); fade(x, s.on(3, 5), () => T(x, '那就给它 1.8 V 吧', 640, 550, 46, K.silk, 'center', 'd')) } return }
      const hungry = 0.5 + 0.5 * Math.sin(s.T * 2); chip(x, 860, 310, 300, 200, '', 6); face(x, 860, 298, 'dizzy', 1.15); T(x, '存储芯片', 860, 500, 44); box(x, 200, 200, 120, 260, 14, K.ink); const h = 240 * (1.8 / 3.3); box(x, 210, 450 - h, 100, h, 8, K.red); path(x, [170, 210, 360, 210], K.green, 8); T(x, '要 3.3 V', 380, 224, 42, K.green, 'left', 'b', 700); T(x, '只有 1.8 V', 380, 450 - h + 14, 42, PALE, 'left', 'b', 700); path(x, [330, 400, 690, 400], K.red, 10, [2, 26]); T(x, '饿', 1090, 280, 60 + hungry * 16, K.volt, 'center', 'd'); return
    }
    if (s.i === 5 || s.i === 6) { const hot = s.i === 6 || v.a === 1; tag(x, 420, 330, 300, 330, '按键'); fade(x, 1, () => tag(x, 860, 330, 300, 330, '上拉电阻', hot)); btn(420, 285, 1.1); at(x, 860, 285, 0.85, () => { x.rotate(Math.PI / 2); resistor(x, 0, 0) }); if (hot) { T(x, '3.3V', 860, 134, 46, K.volt, 'center', 'b', 700); wire(x, [1010, 330, 1160, 330], s.T * 120, K.ink, 16); T(x, '12', 1190, 344, 48, K.volt, 'center', 'b', 700) } return }
    if (s.i === 7) { SAFE.forEach(([n, ok], k) => { const on = v.p === 1 && ok; disc(x, 190 + k * 180, 330, 60, on ? K.green : K.silk, K.ink, 6); T(x, n, 190 + k * 180, 348, 52, K.ink, 'center', 'b', 700); if (v.p) { if (ok) T(x, '没人看', 190 + k * 180, 440, 36, K.green, 'center', 'b', 600); else { disc(x, 178 + k * 180, 232, 17, '#fff'); disc(x, 204 + k * 180, 232, 17, '#fff'); disc(x, 180 + k * 180, 236, 7, K.ink); disc(x, 206 + k * 180, 236, 7, K.ink) } } }); btn(1090, 520, 0.6); T(x, '开机的一瞬间', 640, 140, 48, K.volt, 'center', 'd'); return }
    sleuth(x, 270, 370, 1.2, s.T); fade(x, s.on(9, 1), () => { T(x, '启动脚，少碰', 780, 250, 48, K.silk, 'center', 'b', 600); (['0', '2', '5', '12', '15'] as const).forEach((n, k) => at(x, 590 + k * 98, 345, pop(s.on(9, 1.2 + k * 0.5)), () => { box(x, -42, -45, 84, 90, 10, K.red, K.ink, 5); T(x, n, 0, 17, 46, K.silk, 'center', 'b', 700) })); T(x, '经典 ESP32', 780, 460, 34) }); closed(x, s.on(9, 0.1, 0.35), 1080, 150)
  },
}

/* ————— 两个电源，互不相识 ————— */
export const ground: Film = {
  id: 'ground', bg: '#10444a', v: { a: 0, b: 0, h: 0 }, solved: { a: 1, b: 1, h: 2 }, poster: { i: 2, t: 3 },
  beats: [
    { say: '案发现场，一台小风扇。电池有电，芯片在跑，信号也在变。可是它，一动不动。' },
    { say: '量一量九号脚，确实是五伏。顺着线摸过去，也确实接在 MOS 管的门上。' },
    { say: '每个人都说，自己没问题。那么，是谁在说谎？', stop: { kind: 'choice', o: ['电池', '风扇', '没有人说谎，是两边的零点不一样'], a: 2, no: '刚才量过了，它是好的。' } },
    { say: '电压，从来都是两点之间的差。说一座山高五百米，总得先讲清楚，是从哪里开始算的。' },
    { say: '芯片的五伏，从它自己的地开始算。MOS 管，却是从电池的负极往上看。就像两座岛，各有各的海平面。' },
    { say: '所以 MOS 管看到的，是一个飘来飘去的数。它拿不准，就不敢开门。' },
    { say: '补上一根线，让两边有同一个零点。点出该连起来的两个地方。', stop: { kind: 'tap', until: v => v.h >= 2, need: 2, hint: '两边的零，各在哪里？', no: '这里是高的那一头，连起来会出事。', targets: [{ x: 300, y: 200, r: 52, name: 'UNO 的 5V', ok: () => false }, { x: 300, y: 440, r: 52, name: 'UNO 的 GND', ok: () => true, set: v => { if (!v.a) { v.a = 1; v.h++ } } }, { x: 960, y: 200, r: 52, name: '电池正极', ok: () => false }, { x: 960, y: 440, r: 52, name: '电池负极', ok: () => true, set: v => { if (!v.b) { v.b = 1; v.h++ } } }] } },
    { say: '连上了。海平面一样高，五伏，就是五伏。风扇转起来了。' },
    { say: '结案。只要有两个电源，第一件事，就是把地连在一起。去诊所，亲手修好它吧。' },
  ],
  draw(x, s) {
    const v = s.v, m = s.m
    if (s.i <= 2) {
      chip(x, 260, 260, 240, 170, 'UNO', 6); path(x, [384, 260, 560, 260], K.teal, 14); box(x, 560, 190, 130, 150, 12, K.grey, K.ink, 6); T(x, 'MOS', 625, 280, 42, K.ink, 'center', 'b', 700); battery(x, 860, 330, '6V', 0.95); path(x, [690, 230, 760, 230, 760, 150, 1040, 150], K.ink, 12); path(x, [860, 224, 860, 180, 1000, 180], K.red, 12); fan(x, 1080, 250, 0, 1.05); path(x, [625, 340, 625, 500, 860, 500, 860, 420], K.ink, 12)
      if (s.i === 1) dmm(x, 330, 480, 0.95, '5.00', 'V'); if (s.i === 0) { mark(x, 260, 130, true, 0.8); mark(x, 860, 186, s.t > 2, 0.8 * pop(s.on(0, 2))); at(x, 1080, 440, pop(s.on(0, 6)), () => T(x, '不转', 0, 0, 60, K.volt, 'center', 'd')) } if (s.i === 2) { bubble(x, 260, 90, '我没问题', 0, 36); bubble(x, 880, 90, '我也没问题', 0, 36); T(x, '？', 1080, 520, 130, K.volt, 'center', 'd') } return
    }
    if (s.i === 3) { x.beginPath(); x.moveTo(330, 520); x.lineTo(640, 130); x.lineTo(760, 270); x.lineTo(830, 210); x.lineTo(1080, 520); x.closePath(); x.fillStyle = '#2c7a5a'; x.fill(); x.beginPath(); x.moveTo(585, 200); x.lineTo(640, 130); x.lineTo(698, 198); x.lineTo(660, 222); x.lineTo(636, 200); x.lineTo(610, 224); x.closePath(); x.fillStyle = K.silk; x.fill(); const b = ease((s.t - 4) / 1.2) * (0.5 + 0.5 * Math.sin((s.t - 4) * 2)), y0 = 520 - b * 150; arrow(x, 250, y0, 250, 140, K.volt, 11); arrow(x, 250, 140, 250, y0, K.volt, 11); path(x, [150, y0, 1160, y0], K.teal, 8, [4, 16]); T(x, Math.round(500 * ((y0 - 130) / 390)) + ' 米', 150, 340, 50, K.volt, 'center', 'b', 700); T(x, '从这里算起？', 1030, y0 - 24, 40, K.silk, 'center', 'd'); return }
    if (s.i === 4 || s.i === 5) {
      const f = Math.sin(s.T * 1.3) * 46, sea = (X0: number, Y: number, c: string) => { x.beginPath(); x.moveTo(X0 - 250, 720); for (let k = 0; k <= 25; k++) x.lineTo(X0 - 250 + k * 20, Y + Math.sin(k * 0.9 + s.T * 2.4) * 7); x.lineTo(X0 + 250, 720); x.closePath(); x.fillStyle = c; x.fill() }; const Y1 = 470, Y2 = 440 + f; sea(320, Y1, '#1f6f8f'); sea(960, Y2, '#2c8f7a')
      at(x, 320, Y1, 1, () => { x.beginPath(); x.ellipse(0, 6, 160, 46, 0, Math.PI, 0); x.fillStyle = '#e8c98a'; x.fill(); chip(x, 0, -110, 180, 120, 'UNO', 5) }); at(x, 960, Y2, 1, () => { x.beginPath(); x.ellipse(0, 6, 160, 46, 0, Math.PI, 0); x.fillStyle = '#e8c98a'; x.fill(); battery(x, -60, -110, '6V', 0.72); box(x, 24, -150, 96, 110, 10, K.grey, K.ink, 5); face(x, 72, -98, s.i === 5 ? 'dizzy' : 'on', 0.44) })
      arrow(x, 520, Y1, 520, Y1 - 250, K.volt, 10); T(x, '5 V', 560, Y1 - 120, 46, K.volt, 'left', 'b', 700); T(x, '我的零', 320, 560, 40, K.silk, 'center', 'd'); T(x, '我的零', 960, 570, 40, K.silk, 'center', 'd'); if (s.i === 5) { const see = 2.4 + 3 * Math.sin(s.T * 1.3); T(x, 'MOS 管看到', 960, 110, 38); T(x, see.toFixed(1) + ' V？', 960, 180, 66, PALE, 'center', 'b', 700) } return
    }
    if (s.i === 6 || s.i === 7) {
      const on = s.i === 7 || v.h >= 2; m.a = (m.a ?? 0) + s.dt * (on ? 9 : 0); box(x, 90, 130, 210, 380, 20, K.ink, K.silk, 5); T(x, 'UNO', 180, 336, 50, K.silk, 'center', 'b', 700); battery(x, 1090, 330, '6V', 1.55); const D: [number, number, string, boolean][] = [[300, 200, '5V', false], [300, 440, 'GND', on || v.a === 1], [960, 200, '＋', false], [960, 440, '−', on || v.b === 1]]; path(x, [960, 200, 1010, 200], K.red, 10); path(x, [960, 440, 1010, 440], K.ink, 10); D.forEach(([a, b, n, h]) => { disc(x, a, b, 42, h ? K.volt : K.silk, K.ink, 6); T(x, n, a, b + 14, n.length > 1 ? 30 : 46, K.ink, 'center', 'b', 700) }); fan(x, 630, 260, m.a, 0.95); if (on) { wire(x, [342, 440, 918, 440], s.T * 120, K.volt, 20, 0); T(x, '同一个零点', 630, 510, 50, K.volt, 'center', 'd') } return
    }
    m.a = (m.a ?? 0) + s.dt * 9; sleuth(x, 270, 370, 1.2, s.T); fade(x, s.on(8, 1.2), () => { battery(x, 640, 310, '5V', 0.85); battery(x, 860, 310, '6V', 0.85); fan(x, 1080, 380, m.a, 0.7); path(x, [640, 390, 640, 480, 860, 480, 860, 390], K.volt, 18); T(x, '先共地', 750, 550, 54, K.volt, 'center', 'd') }); closed(x, s.on(8, 0.1, 0.35), 1080, 150)
  },
}

/* ————— 慢性中毒的引脚 ————— */
const SR: [string, number][] = [['VCC', 0], ['TRIG', 0], ['ECHO', 1], ['GND', 0]]
export const poison: Film = {
  id: 'poison', bg: '#2f4212', v: { a: 0, r: 9 }, solved: { a: 1, r: 2 }, poster: { i: 4, t: 5 },
  beats: [
    { say: '案发现场，一块 ESP32。好好地用了两个星期，今天，二十七号脚突然没了反应。' },
    { say: '没有摔过，没有进水，代码一个字也没改。它是怎么死的？' },
    { say: '翻开病历：它每天都在听超声波模块的回声。找到送出回声的那只脚，量一量。', stop: { kind: 'tap', until: v => v.a === 1, hint: '回声，写作 ECHO', no: '不是它。回声，写作 ECHO。', targets: SR.map(([n, ok], k) => ({ x: 280 + k * 130, y: 420, r: 50, name: n, ok: () => ok === 1, set: v => { v.a = 1 } })) } },
    { say: '五伏。可是 ESP32 的脚，最多只受得了三点六伏。' },
    { say: '每一次回声，都多灌进去一点点。脚里面有一个小小的保镖，替它硬扛了两个星期。' },
    { say: '今天，它扛不住了。记住：能工作，不等于没问题。' },
    { say: '怎么解毒？在路上放两个电阻，把五伏分掉一截。你来调，让它落进安全区。', stop: { kind: 'play', ctl: { key: 'r', label: '下面的电阻', min: 0.5, max: 9, step: 0.1, show: v => v.toFixed(1) + ' kΩ' }, until: v => Math.abs((5 * v.r) / (1 + v.r) - 3.3) < 0.12, hint: '让指针停在绿色里' } },
    { say: '一千欧，配两千欧，正好三点三伏。两个电阻，才几分钱。' },
    { say: '结案。凡是五伏的模块，先量一量它往外说话的那只脚。去诊所，亲手修好它吧。' },
  ],
  draw(x, s) {
    const v = s.v, m = s.m
    const pin = (X0: number, Y: number, hp: number, k: number) => at(x, X0, Y, k, () => { box(x, -46, -120, 92, 220, 14, hp > 0.05 ? K.copper : '#5a5552', K.ink, 7); face(x, 0, -40, hp > 0.6 ? 'on' : hp > 0.05 ? 'wow' : 'dizzy', 0.62); T(x, '27', 0, 74, 48, K.ink, 'center', 'b', 700); box(x, -70, 124, 140, 24, 8, K.ink); box(x, -66, 128, 132 * cl(hp, 0.02), 16, 6, hp > 0.6 ? K.green : hp > 0.25 ? K.volt : K.red) })
    if (s.i === 0) { const d = Math.min(14, Math.floor((s.t / (s.d * 0.62)) * 14)), dead = s.t > s.d * 0.66; board(x, 330, 310, 1.35, dead ? 'dizzy' : 'on'); pin(620, 290, dead ? 0 : 1, 1.1); box(x, 820, 150, 330, 330, 18, K.silk, K.ink, 6); box(x, 820, 150, 330, 74, 18, K.red); T(x, '第几天', 985, 204, 44, K.silk, 'center', 'b', 700); T(x, String(Math.max(1, d)), 985, 410, 190, dead ? RED : K.ink, 'center', 'b', 700); return }
    if (s.i === 1) { sleuth(x, 420, 370, 1.35, s.T); pin(880, 300, 0, 1.3); (['没摔过', '没进水', '没改代码'] as const).forEach((n, k) => fade(x, s.on(1, k * 1.1), () => { mark(x, 1010, 190 + k * 100, true, 0.6); T(x, n, 1046, 204 + k * 100, 40, K.silk, 'left', 'b', 600) })); return }
    if (s.i === 2 || s.i === 3) {
      const on = s.i === 3 || v.a === 1; box(x, 180, 130, 590, 220, 18, '#2b6cb0', K.ink, 7); for (const a of [330, 620]) { disc(x, a, 240, 84, K.grey, K.ink, 7); disc(x, a, 240, 58, '#4a4e60') } SR.forEach(([n, ok], k) => { const X0 = 280 + k * 130; path(x, [X0, 350, X0, 384], K.grey, 14); disc(x, X0, 420, 44, on && ok ? K.volt : K.silk, K.ink, 5); T(x, n, X0, 430, 25, K.ink, 'center', 'b', 700) }); dmm(x, 1010, 250, 1.1, on ? '5.00' : '0.00', 'V'); if (on) { x.beginPath(); x.moveTo(540, 464); x.bezierCurveTo(560, 600, 900, 560, 950, 370); x.strokeStyle = K.red; x.lineWidth = 10; x.stroke() } if (s.i === 3) { box(x, 860, 430, 330, 100, 14, K.ink); T(x, '最多 3.6 V', 1025, 496, 50, PALE, 'center', 'b', 700) } return
    }
    if (s.i === 4 || s.i === 5) {
      const hp = s.i === 4 ? 1 - 0.75 * cl(s.t / s.d) : Math.max(0, 0.25 - s.t * 0.2); sonar(x, 170, 310, 1, 0.4, 0.4); path(x, [250, 330, 800, 330], K.ink, 30); for (let k = 0; k < 5; k++) { const u = (s.T * 0.5 + k / 5) % 1; at(x, lerp(270, 760, u), 330, 1, () => { box(x, -24, -24, 48, 48, 24, '#9be03a', K.ink, 4); T(x, '5', 0, 13, 36, K.ink, 'center', 'b', 700) }) } glow(x, 880, 310, 260, '#9be03a', 0.5 * (1 - hp)); pin(980, 290, hp, 1.35)
      at(x, 800, 300, 1, () => { const t = 1 - hp; disc(x, 0, -76, 34, '#f3c7a5'); box(x, -44, -40, 88, 110, 20, K.silk, K.ink, 5); path(x, [-10, -80, -4, -80], K.ink, 9); path(x, [-22, 72, -26, 130], K.ink, 16); path(x, [22, 72, 26, 130], K.ink, 16); if (hp > 0) path(x, [-40, -14, -84, 6 + t * 26], '#f3c7a5', 20) }, hp > 0 ? (1 - hp) * 0.24 : 1.3); T(x, s.i === 4 ? '保镖' : '扛不住了', 800, 566, 46, K.volt, 'center', 'd'); return
    }
    if (s.i === 6 || s.i === 7) {
      const r = s.i === 6 ? v.r : 2, u = (5 * r) / (1 + r), ok = Math.abs(u - 3.3) < 0.12; m.u = (m.u ?? u) + (u - (m.u ?? u)) * Math.min(1, s.dt * 9); T(x, '5V', 330, 112, 50, PALE, 'center', 'b', 700); path(x, [330, 130, 330, 160], K.ink, 12); at(x, 330, 230, 0.62, () => { x.rotate(Math.PI / 2); resistor(x, 0, 0) }); at(x, 330, 440, 0.62, () => { x.rotate(Math.PI / 2); resistor(x, 0, 0) }); path(x, [330, 300, 330, 370], K.ink, 12); path(x, [330, 510, 330, 546], K.ink, 12); path(x, [290, 550, 370, 550], K.ink, 12); T(x, '1 kΩ', 250, 244, 40, K.silk, 'right'); T(x, r.toFixed(1) + ' kΩ', 250, 454, 40, K.volt, 'right', 'b', 700); wire(x, [330, 335, 640, 335], s.T * 90, K.ink, 16); disc(x, 330, 335, 15, K.volt); board(x, 740, 335, 1.05, ok ? 'on' : u > 3.6 ? 'dizzy' : 'off')
      x.lineCap = 'butt'; const A = (q: number) => Math.PI * (1 + q / 5), arc = (a: number, b: number, c: string) => { x.beginPath(); x.arc(1060, 370, 140, A(a), A(b)); x.strokeStyle = c; x.lineWidth = 40; x.stroke() }; arc(0, 3, '#7f8d5a'); arc(3, 3.6, K.green); arc(3.6, 5, K.red); const g = A(m.u); path(x, [1060, 370, 1060 + 120 * Math.cos(g), 370 + 120 * Math.sin(g)], K.silk, 11); disc(x, 1060, 370, 17, K.silk); T(x, u.toFixed(2) + ' V', 1060, 460, 60, ok ? K.volt : u > 3.6 ? PALE : K.silk, 'center', 'b', 700); if (ok && s.i === 7) mark(x, 1060, 530, true, 1); return
    }
    sleuth(x, 270, 370, 1.2, s.T); fade(x, s.on(8, 1), () => { (['超声波', '老传感器', '5V 串口'] as const).forEach((n, k) => { box(x, 520 + k * 210, 290, 194, 110, 12, K.silk, K.ink, 5); T(x, n, 617 + k * 210, 358, 38, K.ink, 'center', 'b', 600); path(x, [617 + k * 210, 400, 617 + k * 210, 450], K.grey, 13); T(x, '几伏？', 617 + k * 210, 502, 40, K.volt, 'center', 'd') }) }); closed(x, s.on(8, 0.1, 0.35), 1080, 150)
  },
}
