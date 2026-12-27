import { arrow, at, box, button, chip, cl, code, disc, ease, face, fade, glow, K, laptop, led, lerp, mark, path, pop, rnd, T, waves } from '../draw'
import type { Film } from '../types'
import { cook, pan } from './signals'

type X = CanvasRenderingContext2D
const RATE = [9600, 19200, 38400, 57600, 115200], JUNK = '▯?�▒x¿▯�ÿ?▒¬▯x�?¿▒'
export const serial: Film = {
  id: 'serial', bg: '#1f5f7a', v: { b: 0 }, solved: { b: 4 }, poster: { i: 4, t: 3 },
  beats: [
    { say: '单片机没有屏幕。程序走到了哪一步，变量是多少，你怎么知道？' },
    { say: '让它开口说话。一句 Serial print，文字就顺着 USB 线，跑到你的电脑上。' },
    { say: '这根线上，其实只有高和低。每个字被拆成八个一和零，一个接一个送出去。' },
    { say: '送得多快，双方要提前说好，这叫波特率。板子用的是 115200，把电脑也调过去。', stop: { kind: 'play', ctl: { key: 'b', label: '电脑的波特率', min: 0, max: 4, step: 1, show: v => String(RATE[v]) }, until: v => v.b === 4, hint: '调到两边一样' } },
    { say: '语速一对上，乱码就变成了人话。以后看到乱码，第一个就查它。' },
    { say: '程序卡住了，却不知道卡在哪。最快的办法是什么？', stop: { kind: 'choice', o: ['把代码从头读三遍', '在每一步前面打印一句话', '换一块板子'], a: 1, no: '让程序自己告诉你。' } },
    { say: '最后一句话停在哪里，程序就死在哪里。' },
    { say: '把变量打印出来，别靠猜。这是最便宜，也最好用的排错工具。' },
  ],
  draw(x, s) {
    const good = s.i >= 4 || (s.i === 3 && s.v.b === 4), P = [330, 330, 640, 330]
    chip(x, 210, 330, 240, 170, '', 5); face(x, 210, 322, 'on', 0.95, 8 * Math.sin(s.T)); T(x, 'UNO', 210, 480, 36)
    path(x, P, K.ink, 22); path(x, P, '#c5c9d6', 8)
    laptop(x, 920, 310, 1.28, () => {
      const L: string[] = s.i === 0 ? [] : s.i === 6 || s.i === 5 ? ['start', 'wifi ok', 'sensor ok', 'screen...'] : ['temp = 26.5', 'temp = 26.4', 'temp = 26.6']
      const n = s.i === 6 ? Math.min(4, 1 + Math.floor(s.t * 1.6)) : s.i === 5 ? 0 : s.i === 1 ? Math.floor(s.on(1, 2, 3) * 3.2) : 3
      L.slice(0, n).forEach((q, k) => { const t = good || s.i === 1 || s.i === 2 || s.i > 4 ? q : [...q].map((_, i) => JUNK[(i * 7 + k * 5 + Math.floor(s.T * 3)) % JUNK.length]).join(''); if (s.i === 6 && k === 3) box(x, -184, -118 + k * 54, 330, 48, 4, K.volt); T(x, t, -172, -84 + k * 54, 34, K.ink, 'left', 'c') })
      if (s.i === 6 && n === 4 && Math.sin(s.T * 7) > 0) box(x, 34, 50, 16, 34, 0, K.ink); if (s.i === 0 || s.i === 5) T(x, '？', 0, 30, 130, K.ink, 'center', 'd')
    })
    if (s.i === 1) for (let k = 0; k < 3; k++) { const q = (s.T * 0.5 + k / 3) % 1; fade(x, Math.sin(q * Math.PI), () => { box(x, lerp(330, 640, q) - 22, 306, 44, 48, 8, K.volt); T(x, 'tem'[k], lerp(330, 640, q), 342, 36, K.ink, 'center', 'c') }) }
    if (s.i >= 2 && s.i <= 4) { const B = [0, 1, 1, 1, 0, 1, 0, 0], w = 40, o = (s.T * 70) % (w * 8); x.save(); x.beginPath(); x.rect(336, 210, 300, 100); x.clip(); x.beginPath(); for (let k = -8; k < 18; k++) { const v = B[((k % 8) + 8) % 8], X0 = 336 + o + k * w; x.lineTo(X0, v ? 224 : 290); x.lineTo(X0 + w, v ? 224 : 290) } x.strokeStyle = K.volt; x.lineWidth = 7; x.stroke(); x.restore(); if (s.i === 2) { T(x, 't = 01110100', 486, 180, 34, K.silk, 'center', 'c') } }
    if (s.i === 3) { T(x, '115200', 210, 190, 44, K.volt, 'center', 'b', 700); T(x, String(RATE[s.v.b]), 920, 550, 44, good ? K.volt : K.silk, 'center', 'b', 700) } if (s.i === 4) mark(x, 486, 170, true, 1)
    if (s.i === 6) fade(x, s.on(6, 2), () => { T(x, '死在这一步', 486, 440, 38, K.volt, 'center', 'b', 600); arrow(x, 590, 426, 648, 402, K.volt, 8) })
  },
}

const BITS = [0, 0, 0, 0, 1, 0, 0, 1], PW = BITS.map(b => (b ? 92 : 38)), PXS = PW.reduce<number[]>((a, w, i) => [...a, i ? a[i - 1] + PW[i - 1] + 62 : 172], [])
export const grill = (x: X, X0: number, Y: number, k: number) => at(x, X0, Y, k, () => { box(x, -80, -120, 160, 220, 14, K.silk, K.ink, 6); for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) box(x, -58 + c * 31, -96 + r * 34, 22, 22, 4, '#b9b3ad'); for (const p of [-45, -15, 15, 45]) path(x, [p, 104, p, 158], K.grey, 8) })
export const dht: Film = {
  id: 'dht', bg: '#8c4a12', v: { a: 0, b: 0 }, solved: { a: 1, b: 1 }, poster: { i: 1, t: 2.6 },
  beats: [
    { say: '这个白色的小格子，只用一根数据线，就能说出温度和湿度。' },
    { say: '板子先把线拉低，喊一声：在吗？传感器回答：在。' },
    { say: '然后它一口气，送出四十个脉冲。每个脉冲，就是一个一，或者一个零。' },
    { say: '怎么区分？看高电平有多长。短的是零，长的是一。' },
    { say: '你来翻译。这里有八个脉冲，把代表一的点出来。', stop: { kind: 'tap', until: v => v.a === 1 && v.b === 1, hint: '找出长的那两个', no: '这个短，是零。', targets: BITS.map((b, i) => ({ x: PXS[i] + PW[i] / 2, y: 330, r: 34, name: `第 ${i + 1} 个脉冲`, ok: () => b === 1, set: v => { if (i === 4) v.a = 1; else v.b = 1 } })) } },
    { say: '把十六位拼起来，是二百六十五。除以十，就是二十六点五度。这些活儿，库都替你干了。' },
    { say: '读回来的是 nan，意思是这次没读到。该怎么办？', stop: { kind: 'choice', o: ['当成 0 度来用', '等两秒再读，还不行就查接线', '马上换个新的'], a: 1, no: '偶尔漏听一次很正常。' } },
    { say: '它两秒才能量一次，催得太急就不理你。也别让它贴着 ESP32，板子会把它烤热。' },
    { say: '离板子远一点，读数才准。去做一台桌面气象站吧。' },
  ],
  draw(x, s) {
    if (s.i <= 1) {
      grill(x, 960, 262, 1.3); chip(x, 280, 310, 260, 180, '', 5); face(x, 280, 300, 'on', 1, 10); path(x, [410, 310, 852, 310], K.volt, 12); T(x, '一根数据线', 630, 370, 34)
      if (s.i === 0) { fade(x, s.on(0, 1.8), () => T(x, '26.5°', 930, 556, 62, K.volt, 'center', 'b', 700)); fade(x, s.on(0, 2.6), () => T(x, '58%', 1090, 556, 46, K.silk, 'center', 'b', 700)) }
      if (s.i === 1) { const a = s.on(1, 1, 0.4), b = s.on(1, 3.4, 0.4); fade(x, a, () => bubble2(x, 330, 150, '在吗？')); fade(x, b, () => bubble2(x, 740, 150, '在。')) }
      return
    }
    if (s.i <= 5) {
      const slow = s.i === 2, y0 = 220, y1 = 400; box(x, 90, 150, 1100, 310, 12, K.ink); x.save(); x.beginPath(); x.rect(100, 150, 1080, 310); x.clip(); x.beginPath()
      if (slow) { let X0 = 100 - ((s.T * 240) % 700); for (let r = 0; r < 4; r++) BITS.forEach((b, i) => { const w = b ? 54 : 22; x.lineTo(X0, y1); x.lineTo(X0 + 32, y1); x.lineTo(X0 + 32, y0); x.lineTo(X0 + 32 + w, y0); x.lineTo(X0 + 32 + w, y1); X0 += 32 + w; if (i === 7) X0 += 700 - (8 * 32 + 6 * 22 + 2 * 54) }) }
      else { x.moveTo(100, y1); BITS.forEach((_, i) => { x.lineTo(PXS[i], y1); x.lineTo(PXS[i], y0); x.lineTo(PXS[i] + PW[i], y0); x.lineTo(PXS[i] + PW[i], y1) }); x.lineTo(1190, y1) }
      x.strokeStyle = K.volt; x.lineWidth = 8; x.lineJoin = 'round'; x.stroke(); x.restore()
      if (slow) T(x, '× 40', 640, 540, 70, K.silk, 'center', 'b', 700)
      else BITS.forEach((b, i) => { const know = s.i !== 4 || (i === 4 && s.v.a) || (i === 7 && s.v.b), show = s.i === 3 ? s.on(3, 1.6 + i * 0.15) : know ? 1 : 0; if (b && (s.i !== 4 || know)) { x.fillStyle = 'rgba(255,208,46,.32)'; fade(x, show, () => x.fillRect(PXS[i], y0, PW[i], y1 - y0)) } fade(x, s.i === 4 ? (know && b ? 1 : 0) : show, () => T(x, String(b), PXS[i] + PW[i] / 2, 442, 40, b ? K.volt : '#8f94d8', 'center', 'c')) })
      if (s.i === 3) fade(x, s.on(3, 1.2), () => { T(x, '短 = 0', 420, 545, 50, K.silk, 'center', 'b', 600); T(x, '长 = 1', 860, 545, 50, K.volt, 'center', 'b', 600) })
      if (s.i === 5) fade(x, s.on(5, 0.8), () => { T(x, '1 0000 1001', 330, 545, 46, K.silk, 'center', 'c'); T(x, '=  265', 660, 545, 50, K.silk, 'center', 'b', 600); fade(x, s.on(5, 3.2), () => T(x, '→  26.5°', 940, 548, 62, K.volt, 'center', 'b', 700)) })
      return
    }
    if (s.i === 6) { laptop(x, 640, 300, 1.35, () => { ['26.5', '26.4', 'nan', '26.5'].forEach((q, k) => { if (q === 'nan') box(x, -184, -120 + k * 54, 368, 50, 0, '#ffd8cf'); T(x, q, -160, -84 + k * 54, 38, q === 'nan' ? '#c4281c' : K.ink, 'left', 'c') }) }); return }
    const near = s.i === 7 && s.t < s.d * 0.62 ? ease(s.on(7, 2.2, 1)) : 0, X0 = s.i === 7 ? (s.t < s.d * 0.62 ? lerp(980, 640, near) : lerp(640, 980, ease((s.t - s.d * 0.62) / 1))) : 980, hot = cl((820 - X0) / 180)
    glow(x, 330, 320, 330, '#ff7a3a', 0.6); chip(x, 330, 320, 280, 190, 'ESP32', 6); waves(x, 460, 320, s.T * 0.5, 200, -0.5, 0.5, K.orange); grill(x, X0, 262, 1.2); T(x, (26.5 + hot * 6.2).toFixed(1) + '°', X0, 556, 64, hot > 0.4 ? K.red : K.volt, 'center', 'b', 700)
    if (s.i === 8) { path(x, [486, 520, 870, 520], K.silk, 6); path(x, [486, 504, 486, 536], K.silk, 6); path(x, [870, 504, 870, 536], K.silk, 6); T(x, '3 厘米以上', 678, 572, 36) }
  },
}
const bubble2 = (x: X, X0: number, Y: number, t: string) => { box(x, X0 - 100, Y - 44, 200, 88, 18, K.silk); T(x, t, X0, Y + 17, 48, K.ink, 'center', 'd') }

export const interrupt: Film = {
  id: 'interrupt', bg: '#7a1f52', v: { h: 0, r: 0, w: 0 }, solved: { h: 2 }, poster: { i: 8, t: 2.35 },
  beats: [
    { say: '你在厨房炒菜，又怕错过快递。于是每隔一会儿，就跑到门口看一眼。' },
    { say: '这叫轮询。看得太勤，菜会糊；看得太少，快递员等了三秒，走了。' },
    { say: '不如装一个门铃。铃响之前，你只管安心炒菜。' },
    { say: '铃一响，放下锅铲，开门，拿了就回来。这就是中断。' },
    { say: '你来收快递。等铃响了，马上点那扇门。', stop: { kind: 'tap', until: v => v.h >= 2, hint: '盯着门铃，响了再点', no: '铃还没响，先炒菜。', need: 2, targets: [{ x: 1000, y: 330, r: 96, name: '门', ok: v => v.r === 1, set: v => { v.h++; v.r = 0; v.w = 0 } }] } },
    { say: '铃响的时候，在门口应该待多久？', stop: { kind: 'choice', o: ['拿了就走，越快越好', '顺便聊十分钟', '先把菜炒完再去'], a: 0, no: '别忘了，锅还在火上。' } },
    { say: '中断函数也一样，越短越好。只插一面小旗，剩下的事，回到 loop 里慢慢做。' },
    { say: '转速、流量、唤醒，这些一闪就没的信号，才需要中断。普通按键，用 millis 就够了。' },
    { say: '你的反应有多快？去工作台，用中断量一量。' },
  ],
  draw(x, s) {
    const v = s.v; if (s.i === 4) { v.w += s.dt; if (!v.r && v.w > 1.7) { v.r = 1; v.w = 0 } }
    if (s.i === 6) { code(x, 'volatile bool pressed = false;', 640, 160, 36, K.ink, K.silk); code(x, 'void onPress() { pressed = true; }', 640, 270, 40, K.volt); fade(x, s.on(6, 2.2), () => { arrow(x, 640, 320, 640, 380); code(x, 'if (pressed) { pressed = false; ... }', 640, 440, 36, K.silk); T(x, '回到 loop 再慢慢处理', 640, 545, 38) }); return }
    if (s.i === 7) { (['转速', '流量', '唤醒'] as const).forEach((n, k) => at(x, 300 + k * 340, 280, pop(s.on(7, 0.4 + k * 0.6)), () => { disc(x, 0, 0, 112, K.ink); if (k === 0) { x.save(); x.rotate(s.T * 9); disc(x, 0, 0, 66, null, K.silk, 12); disc(x, 50, 0, 15, K.volt); x.restore() } if (k === 1) for (let q = 0; q < 4; q++) { const u = (s.T * 1.2 + q / 4) % 1; disc(x, -80 + u * 160, Math.sin(u * 9) * 14, 13, K.blue) } if (k === 2) { const on = s.T % 2 > 1; face(x, 0, -6, on ? 'on' : 'off', 0.95) } T(x, n, 0, 176, 44) })); fade(x, s.on(7, 4), () => T(x, '普通按键？millis 就够', 640, 560, 38, K.volt)); return }
    const ring = s.i === 3 ? s.t < 3 : s.i === 4 ? v.r === 1 : s.i === 8 ? s.T % 2 < 0.6 : false, run = s.i <= 1, u = run ? 0.5 - 0.5 * Math.cos(s.T * 1.5) : s.i === 3 ? (s.t < 1 ? 0 : s.t < 2 ? ease(s.t - 1) : s.t < 3.4 ? 1 : 1 - ease(s.t - 3.4)) : s.i === 4 && !v.r && v.h > 0 && v.w < 0.7 ? 1 - v.w / 0.7 : 0, CX = lerp(380, 830, u), burn = run && u > 0.55 ? 1 : 0
    box(x, 60, 508, 1160, 26, 6, K.ink); pan(x, 200, 484, 'egg', s.T, burn)
    const open = (s.i === 3 && u > 0.9) || (s.i === 1 && s.t > 3 && s.t < 5); box(x, 890, 150, 220, 358, 10, K.ink); box(x, 906, 166, 188, 342, 6, open ? '#ffe9a8' : '#c26a94'); if (open) { box(x, 960, 340, 90, 80, 6, '#c98a4a'); path(x, [960, 366, 1050, 366], '#a2682f', 8) } else disc(x, 1068, 344, 11, K.volt)
    if (s.i >= 2) { const sh = ring ? Math.sin(s.T * 42) * 0.25 : 0; if (ring) { glow(x, 1000, 104, 130, K.volt, 0.9); waves(x, 1000, 104, s.T * 2, 90, -0.7, 0.7, K.volt, 2); waves(x, 1000, 104, s.T * 2, 90, Math.PI - 0.7, Math.PI + 0.7, K.volt, 2) } at(x, 1000, 76, 1, () => { x.beginPath(); x.moveTo(-32, 44); x.quadraticCurveTo(-28, -6, 0, -10); x.quadraticCurveTo(28, -6, 32, 44); x.closePath(); x.fillStyle = K.volt; x.fill(); disc(x, 0, 52, 9, K.volt) }, sh) }
    cook(x, CX, 344, 'loop', u > 0.6 ? 0 : Math.PI)
    if (s.i === 1) fade(x, s.on(1, 4.6), () => T(x, '走了……', 1000, 120, 46, K.silk, 'center', 'd')); if (s.i === 5) T(x, '？', 1000, 380, 150, K.ink, 'center', 'd'); if (s.i === 4) for (let k = 0; k < 2; k++) disc(x, 620 + k * 44, 120, 15, k < v.h ? K.volt : null, K.volt, 5)
  },
}

const ST: [string, string, number, number][] = [['红灯', '#ff5a45', 640, 190], ['绿灯', '#54d487', 1070, 190], ['黄灯', '#ffd02e', 855, 470]]
const link = (x: X, a: number, b: number, t: string, hot: boolean, lx: number, ly: number) => { const [, , ax, ay] = ST[a], [, , bx, by] = ST[b], L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L; arrow(x, ax + ux * 92, ay + uy * 92, bx - ux * 96, by - uy * 96, hot ? K.volt : K.silk, hot ? 11 : 7); T(x, t, lx, ly, 34, hot ? K.volt : K.silk, 'center', 'b', hot ? 700 : 500) }
export const state: Film = {
  id: 'state', bg: '#8b2c2c', v: { s: 0, w: 0, h: 0, no: 0 }, solved: { h: 1, s: 0 }, poster: { i: 2, t: 4 },
  beats: [
    { say: '红灯，绿灯，黄灯。它的程序其实只记着一件事：现在，是什么状态？' },
    { say: '画三个圈，就是三种状态。再画上箭头，写清楚什么条件下，换到下一个。' },
    { say: '任何时候，只站在一个圈里。条件没到，就哪儿也不去。' },
    { say: '规则是：绿灯时有人按按钮，才会变黄。你来按，看它什么时候理你。', stop: { kind: 'tap', until: v => v.h >= 1, hint: '等到绿灯，再按按钮', no: '现在不是绿灯，它不理你。', targets: [{ x: 420, y: 470, r: 62, name: '过街按钮', ok: v => v.s === 1, set: v => { v.s = 2; v.w = 0 } }] } },
    { say: '红灯时按，它不理你。这不是坏了，是规则写得清清楚楚。' },
    { say: '洗衣机正在脱水，这时候能打开门吗？', stop: { kind: 'choice', o: ['能，按一下就开', '不能，脱水那个圈没有通向开门的箭头'], a: 1, no: '想想家里的洗衣机。' } },
    { say: '没画箭头的事，就不会发生。这就是状态机最让人安心的地方。' },
    { say: '写成代码，就是一个变量，加一个 switch。先在纸上画圈，再照着抄。' },
    { say: '机器人、咖啡机、自动浇花，都是这副骨架。去做一个会听人话的红绿灯吧。' },
  ],
  draw(x, s) {
    const v = s.v, m = s.m; let c: number
    if (s.i === 3) { v.w += s.dt; if (v.s === 0 && v.w > 2.6) { v.s = 1; v.w = 0 } if (v.s === 2 && v.w > 0.7) v.h = 1; c = v.s } else if (s.i === 4) c = 0; else { const q = s.T % 6; c = q < 2.4 ? 0 : q < 4.8 ? 1 : 2 }
    if (s.i === 5 || s.i === 6) {
      const N: [string, number][] = [['进水', 260], ['洗涤', 640], ['脱水', 1020]], a = s.i === 5 ? 2 : Math.floor(s.T * 0.7) % 3; N.forEach(([n, X0], k) => { if (k < 2) arrow(x, X0 + 100, 220, X0 + 278, 220); if (k === a) glow(x, X0, 220, 190, K.volt, 0.6); disc(x, X0, 220, 86, k === a ? K.volt : K.ink); T(x, n, X0, 236, 46, k === a ? K.ink : K.silk, 'center', 'b', 600) })
      disc(x, 640, 480, 78, K.ink, K.silk, 5); T(x, '开门', 640, 496, 44); if (s.i === 5) { path(x, [960, 296, 716, 440], K.silk, 7, [4, 18]); T(x, '？', 880, 420, 90, K.volt, 'center', 'd') } else { mark(x, 838, 368, false, 1.2); T(x, '没有这条箭头', 1000, 440, 36) } return
    }
    if (s.i === 7) { box(x, 230, 110, 820, 450, 14, K.ink);['switch (state) {', '  case RED:    if (timeUp) go(GREEN);', '  case GREEN:  if (button) go(YELLOW);', '  case YELLOW: if (timeUp) go(RED);', '}'].forEach((q, k) => { const h = k >= 1 && k <= 3 && k - 1 === c; if (h) box(x, 248, 150 + k * 76, 784, 60, 6, [ST[0][1], ST[1][1], ST[2][1]][k - 1]); T(x, q, 268, 190 + k * 76, 31, h ? K.ink : K.silk, 'left', 'c') }); return }
    const Y0 = 110; box(x, 130, Y0, 170, 420, 30, K.ink); [0, 2, 1].forEach((k, i) => { const on = c === k; if (on) glow(x, 215, Y0 + 80 + i * 130, 150, ST[k][1], 0.8); disc(x, 215, Y0 + 80 + i * 130, 54, on ? ST[k][1] : '#3a3c66') })
    const B = s.i === 0 ? 0 : s.on(1, 0.3); if (s.i >= 3) { button(x, 420, 470, s.i === 3 ? c === 2 : s.i === 4 && s.T % 1.2 < 0.35, 0.95); T(x, '过街按钮', 420, 570, 32) }
    fade(x, B, () => { fade(x, s.i === 1 ? s.on(1, 2.8) : 1, () => { link(x, 0, 1, '时间到', false, 855, 160); link(x, 1, 2, s.i >= 2 ? '有人按' : '条件', s.i === 3 && c === 1, 1050, 350); link(x, 2, 0, '时间到', false, 668, 370) }); ST.forEach(([n, col, X0, Y], k) => { const on = c === k && s.i !== 1; if (on) glow(x, X0, Y, 180, col, 0.7); disc(x, X0, Y, 82, on ? col : K.ink, on ? K.silk : col, on ? 9 : 6); T(x, n, X0, Y + 15, 44, on ? K.ink : K.silk, 'center', 'b', 600) }) })
    if (s.i === 0) fade(x, s.on(0, 2.6), () => { box(x, 520, 250, 560, 130, 14, K.silk); T(x, 'state = ' + ['RED', 'GREEN', 'YELLOW'][c], 800, 332, 52, K.ink, 'center', 'c') }); m.c = c
  },
}

export const rtos: Film = {
  id: 'rtos', bg: '#274b6d', v: { m: 0 }, solved: { m: 1 }, poster: { i: 7, t: 2.6 },
  beats: [
    { say: '上网要等两秒。这两秒里，灯不闪了，按键也不灵了。' },
    { say: '因为 loop 只有一个人。他去排队办事的时候，别的活儿全停着。' },
    { say: 'ESP32 里其实有两位工人，还有一个排班的工头，叫 FreeRTOS。' },
    { say: '把慢活儿交给一个，快活儿交给另一个。谁也不用等谁。' },
    { say: '你来排班。点一下上网这张卡片，把它派给零号核心。', stop: { kind: 'tap', until: v => v.m === 1, hint: '点红色的“上网”', targets: [{ x: 760, y: 420, r: 74, name: '上网任务', set: v => { v.m = 1 } }] } },
    { say: '看，网照样上，灯照样闪。' },
    { say: '可要是两个人，同时往一块屏幕上写字呢？', stop: { kind: 'choice', o: ['写得更快', '字会搅在一起', '屏幕会自己排队'], a: 1, no: '两支笔，写在同一行上……' } },
    { say: '所以要有一支话筒。谁拿到，谁才能说。这叫互斥锁。' },
    { say: '别急着用它。三五件小事，millis 就够了。真有慢活儿挡路，再请第二个人。' },
  ],
  draw(x, s) {
    // 要点的那张卡片得停在原地：时间轴走到合适的位置就停住，等人点
    const m = s.m, per = 5.2; m.off ??= 0; if (s.i === 4 && !s.v.m) { const ph = (((s.T - m.off) % per) + per) % per; if (m.hold || Math.abs(ph - 2.13) < 0.09) { m.hold = 1; m.off += s.dt } else m.off -= s.dt * 0.7; m.mv = 0 } else { m.hold = 0; m.mv = Math.min(1, (m.mv ?? 1) + s.dt / 0.5) }
    const now0 = s.T - m.off
    if (s.i === 6 || s.i === 7) {
      const lock = s.i === 7, who = Math.floor(s.T / 2) % 2, A = 'temp 26.5', B = 'wifi ok !', n = Math.floor((s.T % 2) * 6); box(x, 400, 190, 480, 200, 16, K.ink); box(x, 418, 208, 444, 164, 6, '#0b1030')
      const mix = [...A].map((c, i) => (rnd(i + Math.floor(s.T * 2)) > 0.5 ? c : B[i])).join(''); T(x, lock ? (who ? B : A).slice(0, n + 1) : mix, 640, 306, 52, lock ? K.volt : K.red, 'center', 'c')
      for (const e of [0, 1]) { const X0 = e ? 1080 : 200, on = !lock || who === e; fade(x, on ? 1 : 0.45, () => { disc(x, X0, 300, 86, e ? K.teal : K.orange); face(x, X0, 286, on ? 'on' : 'off', 0.8, e ? -8 : 8); T(x, e ? '核心 1' : '核心 0', X0, 440, 38) }); if (on && lock) at(x, X0, 160, 1, () => { box(x, -13, -10, 26, 66, 10, K.grey); disc(x, 0, -24, 28, K.volt); for (let q = -1; q < 2; q++) path(x, [-20, -24 + q * 12, 20, -24 + q * 12], K.ink, 3) }) }
      if (lock) T(x, '拿着话筒的才能写', 640, 500, 42); return
    }
    const two = s.i >= 2, spl = s.i === 3 || s.i === 5 || s.i === 8 || (s.i === 4 && s.v.m === 1), now = 860, sp = 120, lane = (Y: number, n: string) => { box(x, 190, Y - 58, 1000, 116, 12, K.ink); T(x, n, 170, Y + 12, 34, K.silk, 'right', 'b', 600) }
    const y1 = two ? 420 : 330, y0 = 230; if (two) lane(y0, '核心 0'); lane(y1, two ? '核心 1' : 'loop')
    x.save(); x.beginPath(); x.rect(196, 60, 988, 500); x.clip()
    const block = (Y: number, t0: number, d: number, c: string, n: string) => { const X0 = now + (t0 - now0) * sp; if (X0 > 1240 || X0 + d * sp < 150) return; box(x, X0, Y - 44, d * sp - 6, 88, 8, c); if (n) T(x, n, X0 + (d * sp) / 2, Y + 13, 36, c === K.red ? K.silk : K.ink, 'center', 'b', 600) }
    const k0 = Math.floor(now0 / per) - 1; let busy = false
    for (let k = k0; k < k0 + 4; k++) { const t0 = k * per; block(spl ? lerp(y1, y0, ease(m.mv)) : y1, t0, 2.6, K.red, '上网'); if (!spl && now0 >= t0 && now0 < t0 + 2.6) busy = true; for (let q = 0; q < 13; q++) { const t = t0 + q * 0.4; if (spl || q * 0.4 >= 2.6) block(y1, t + 0.05, 0.22, K.volt, '') } }
    x.restore(); path(x, [now, two ? 150 : 250, now, two ? 500 : 412], K.silk, 6); T(x, '现在', now, two ? 140 : 238, 30)
    if (s.i === 4 && !s.v.m && m.hold) glow(x, 760, 420, 170, K.volt, 0.35)
    const lit = !busy && ((now0 % 0.4) + 0.4) % 0.4 < 0.2; led(x, 640, two ? 560 : 520, lit ? 1 : 0, K.volt, 0.62); T(x, busy ? '灯停住了' : '灯在闪', 740, two ? 566 : 526, 38, busy ? K.red : K.volt, 'left', 'b', 600)
  },
}
