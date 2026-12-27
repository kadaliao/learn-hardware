import { arrow, at, battery, box, chip, cl, code, disc, ease, face, fade, glow, hue, K, lerp, mark, path, pop, resistor, T, waves, wire } from '../draw'
import { tone } from '../tone'
import type { Film } from '../types'

type X = CanvasRenderingContext2D
export const sonar = (x: X, X0: number, Y: number, k: number, say = 0, hear = 0) => at(x, X0, Y, k, () => { box(x, -70, -150, 140, 300, 14, '#2b6cb0', K.ink, 6); for (const [y, n, g] of [[-74, '喊', say], [74, '听', hear]] as const) { if (g > 0) glow(x, 0, y, 130, K.volt, g); disc(x, 0, y, 56, K.grey, K.ink, 6); disc(x, 0, y, 38, '#4a4e60'); T(x, n, 0, y + 13, 36, K.silk, 'center', 'b', 600) } })
const wall = (x: X, X0: number, soft = false) => { box(x, X0, 120, 44, 420, 6, soft ? K.pink : K.silk, K.ink, 5); if (!soft) for (let k = 0; k < 6; k++) path(x, [X0 + 4, 180 + k * 62, X0 + 40, 180 + k * 62], '#c9bdb4', 4); else for (let k = 0; k < 14; k++) path(x, [X0, 136 + k * 30, X0 - 22, 128 + k * 30], K.pink, 9) }
export const ultrasonic: Film = {
  id: 'ultrasonic', bg: '#0b4f4a', v: { cm: 40 }, solved: { cm: 100 }, poster: { i: 2, t: 3 },
  beats: [
    { say: '蝙蝠在黑夜里，靠喊一声，再听回声，来看清周围的路。' },
    { say: '这个长着两只眼睛的模块，也是这样。一只负责喊，一只负责听。' },
    { say: '声音每毫秒走三十四厘米。从喊出去到听见，隔了多久，就知道墙有多远。' },
    { say: '把墙推到一百厘米远，看看回声要等多久。', stop: { kind: 'play', ctl: { key: 'cm', label: '墙的距离', min: 10, max: 200, step: 5, show: v => v + ' cm' }, until: v => v.cm === 100, hint: '停在 100 cm' } },
    { say: '回声用了不到六毫秒。为什么算距离的时候，还要再除以二？', stop: { kind: 'choice', o: ['因为声音走了一去一回', '因为它有两只眼睛', '为了凑个整数'], a: 0, no: '盯着那圈声波，跟它走一遍。' } },
    { say: '去一趟，回一趟，是两倍的路。所以时间乘以声速，再除以二。' },
    { say: '它也有看不清的时候。毛绒会吸音，斜面会把声音弹走，两厘米以内，它来不及听。' },
    { say: '还要小心，它的回答是五伏。接 ESP32，要先用两个电阻分压。' },
    { say: '去做一个倒车雷达吧，越近，叫得越急。' },
  ],
  draw(x, s) {
    const m = s.m
    if (s.i === 0) { for (let k = 0; k < 40; k++) disc(x, (k * 211) % 1280, (k * 137) % 560, 2 + (k % 3), '#7fbdb6'); const f = Math.sin(s.T * 9) * 0.5; at(x, 330, 300 + Math.sin(s.T * 2) * 12, 1.5, () => { for (const e of [-1, 1]) { x.beginPath(); x.moveTo(e * 20, 0); x.quadraticCurveTo(e * 90, -80 - f * 50, e * 150, -20 + f * 60); x.quadraticCurveTo(e * 110, 0, e * 96, 34 + f * 30); x.quadraticCurveTo(e * 60, 10, e * 20, 40); x.closePath(); x.fillStyle = K.ink; x.fill() } disc(x, 0, 6, 34, K.ink); for (const e of [-1, 1]) { x.beginPath(); x.moveTo(e * 8, -20); x.lineTo(e * 26, -54); x.lineTo(e * 30, -10); x.fillStyle = K.ink; x.fill(); disc(x, e * 12, 2, 6, K.volt) } }); waves(x, 480, 310, s.T * 0.7, 420, -0.4, 0.4, K.volt, 3, 8); waves(x, 1010, 330, s.T * 0.7 + 0.5, 420, Math.PI - 0.34, Math.PI + 0.34, K.teal, 3, 6); box(x, 1010, 90, 60, 460, 26, '#0a332f'); disc(x, 1040, 110, 120, '#0a332f'); return }
    if (s.i === 7) { sonar(x, 200, 320, 0.95, 0, 0.5); path(x, [270, 380, 470, 380], K.red, 12); T(x, '5V', 370, 356, 42, K.red, 'center', 'b', 700); at(x, 560, 380, 0.7, () => resistor(x, 0, 0)); path(x, [650, 380, 900, 380], K.green, 12); T(x, '3.3V', 770, 356, 42, K.green, 'center', 'b', 700); path(x, [660, 380, 660, 420], K.ink, 9); at(x, 660, 480, 0.55, () => { x.rotate(Math.PI / 2); resistor(x, 0, 0) }); T(x, '1 kΩ', 560, 330, 32); T(x, '2 kΩ', 700, 492, 32, K.silk, 'left'); path(x, [630, 556, 690, 556], K.ink, 9); chip(x, 1040, 350, 260, 190, '', 6); face(x, 1040, 340, 'on', 1); return }
    if (s.i === 6) { const n = s.t < s.d * 0.36 ? 0 : s.t < s.d * 0.66 ? 1 : 2; sonar(x, 200, 320, 1, 0.5); const q = (s.T * 0.7) % 1; if (n === 0) { wall(x, 900, true); waves(x, 260, 250, s.T * 0.7, 620, -0.35, 0.35, K.volt, 3, 8); T(x, '被吸走了', 1080, 340, 40) } if (n === 1) { path(x, [820, 480, 1010, 180], K.silk, 30); const X0 = lerp(280, 900, cl(q * 2)), Y = q < 0.5 ? 320 : lerp(320, 60, q * 2 - 1); disc(x, q < 0.5 ? X0 : lerp(900, 820, q * 2 - 1), Y, 18, K.volt); path(x, [280, 320, 895, 320], K.volt, 5, [4, 16]); path(x, [895, 320, 820, 70], K.volt, 5, [4, 16]); T(x, '弹到别处去了', 1090, 420, 40) } if (n === 2) { wall(x, 292); T(x, '< 2 厘米', 520, 330, 60, K.volt, 'left', 'b', 700); T(x, '来不及听', 520, 400, 40, K.silk, 'left') } return }
    const cm = s.i === 3 ? s.v.cm : s.i === 4 || s.i === 5 ? 100 : s.i === 8 ? 110 - 95 * (0.5 - 0.5 * Math.cos(s.T * 0.9)) : 80, WX = 300 + cm * 4.1, tms = (cm * 2) / 34.3, dur = 0.6 + cm / 70; m.p = (m.p ?? 0) + s.dt / dur; const p = m.p % 1.35, go = cl(p * 2), back = cl(p * 2 - 1)
    sonar(x, 170, 320, 1, s.i >= 1 && p < 0.12 ? 1 : 0, back > 0.94 && p < 1.25 ? 1 : 0); if (s.i >= 2) wall(x, WX)
    if (s.i >= 1) { x.save(); x.beginPath(); x.rect(240, s.i === 1 ? 60 : 114, (s.i >= 2 ? WX : 1280) - 240, 430); x.clip(); if (p < 0.5 || s.i === 1) for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(170, 246, Math.max(0, (s.i === 1 ? (s.T * 420) % 1000 : go * (WX - 170)) + 30 - k * 26), -0.5, 0.65); x.strokeStyle = K.volt; x.globalAlpha = 1 - k * 0.3; x.lineWidth = 9; x.stroke() } x.globalAlpha = 1; if (p >= 0.5 && back < 1 && s.i >= 2) for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(WX + 60, 350, Math.max(0, back * (WX - 190) + 60 - k * 26), Math.PI - 0.5, Math.PI + 0.5); x.strokeStyle = K.teal; x.globalAlpha = 1 - k * 0.3; x.lineWidth = 9; x.stroke() } x.restore(); x.globalAlpha = 1 }
    if (s.i === 1) { T(x, 'HC-SR04', 170, 530, 32, K.silk, 'center', 'c') }
    if (s.i >= 2 && s.i <= 4) { const t = Math.min(tms, p * tms); T(x, t.toFixed(1) + ' 毫秒', 740, 96, 60, K.volt, 'center', 'b', 700) } if (s.i >= 3 && s.i !== 8) { path(x, [250, 560, WX, 560], K.silk, 5); path(x, [250, 546, 250, 574], K.silk, 5); path(x, [WX, 546, WX, 574], K.silk, 5); T(x, cm + ' cm', (250 + WX) / 2, 544, 36) }
    if (s.i === 5) fade(x, s.on(5, 2), () => { box(x, 780, 80, 460, 90, 10, K.ink); T(x, '5.8 × 34.3 ÷ 2 = 100', 1010, 138, 40, K.volt, 'center', 'b', 600) })
    if (s.i === 8) { const near = cl(1 - (cm - 15) / 95), bp = (s.T * (1.5 + near * 9)) % 1 < 0.5; T(x, Math.round(cm) + ' cm', 780, 96, 60, near > 0.7 ? K.red : K.volt, 'center', 'b', 700); if (bp) { glow(x, 1130, 150, 120, near > 0.7 ? K.red : K.volt, 0.9); T(x, '嘀', 1130, 172, 64, K.silk, 'center', 'd') } }
  },
}

const NOTE: [string, number][] = [['Do', 262], ['Re', 294], ['Mi', 330], ['Fa', 349], ['Sol', 392], ['La', 440], ['Si', 494]]
export const buzzer: Film = {
  id: 'buzzer', bg: '#5e2a7e', v: { h: 0, k: -1, z: 9 }, solved: { h: 3 }, poster: { i: 2, t: 3 },
  beats: [
    { say: '一片薄薄的铁片，怎么会唱歌？' },
    { say: '通电，它弯过去。断电，它弹回来。一来一回，推了一下空气，就是嗒的一声。' },
    { say: '每秒来回四百四十次，你听见的就不再是嗒嗒声，而是一个音：拉。' },
    { say: '你来弹。依次点亮 Do，Re，Mi。', stop: { kind: 'tap', until: v => v.h >= 3 && v.z > 0.5, hint: '从左往右点，它真的会响', no: '顺序是 Do、Re、Mi。', targets: [0, 1, 2].map(k => ({ x: 285 + k * 118, y: 430, r: 48, name: NOTE[k][0], ok: v => v.h >= 3 || v.h === k || v.k === k, set: v => { if (v.h < 3) v.z = 0; if (v.h === k) v.h++; v.k = k; tone.play(NOTE[k][1] * 2) } })) } },
    { say: '来回得越快，音就越高。快一倍，正好高一个八度。' },
    { say: '有一种蜂鸣器，通电就自己叫，只会一个调。想让它唱歌，该买哪种？', stop: { kind: 'choice', o: ['有源的，它自己会响', '无源的，听你指挥'], a: 1, no: '自己会响的那种，音高早就定死了。' } },
    { say: '买无源的。写一句 tone，告诉它频率，它就唱。' },
    { say: '提示音也有讲究。成功，用两声往上走的短音。失败，用一声低低的长音。' },
    { say: '有了声音，作品一下子就活了。去给倒车雷达配个音吧。' },
  ],
  draw(x, s) {
    const m = s.m, v = s.v; v.z += s.dt
    const horn = (X0: number, Y: number, k: number, hz: number, on: boolean) => { m.p = (m.p ?? 0) + s.dt * hz; const b = on ? Math.sin(m.p * Math.PI * 2) * 26 : 0; at(x, X0, Y, k, () => { box(x, -70, -130, 60, 260, 12, K.ink); path(x, [-10, -130, 6, -130], K.ink, 16); path(x, [-10, 130, 6, 130], K.ink, 16); x.beginPath(); x.moveTo(6, -122); x.quadraticCurveTo(6 + b * 2, 0, 6, 122); x.strokeStyle = K.volt; x.lineWidth = 14; x.lineCap = 'round'; x.stroke(); path(x, [-70, -40, -120, -40], K.red, 9); path(x, [-70, 40, -120, 40], K.grey, 9) }) }
    if (s.i <= 2) {
      const f = s.i === 0 ? 0 : s.i === 1 ? 0.75 : 5; horn(s.i === 0 ? 640 : 330, 320, 1.3, f, s.i > 0); if (s.i === 0) { T(x, '？', 860, 370, 150, K.volt, 'center', 'd'); return }
      const n = s.i === 1 ? 1 : 7; for (let k = 0; k < n + 1; k++) { const q = ((m.p + k * (s.i === 1 ? 1 : 1)) / (n + 1)) % 1; fade(x, 1 - q, () => { x.beginPath(); x.arc(320, 320, 60 + q * 620, -0.5, 0.5); x.strokeStyle = K.silk; x.lineWidth = 9; x.stroke() }) }
      if (s.i === 1) { const on = m.p % 1 < 0.5; T(x, on ? '通电' : '断电', 330, 560, 44, on ? K.volt : K.silk, 'center', 'b', 600); if (m.p % 1 < 0.2) T(x, '嗒', 1080, 340, 110, K.volt, 'center', 'd') } else { T(x, '440 Hz', 1060, 310, 70, K.volt, 'center', 'b', 700); T(x, '拉 La', 1060, 390, 54, K.silk, 'center', 'd') } return
    }
    if (s.i === 3 || s.i === 4) {
      const cur = s.i === 3 ? (v.z < 0.5 ? v.k : -1) : Math.floor(s.T * 2.4) % 14 < 7 ? Math.floor(s.T * 2.4) % 14 : 13 - (Math.floor(s.T * 2.4) % 14), lit = (k: number) => s.i === 3 && k < v.h
      NOTE.forEach(([n], k) => { const X0 = 230 + k * 118, on = k === cur; box(x, X0, 300, 110, 250, 10, on ? K.volt : lit(k) ? '#ffe99a' : K.silk, K.ink, 5); T(x, n, X0 + 55, 524, 36, K.ink, 'center', 'b', 600) }); for (const k of [0, 1, 3, 4, 5]) box(x, 230 + k * 118 + 78, 300, 72, 104, 6, K.ink)
      const hz = cur >= 0 ? NOTE[cur][1] : 0, L = 820, a: number[] = []; for (let i = 0; i <= 400; i++) a.push(hz ? ((i / 400) * (hz / 32) + s.T * 2) % 1 < 0.5 ? 1 : 0 : 0); x.beginPath(); a.forEach((q, i) => { const X0 = 230 + (L * i) / 400; x.lineTo(X0, 240 - q * 90); }); x.strokeStyle = K.volt; x.lineWidth = 6; x.stroke(); T(x, hz ? hz + ' Hz' : '—', 640, 116, 54, K.silk, 'center', 'b', 700); if (s.i === 4) fade(x, s.on(4, 2.4), () => T(x, '262 → 524 Hz，高一个八度', 640, 592, 34, K.volt)); return
    }
    if (s.i === 5) { (['有源', '无源'] as const).forEach((n, k) => { const X0 = 400 + k * 480; disc(x, X0, 290, 130, K.ink, K.silk, 5); disc(x, X0, 290, 22, '#0b0c1c'); T(x, n, X0, 490, 56, K.silk, 'center', 'd'); if (k === 0) { waves(x, X0, 290, s.T, 170, -0.6, 0.6, K.volt); waves(x, X0, 290, s.T, 170, Math.PI - 0.6, Math.PI + 0.6, K.volt) } T(x, k ? '等你给频率' : '通电就响', X0, 550, 34) }); return }
    if (s.i === 6) { code(x, 'tone(5, 440);', 640, 200, 64); horn(560, 430, 0.8, 5, true); waves(x, 600, 430, s.T * 1.3, 300, -0.5, 0.5, K.silk, 5, 8); T(x, '引脚', 560, 270 + 14, 30, K.volt); T(x, '频率', 760, 270 + 14, 30, K.volt); return }
    if (s.i === 7) { const u = s.T % 4.4; ([['成功', K.green, [[0, .16, 330], [.22, .16, 230]]], ['失败', K.red, [[2.1, .9, 420]]]] as [string, string, number[][]][]).forEach(([n, c, q], k) => { const X0 = 120 + k * 540; box(x, X0, 140, 500, 350, 14, K.ink); q.forEach(([t, d, y]) => { const on = u >= t && u < t + d + 0.25; if (on) glow(x, X0 + 100 + (k ? 140 : t * 700), y, 150, c, 0.9); box(x, X0 + 90 + (t - (k ? 2.1 : 0)) * 700 * (k ? 0.3 : 1), y - 22, 40 + d * 260, 44, 22, on ? K.silk : c) }); T(x, n, X0 + 250, 556, 48, K.silk, 'center', 'd') }); return }
    horn(400, 320, 1.4, 5, s.T % 0.7 < 0.35); if (s.T % 0.7 < 0.35) waves(x, 440, 320, s.T * 1.4, 520, -0.5, 0.5, K.volt, 6, 10); T(x, '嘀 嘀 嘀', 980, 350, 90, s.T % 0.7 < 0.35 ? K.volt : K.silk, 'center', 'd')
  },
}

export const servoBox = (x: X, X0: number, Y: number, k: number, deg: number, see = 0) => at(x, X0, Y, k, () => { box(x, -150, 40, 300, 34, 8, '#2e6fb5'); box(x, -110, -20, 220, 200, 14, '#3a86d6', K.ink, 6); if (see > 0) fade(x, see, () => { box(x, -96, -6, 192, 172, 8, K.ink); disc(x, 40, 34, 34, K.grey); disc(x, -24, 34, 26, '#8d93a3'); disc(x, 40, 116, 38, '#c9803a', K.silk, 4); path(x, [40, 116, 40 + 28 * Math.cos(Math.PI * (1 - deg / 180)), 116 - 28 * Math.sin(Math.PI * (1 - deg / 180))], K.silk, 7); path(x, [40, 66, 40, 80], K.volt, 6) }); disc(x, 40, -22, 40, K.silk, K.ink, 5); at(x, 40, -22, 1, () => { box(x, -18, -180, 36, 196, 18, K.silk, K.ink, 5); for (let q = 0; q < 4; q++) disc(x, 0, -160 + q * 34, 5, K.ink) }, ((deg - 90) * Math.PI) / 180) })
export const servo: Film = {
  id: 'servo', bg: '#0a5c8c', v: { w: 0.5 }, solved: { w: 1.5 }, poster: { i: 3, t: 3, v: { w: 1.9 } },
  beats: [
    { say: '普通马达只会转个不停。舵机不一样，它知道自己转到了哪里。' },
    { say: '你说九十度，它就转到九十度，然后守在那里。你推它，它还会顶回来。' },
    { say: '命令就藏在脉冲的宽度里。每二十毫秒来一个，宽的转得多，窄的转得少。' },
    { say: '把脉冲拖到一点五毫秒，让它指向正中间。', stop: { kind: 'play', ctl: { key: 'w', label: '脉冲宽度', min: 0.5, max: 2.5, step: 0.1, show: v => v.toFixed(1) + ' ms' }, until: v => Math.abs(v.w - 1.5) < 0.05, hint: '停在 1.5 ms' } },
    { say: '零点五毫秒是零度，二点五毫秒是一百八十度。你只要写角度，库会替你换算。' },
    { say: '它怎么知道自己转到了哪里？', stop: { kind: 'choice', o: ['数转了几圈', '里面有个旋钮跟着一起转', '看外面的刻度'], a: 1, no: '拆开看看，齿轮下面连着什么？' } },
    { say: '里面藏着一个电位器。转到哪里，电压就是多少。差一点，就补一点。' },
    { say: '几个舵机一起启动，能把电压拉垮。两个以上，就单独供电，别忘了共地。' },
    { say: '机械臂，机器人，自动门，都从这里开始。去让它指哪儿转哪儿吧。' },
  ],
  draw(x, s) {
    const m = s.m, W = s.i === 0 ? 0 : s.i === 1 ? 1.5 : s.i === 2 ? [0.7, 1.5, 2.3][Math.floor(s.T / 1.6) % 3] : s.i === 3 ? s.v.w : s.i === 4 ? (s.t < s.d * 0.32 ? 0.5 : s.t < s.d * 0.62 ? 2.5 : 1.5) : s.i === 6 ? [0.9, 2.1, 1.5][Math.floor(s.T / 1.7) % 3] : s.i === 8 ? 1.5 + 0.9 * Math.sin(s.T * 1.6) : 1.5, want = ((W - 0.5) / 2) * 180
    m.d = (m.d ?? 90) + ((s.i === 0 ? 90 + 70 * Math.sin(s.T) : want) - (m.d ?? 90)) * Math.min(1, s.dt * 9); let d = m.d; if (s.i === 1 && s.t > 2.8) d += 26 * Math.max(0, Math.sin(s.T * 3)) * Math.exp(-((s.T * 3) % (Math.PI * 2)) * 0.3)
    if (s.i === 0) { m.a = (m.a ?? 0) + s.dt * 9; at(x, 340, 320, 1.15, () => { box(x, -80, -90, 160, 220, 24, K.grey, K.ink, 6); path(x, [0, -90, 0, -130], K.silk, 16); at(x, 0, -130, 1, () => path(x, [-90, 0, 90, 0], K.volt, 18), m.a) }); T(x, '一直转', 340, 570, 42); servoBox(x, 900, 330, 1.05, d); T(x, '转到，就停', 920, 570, 42, K.volt); return }
    if (s.i === 7) { const u = m.u = (m.u ?? 5) + (((s.T % 3 < 1 ? 2.9 : 5)) - (m.u ?? 5)) * Math.min(1, s.dt * 10), ok = s.t > s.d * 0.6; for (let k = 0; k < 3; k++) servoBox(x, 220 + k * 250, 300, 0.62, 90 + 60 * Math.sin(s.T * 2 + k)); if (ok) { battery(x, 1060, 280, '5V', 1.1); wire(x, [170, 470, 1060, 470, 1060, 400], s.T * 160, K.ink, 18, 1); T(x, '单独供电，再共地', 560, 550, 42, K.volt, 'center', 'b', 600) } else { T(x, u.toFixed(1) + ' V', 1050, 330, 90, u < 4 ? K.red : K.silk, 'center', 'b', 700); T(x, '一起启动', 1050, 400, 38) } return }
    const see = s.i === 5 ? 0 : s.i === 6 ? s.on(6, 0.2, 0.6) : 0, X0 = s.i === 1 ? 600 : 300; for (let k = 0; k <= 6; k++) { const a = Math.PI - (k * Math.PI) / 6, cx = X0 + 48, cy = 338 - 26; path(x, [cx + Math.cos(a) * 238, cy - Math.sin(a) * 238, cx + Math.cos(a) * 262, cy - Math.sin(a) * 262], K.silk, k % 3 ? 5 : 9); if (k % 3 === 0) T(x, k * 30 + '°', cx + Math.cos(a) * 296, cy - Math.sin(a) * 282 + 12, 30) } servoBox(x, X0, 338, 1.2, d, see)
    if (s.i === 1) { if (s.t > 2.8) arrow(x, 880, 178, 760, 148, K.volt, 12); return } if (s.i === 5) { T(x, '？', 940, 400, 230, K.volt, 'center', 'd'); return }
    if (s.i === 6) { box(x, 720, 170, 460, 300, 14, K.ink); const y = (q: number) => 430 - (q / 180) * 220; path(x, [750, y(want), 1150, y(want)], K.green, 7, [4, 14]); T(x, '目标', 1150, y(want) - 16, 30, K.green, 'right'); const h: number[] = (m.h ??= []); h.push(d); if (h.length > 130) h.shift(); x.beginPath(); h.forEach((q, i) => x.lineTo(750 + i * 3, y(q))); x.strokeStyle = K.volt; x.lineWidth = 8; x.stroke(); T(x, '旋钮报告的位置', 950, 530, 36, K.volt); return }
    box(x, 700, 190, 510, 250, 14, K.ink); const pw = W * 62; x.beginPath(); x.moveTo(716, 400); for (let k = 0; k < 2; k++) { const q = 740 + k * 240; x.lineTo(q, 400); x.lineTo(q, 240); x.lineTo(q + pw, 240); x.lineTo(q + pw, 400) } x.lineTo(1194, 400); x.strokeStyle = K.volt; x.lineWidth = 9; x.lineJoin = 'round'; x.stroke(); T(x, W.toFixed(1) + ' 毫秒', 955, 156, 60, K.volt, 'center', 'b', 700); T(x, Math.round(want) + '°', 955, s.i === 2 ? 566 : 530, 70, K.silk, 'center', 'b', 700)
    if (s.i === 2) { path(x, [740, 424, 980, 424], K.silk, 4); T(x, '每 20 毫秒一个（为了看清，脉冲画宽了）', 955, 484, 27) }
  },
}

const pixel = (x: X, X0: number, Y: number, c: string | null, r = 46) => { if (c) glow(x, X0, Y, r * 2.7, c, 0.75); box(x, X0 - r, Y - r, r * 2, r * 2, 12, K.silk, K.ink, 5); disc(x, X0, Y, r * 0.74, c ?? '#3b3d5c'); box(x, X0 - 9, Y - 9, 18, 18, 3, K.ink) }
const COL = ['#ff5a45', '#ffd02e', '#54d487', '#38cfd6', '#6fa4ff', '#c58bff', '#ff8fb8']
export const neopixel: Film = {
  id: 'neopixel', bg: '#1f1646', v: { r: 0, g: 0, b: 0 }, solved: { r: 1, g: 1, b: 0 }, poster: { i: 5, t: 3 },
  beats: [
    { say: '一百颗彩灯，每一颗都能单独换颜色。你猜，要接几根数据线？', stop: { kind: 'choice', o: ['一百根', '三百根', '一根'], a: 2, no: '还可以更少。' } },
    { say: '只要一根。因为每颗灯珠里，都藏着一颗小小的芯片。' },
    { say: '你把颜色排成一队发出去。第一颗拿走最前面的那个，剩下的，传给下一颗。' },
    { say: '就像传字条。每个人撕走第一行，再往后递。' },
    { say: '颜色由红、绿、蓝三种光拼成。你来拼出黄色。', stop: { kind: 'tap', until: v => v.r === 1 && v.g === 1 && v.b === 0, hint: '点一下开灯，再点一下关灯。黄色要用其中两种', targets: (['r', 'g', 'b'] as const).map((k, i) => ({ x: 250 + i * 170, y: 330, r: 66, name: ['红光', '绿光', '蓝光'][i], set: v => { v[k] = v[k] ? 0 : 1 } })) } },
    { say: '想让颜色流动得好看，就别去改红绿蓝。只转动色相这一个圈，就够了。' },
    { say: '再算一笔电费。每颗全白，要六十毫安。六十颗呢？', stop: { kind: 'choice', o: ['0.36 A', '3.6 A', '36 A'], a: 1, no: '六十乘以六十毫安。' } },
    { say: '三点六安，电脑的 USB 口带不动。灯带要有自己的五伏电源，再和板子共地。' },
    { say: '最后，别忘了喊一声 show，颜色才会真的亮起来。去做一道流动的彩虹吧。' },
  ],
  draw(x, s) {
    const N = 7, PX = (i: number) => 420 + i * 122
    if (s.i === 4) { const v = s.v; (['r', 'g', 'b'] as const).forEach((k, i) => { const c = ['#ff3b30', '#34d058', '#3f7bff'][i]; if (v[k]) glow(x, 250 + i * 170, 330, 150, c, 0.8); disc(x, 250 + i * 170, 330, 62, v[k] ? c : '#38305f', c, 7); T(x, ['红', '绿', '蓝'][i], 250 + i * 170, 460, 44, K.silk, 'center', 'd') }); arrow(x, 700, 330, 790, 330, K.silk, 10); const c = `rgb(${v.r ? 255 : 30},${v.g ? 215 : 26},${v.b ? 255 : 40})`; const any = v.r || v.g || v.b; if (any) glow(x, 980, 330, 260, c, 0.9); disc(x, 980, 330, 120, any ? c : '#2b2450', K.silk, 7); return }
    if (s.i === 5) { const h = s.T * 0.12; for (let k = 0; k < 72; k++) { x.beginPath(); x.moveTo(330, 320); x.arc(330, 320, 190, (k * Math.PI) / 36 - 0.02, ((k + 1) * Math.PI) / 36 + 0.02); x.closePath(); x.fillStyle = hue(k / 72); x.fill() } disc(x, 330, 320, 112, this.bg); path(x, [330 + Math.cos(h * 6.283) * 100, 320 + Math.sin(h * 6.283) * 100, 330 + Math.cos(h * 6.283) * 214, 320 + Math.sin(h * 6.283) * 214], K.silk, 14); T(x, '色相', 330, 338, 50, K.silk, 'center', 'd'); for (let i = 0; i < 10; i++) pixel(x, 640 + (i % 5) * 130, 250 + Math.floor(i / 5) * 140, hue(h + i * 0.055), 44); return }
    if (s.i === 6 || s.i === 7) { for (let i = 0; i < 60; i++) { const X0 = 165 + (i % 15) * 68, Y = 170 + Math.floor(i / 15) * 68, on = i < (s.i === 6 ? Math.floor(s.on(6, 0.6, 2.4) * 60) : 60); if (on) glow(x, X0, Y, 40, '#ffffff', 0.5); disc(x, X0, Y, 22, on ? '#fff' : '#3b3d5c') } T(x, s.i === 6 ? '60 颗 × 60 mA = ？' : '3.6 A', 640, 530, 68, s.i === 6 ? K.silk : K.red, 'center', 'b', 700); if (s.i === 7) fade(x, s.on(7, 2.6), () => { box(x, 880, 470, 290, 84, 12, K.volt); T(x, '独立 5V 电源', 1025, 524, 38, K.ink, 'center', 'b', 600); box(x, 110, 470, 250, 84, 12, '#42328a'); T(x, 'USB 500 mA', 235, 524, 34, K.silk); mark(x, 360, 470, false, 0.8); mark(x, 1170, 470, true, 0.8) }); return }
    const rain = s.i === 8, mess = s.i === 0; chip(x, 180, 330, 220, 160, 'ESP32', 5, '#42328a'); if (mess) for (let k = 0; k < 40; k++) { x.beginPath(); x.moveTo(292, 270 + (k % 13) * 10); x.bezierCurveTo(330 + (k % 7) * 40, 90 + (k % 9) * 60, PX(k % N) - 80 + (k % 5) * 30, 160 + (k % 11) * 40, PX(k % N) + (k % 3) * 12 - 12, 284); x.strokeStyle = COL[k % 7]; x.globalAlpha = 0.5; x.lineWidth = 4; x.stroke(); x.globalAlpha = 1 } else path(x, [292, 330, PX(N - 1), 330], K.volt, 12)
    const per = 1.0, tt = s.i === 2 || s.i === 3 ? (s.T * 0.9) % (N + 3) : 0; for (let i = 0; i < N; i++) { const lit = rain ? hue(s.T * 0.2 + i * 0.09) : (s.i === 2 || s.i === 3) && tt > i + 1 ? COL[i] : null; pixel(x, PX(i), 330, rain && s.T % 3.2 < 0.8 ? null : lit, 46); if (s.i === 1) fade(x, s.on(1, 1.4 + i * 0.1), () => glow(x, PX(i), 330, 50, K.volt, 0.8)) }
    if (s.i === 2 || s.i === 3) { const head = Math.floor(tt), q = ease(cl((tt - head) / per)); if (head < N) for (let k = head; k < N; k++) { const X0 = lerp(head ? PX(head - 1) : 300, PX(head), q), j = k - head; box(x, X0 - 18 - j * 0, 190 - j * 24, 36, 20, 4, COL[k], K.ink, 2.5) } T(x, s.i === 2 ? '剩下的传给下一颗' : '撕走第一行，再往后递', 780, 500, 40) }
    if (s.i === 1) { at(x, 780, 510, pop(s.on(1, 2)), () => T(x, '一根线', 0, 0, 60, K.volt, 'center', 'd')) } if (rain) code(x, 'strip.show();', 780, 500, 50, s.T % 3.2 < 0.8 ? K.silk : K.volt)
  },
}
