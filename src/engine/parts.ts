import { ledIs, stampDiode, diodeIV } from './circuit'
import type { BuildCtx, Inst, PartDef, PinDef } from './types'

export const LED_COLORS: Record<string, { name: string; hex: string; vf: number }> = {
  red: { name: '红', hex: '#ff3b2f', vf: 1.9 },
  yellow: { name: '黄', hex: '#ffc21a', vf: 2.0 },
  green: { name: '绿', hex: '#2fd06a', vf: 2.2 },
  blue: { name: '蓝', hex: '#3d7bff', vf: 3.0 },
  white: { name: '白', hex: '#fff6e0', vf: 3.0 },
}

const R_OPTS = [10, 47, 100, 220, 330, 470, 1000, 2200, 4700, 10000, 47000, 100000]
export const fmtOhm = (r: number) => (r >= 1e6 ? r / 1e6 + ' MΩ' : r >= 1000 ? r / 1000 + ' kΩ' : r + ' Ω')
export const fmtFarad = (f: number) => (f >= 1e-3 ? f * 1e3 + ' mF' : f >= 1e-6 ? +(f * 1e6).toFixed(2) + ' µF' : +(f * 1e9).toFixed(1) + ' nF')

const smooth = (st: any, key: string, v: number, dt: number, tau = 0.03) => {
  st[key] = (st[key] ?? v) + (v - (st[key] ?? v)) * Math.min(1, dt / tau)
}

/** 普通电阻类元件：阻值由函数实时给出 */
function resistive(c: BuildCtx, a: string, b: string, r: () => number, watt = 0) {
  const na = c.n(a), nb = c.n(b)
  let hot = 0
  c.s.elements.push({
    stamp: s => s.g(na, nb, c.st.burned ? 1e-9 : 1 / Math.max(r(), 0.01)),
    commit: s => {
      const v = s.v(na) - s.v(nb)
      const i = c.st.burned ? 0 : v / Math.max(r(), 0.01)
      c.st.i = i
      c.st.v = v
      smooth(c.st, 'iAvg', i, s.dt)
      if (watt) {
        const p = Math.abs(v * i)
        smooth(c.st, 'p', p, s.dt, 0.2)
        hot = Math.max(0, hot + (p > watt ? s.dt * (p / watt - 1) : -s.dt))
        c.st.hot = Math.min(1, p / watt)
        if (hot > 1.2 && !c.st.burned) c.sim.burn(c.inst, '电阻烧焦了', `它承受了 ${p.toFixed(1)} 瓦的功率，而普通小电阻只能承受 ${watt} 瓦。阻值太小，或者直接跨在了电源两端。`)
      }
    },
  })
}

const isEsp = (s: any) => s.sim.mcu?.type === 'esp32'

export const PARTS: Record<string, PartDef> = {
  resistor: {
    type: 'resistor', name: '电阻', what: '限制电流，像水管里的窄口', kind: 'flex', group: '基础',
    pins: [{ id: 'a', label: '一端', x: 0, y: 0 }, { id: 'b', label: '另一端', x: 0, y: 0 }],
    w: 4, h: 1, span: [4, 0], defaults: { ohms: 220 },
    props: [{ key: 'ohms', label: '阻值', kind: 'choice', options: R_OPTS.map(v => ({ v, label: fmtOhm(v) })), live: true }],
    build: c => resistive(c, 'a', 'b', () => c.inst.props.ohms, 0.5),
  },
  led: {
    type: 'led', name: 'LED', what: '发光二极管，电流只能从长脚流向短脚', kind: 'flex', group: '基础',
    pins: [{ id: 'a', label: '长脚（正极）', x: 0, y: 0 }, { id: 'k', label: '短脚（负极）', x: 0, y: 0 }],
    w: 1, h: 1, span: [1, 0], defaults: { color: 'red' },
    props: [{ key: 'color', label: '颜色', kind: 'choice', options: Object.entries(LED_COLORS).map(([v, o]) => ({ v, label: o.name })), live: true }],
    build: c => {
      const a = c.n('a'), k = c.n('k')
      let over = 0
      c.s.elements.push({
        nonlinear: true,
        stamp: s => {
          if (c.st.burned) return s.g(a, k, 1e-9)
          const vf = LED_COLORS[c.inst.props.color]?.vf ?? 2
          stampDiode(s, a, k, ledIs(vf), 0.05, 8)
        },
        commit: s => {
          const vf = LED_COLORS[c.inst.props.color]?.vf ?? 2
          const v = s.v(a) - s.v(k)
          const i = c.st.burned ? 0 : diodeIV(v, ledIs(vf), 0.05, 8)[0]
          c.st.i = i; c.st.v = v
          smooth(c.st, 'iAvg', i, s.dt)
          over = Math.max(0, over + (c.st.iAvg! > 0.045 ? s.dt : -s.dt))
          if (over > 0.35) c.sim.burn(c.inst, 'LED 烧坏了', `流过它的电流达到 ${(c.st.iAvg! * 1000).toFixed(0)} mA，而它只能长期承受约 20 mA。串一个 220 Ω 到 1 kΩ 的电阻就不会烧。`)
        },
      })
    },
  },
  diode: {
    type: 'diode', name: '二极管', what: '电流的单向阀，有银环的一端是负极', kind: 'flex', group: '基础',
    pins: [{ id: 'a', label: '正极', x: 0, y: 0 }, { id: 'k', label: '负极（银环）', x: 0, y: 0 }],
    w: 3, h: 1, span: [3, 0], defaults: {},
    build: c => {
      const a = c.n('a'), k = c.n('k')
      c.s.elements.push({
        nonlinear: true,
        stamp: s => { stampDiode(s, a, k, 1e-9, 0.047, 0.05) },
        commit: s => {
          c.st.v = s.v(a) - s.v(k)
          c.st.i = diodeIV(c.st.v, 1e-9, 0.047, 0.05)[0]
          smooth(c.st, 'iAvg', c.st.i!, s.dt)
        },
      })
    },
  },
  capacitor: {
    type: 'capacitor', name: '电解电容', what: '一只小水桶，把电存起来，抹平波动', kind: 'flex', group: '基础', dynamic: true,
    pins: [{ id: 'a', label: '正极（长脚）', x: 0, y: 0 }, { id: 'k', label: '负极（白条）', x: 0, y: 0 }],
    w: 1, h: 1, span: [1, 0], defaults: { farads: 1e-4 },
    props: [{ key: 'farads', label: '容量', kind: 'choice', options: [1e-6, 1e-5, 4.7e-5, 1e-4, 4.7e-4, 1e-3].map(v => ({ v, label: fmtFarad(v) })), live: true }],
    build: c => {
      const a = c.n('a'), k = c.n('k')
      const C = () => c.inst.props.farads as number
      let vc = c.st.vc ?? 0, rev = 0
      const ESR = 0.05
      c.s.elements.push({
        stamp: s => {
          const g = 1 / (ESR + s.dt / C())
          s.g(a, k, g)
          s.i(a, k, -g * vc)
        },
        commit: s => {
          const v = s.v(a) - s.v(k)
          const i = (v - vc) / (ESR + s.dt / C())
          vc += (i * s.dt) / C()
          c.st.vc = vc; c.st.i = i; c.st.v = v
          smooth(c.st, 'iAvg', i, s.dt)
          rev = Math.max(0, rev + (v < -1.2 ? s.dt : -s.dt))
          if (rev > 0.6 && !c.st.burned) c.sim.burn(c.inst, '电容鼓包了', '电解电容有正负极，接反会发热甚至炸开。有白条的一侧是负极，要接 GND。')
        },
      })
    },
  },
  ldr: {
    type: 'ldr', name: '光敏电阻', what: '越亮，阻值越小', kind: 'flex', group: '传感',
    pins: [{ id: 'a', label: '一端', x: 0, y: 0 }, { id: 'b', label: '另一端', x: 0, y: 0 }],
    w: 2, h: 1, span: [2, 0], defaults: { light: 55 },
    props: [{ key: 'light', label: '环境光', kind: 'range', min: 0, max: 100, step: 1, unit: '%', live: true }],
    build: c => resistive(c, 'a', 'b', () => 200000 * Math.pow(0.9405, c.inst.props.light) + 300),
  },
  ntc: {
    type: 'ntc', name: '热敏电阻', what: '10 kΩ NTC，越热阻值越小', kind: 'flex', group: '传感',
    pins: [{ id: 'a', label: '一端', x: 0, y: 0 }, { id: 'b', label: '另一端', x: 0, y: 0 }],
    w: 2, h: 1, span: [2, 0], defaults: { temp: 25 },
    props: [{ key: 'temp', label: '温度', kind: 'range', min: -10, max: 80, step: 1, unit: '°C', live: true }],
    build: c => resistive(c, 'a', 'b', () => 10000 * Math.exp(3950 * (1 / (c.inst.props.temp + 273.15) - 1 / 298.15))),
  },
  button: {
    type: 'button', name: '按键', what: '按下时左右两侧接通', kind: 'grid', group: '控制',
    pins: [{ id: 'a1', label: '左侧', x: 0, y: 0 }, { id: 'b1', label: '右侧', x: 2, y: 0 }, { id: 'a2', label: '左侧', x: 0, y: 3 }, { id: 'b2', label: '右侧', x: 2, y: 3 }],
    w: 2, h: 3, defaults: { bounce: true },
    props: [{ key: 'bounce', label: '触点抖动', kind: 'choice', options: [{ v: true, label: '真实（会抖）' }, { v: false, label: '理想（不抖）' }], live: true }],
    build: c => {
      const p = ['a1', 'a2', 'b1', 'b2'].map(c.n)
      c.s.elements.push({
        stamp: s => {
          s.g(p[0], p[1], 50); s.g(p[2], p[3], 50)
          s.g(p[0], p[2], c.st.contact ? 20 : 1e-11)
        },
        commit: s => {
          // 真实按键在闭合/断开后的约 5ms 里会弹跳几次
          const want = !!c.st.pressed
          if (want !== c.st.lastWant) { c.st.lastWant = want; c.st.edgeAt = s.time }
          const t = s.time - (c.st.edgeAt ?? -1)
          const bouncing = c.inst.props.bounce && t < 0.006 && c.st.edgeAt !== undefined
          c.st.contact = bouncing ? (Math.sin(t * 5200) + Math.sin(t * 9100) * 0.6 > 0.1) === want : want
          c.st.i = c.st.contact ? (s.v(p[0]) - s.v(p[2])) * 20 : 0
        },
      })
    },
  },
  pot: {
    type: 'pot', name: '电位器', what: '旋钮分压器：中间脚输出 0 到满电压', kind: 'grid', group: '控制',
    pins: [{ id: '1', label: '左脚', x: 0, y: 0 }, { id: 'w', label: '中间脚（滑片）', x: 2, y: 0 }, { id: '2', label: '右脚', x: 4, y: 0 }],
    w: 4, h: 4, defaults: { pos: 50, ohms: 10000 },
    props: [
      { key: 'pos', label: '旋钮位置', kind: 'range', min: 0, max: 100, step: 1, unit: '%', live: true },
      { key: 'ohms', label: '总阻值', kind: 'choice', options: [1000, 10000, 100000].map(v => ({ v, label: fmtOhm(v) })), live: true },
    ],
    build: c => {
      const a = c.n('1'), w = c.n('w'), b = c.n('2')
      const r = () => { const R = c.inst.props.ohms, x = c.inst.props.pos / 100; return [Math.max(R * x, 1), Math.max(R * (1 - x), 1)] }
      c.s.elements.push({
        stamp: s => { const [r1, r2] = r(); s.g(a, w, 1 / r1); s.g(w, b, 1 / r2) },
        commit: s => { const [r1] = r(); c.st.i = (s.v(a) - s.v(w)) / r1; smooth(c.st, 'iAvg', c.st.i!, s.dt) },
      })
    },
  },
  npn: {
    type: 'npn', name: '三极管 S8050', what: '小电流控制大电流的开关（NPN）', kind: 'grid', group: '控制',
    pins: [{ id: 'e', label: 'E 发射极', x: 0, y: 0 }, { id: 'b', label: 'B 基极', x: 1, y: 0 }, { id: 'c', label: 'C 集电极', x: 2, y: 0 }],
    w: 2, h: 2, defaults: {},
    build: c => {
      const e = c.n('e'), b = c.n('b'), cc = c.n('c')
      const IS = 1e-14, VT = 0.02585, RB = 4, BETA = 160
      const calc = (vbe: number, vce: number) => {
        const [ib] = diodeIV(vbe, IS / 10, VT, RB)
        const sat = vce > 0 ? 1 - Math.exp(-vce / 0.07) : Math.max(-1, vce / 0.07)
        return [ib, Math.min(BETA * ib, 0.8) * sat]
      }
      c.s.elements.push({
        nonlinear: true,
        stamp: s => {
          const vbe = Math.min(s.v(b) - s.v(e), 6), vce = s.v(cc) - s.v(e), d = 1e-5
          const [ib, ic] = calc(vbe, vce)
          const [ib2, ic2] = calc(vbe + d, vce)
          const ic3 = calc(vbe, vce + d)[1]
          const gbe = Math.max((ib2 - ib) / d, 1e-12), gm = (ic2 - ic) / d, go = Math.max((ic3 - ic) / d, 1e-9)
          s.g(b, e, gbe); s.i(b, e, ib - gbe * vbe)
          s.gm(cc, e, b, e, gm); s.g(cc, e, go)
          s.i(cc, e, ic - gm * vbe - go * vce)
        },
        commit: s => {
          const [ib, ic] = calc(s.v(b) - s.v(e), s.v(cc) - s.v(e))
          c.st.i = ic; c.st.ib = ib; smooth(c.st, 'iAvg', ic, s.dt)
        },
      })
    },
  },
  nmos: {
    type: 'nmos', name: 'MOS 管 IRLZ44N', what: '电压控制的大电流开关，3.3V 就能打开', kind: 'grid', group: '控制',
    pins: [{ id: 'g', label: 'G 栅极', x: 0, y: 0 }, { id: 'd', label: 'D 漏极', x: 1, y: 0 }, { id: 's', label: 'S 源极', x: 2, y: 0 }],
    w: 2, h: 3, defaults: {}, dynamic: true,
    build: c => {
      const g = c.n('g'), d = c.n('d'), so = c.n('s')
      const VTH = 1.7, K = 4
      let vg = 0 // 栅极电荷：悬空时会记住电压，于是“幽灵导通”
      const id = (vgs: number, vds: number) => {
        const ov = vgs - VTH
        if (ov <= 0) return Math.max(0, vds) * 1e-9
        const x = Math.max(vds, 0)
        return x < ov ? K * (ov * x - (x * x) / 2) : (K / 2) * ov * ov * (1 + 0.01 * (x - ov))
      }
      c.s.elements.push({
        nonlinear: true,
        stamp: s => {
          const cg = 2e-9 / s.dt
          s.g(g, so, cg + 5e-9); s.i(g, so, -cg * vg)
          const vgs = s.v(g) - s.v(so), vds = s.v(d) - s.v(so), e = 1e-5
          const i0 = id(vgs, vds), gm = (id(vgs + e, vds) - i0) / e, go = Math.max((id(vgs, vds + e) - i0) / e, 1e-9)
          s.gm(d, so, g, so, gm); s.g(d, so, go)
          s.i(d, so, i0 - gm * vgs - go * vds)
          stampDiode(s, so, d, 1e-11, 0.03, 0.05)
          if (vds > 55) { s.g(d, so, 10); s.i(d, so, -550) } // 雪崩击穿钳位
        },
        commit: s => {
          vg = s.v(g) - s.v(so)
          const vds = s.v(d) - s.v(so)
          c.st.i = id(vg, vds); c.st.vds = vds; smooth(c.st, 'iAvg', c.st.i!, s.dt)
          if (vds > 30) c.st.spikes = (c.st.spikes ?? 0) + 1
          if ((c.st.spikes ?? 0) > 3) c.sim.alert('spike', 'warn', '关断瞬间出现了高压尖峰', '马达线圈断电时会产生反向高压，长期会打坏 MOS 管。给马达并联一个续流二极管，银环朝向电源正极。', c.inst.id)
        },
      })
    },
  },
  buzzer: {
    type: 'buzzer', name: '无源蜂鸣器', what: '给它多少赫兹的方波，它就唱多高的音', kind: 'grid', group: '输出',
    pins: [{ id: 'p', label: '＋', x: 0, y: 0 }, { id: 'n', label: '－', x: 3, y: 0 }],
    w: 3, h: 3, defaults: {},
    build: c => {
      const p = c.n('p'), n = c.n('n')
      c.s.elements.push({
        stamp: s => s.g(p, n, 1 / 150),
        commit: s => { c.st.v = s.v(p) - s.v(n); c.st.i = c.st.v / 150; smooth(c.st, 'iAvg', Math.abs(c.st.i!), s.dt) },
      })
    },
  },
  bulb: {
    type: 'bulb', name: '小灯泡', what: '一根会发光的电阻丝，不分正负', kind: 'module', group: '输出',
    pins: [{ id: 'a', label: '一端', x: 1, y: 6 }, { id: 'b', label: '另一端', x: 3, y: 6 }],
    w: 4, h: 6, defaults: { rated: 6 },
    build: c => resistive(c, 'a', 'b', () => 12 + 48 * Math.min(1, Math.abs(c.st.iAvg ?? 0) / 0.1)),
  },
  motor: {
    type: 'motor', name: '小风扇马达', what: '直流马达，要几百毫安，引脚带不动它', kind: 'module', group: '输出', dynamic: true,
    pins: [{ id: 'p', label: '＋', x: 3, y: 8 }, { id: 'n', label: '－', x: 5, y: 8 }],
    w: 8, h: 8, defaults: { skin: 'fan' },
    props: [{ key: 'skin', label: '外形', kind: 'choice', options: [{ v: 'fan', label: '风扇' }, { v: 'pump', label: '水泵' }] }],
    build: c => {
      const p = c.n('p'), n = c.n('n')
      const R = 9, L = 0.02, KE = 0.012
      let iL = 0, w = c.st.w ?? 0
      c.s.elements.push({
        // 后向欧拉电感 + 电阻 + 反电动势
        stamp: s => {
          const req = R + L / s.dt
          s.g(p, n, 1 / req)
          s.i(p, n, (iL * (L / s.dt) - KE * w) / req)
        },
        commit: s => {
          const v = s.v(p) - s.v(n)
          const req = R + L / s.dt
          iL = (v + iL * (L / s.dt) - KE * w) / req
          w += (iL * 26000 - w * 6.5 - Math.sign(w) * 90) * s.dt
          if (Math.abs(w) < 1) w = 0
          c.st.w = w; c.st.i = iL; c.st.v = v
          c.st.angle = (c.st.angle ?? 0) + w * s.dt
          smooth(c.st, 'iAvg', iL, s.dt)
        },
      })
    },
  },
  servo: {
    type: 'servo', name: '舵机 SG90', what: '告诉它角度，它就转到那里并守住', kind: 'module', group: '输出',
    pins: [{ id: 'gnd', label: 'GND（棕）', x: 2, y: 9 }, { id: 'vcc', label: '5V（红）', x: 3, y: 9 }, { id: 'sig', label: '信号（橙）', x: 4, y: 9 }],
    w: 8, h: 9, defaults: {},
    build: c => {
      const v = c.n('vcc'), g = c.n('gnd'), sg = c.n('sig')
      c.st.angle ??= 90
      c.s.elements.push({
        stamp: s => {
          s.g(sg, g, 1 / 100000)
          const on = s.v(v) - s.v(g) > 3
          s.g(v, g, on ? (c.st.moving ? 1 / 12 : 1 / 700) : 1e-6)
        },
        commit: s => {
          const vs = s.v(v) - s.v(g)
          c.st.powered = vs > 3.6
          c.st.i = vs * (c.st.moving ? 1 / 12 : 1 / 700); smooth(c.st, 'iAvg', c.st.i!, s.dt)
          const us = c.sim.servoPulse(c.inst.id, 'sig')
          if (us && c.st.powered) c.st.target = Math.max(0, Math.min(180, ((us - 544) / (2400 - 544)) * 180))
          const d = (c.st.target ?? c.st.angle) - c.st.angle
          c.st.moving = c.st.powered && Math.abs(d) > 0.6
          if (c.st.moving) c.st.angle += Math.sign(d) * Math.min(Math.abs(d), (400 * s.dt * Math.min(vs, 5)) / 5)
        },
      })
    },
  },
  stepper: {
    type: 'stepper', name: '步进电机 28BYJ-48', what: '给一下走一格，2048 格正好一圈。带 ULN2003 驱动板', kind: 'module', group: '输出',
    pins: [{ id: 'in1', label: 'IN1', x: 11, y: 10 }, { id: 'in2', label: 'IN2', x: 12, y: 10 }, { id: 'in3', label: 'IN3', x: 13, y: 10 }, { id: 'in4', label: 'IN4', x: 14, y: 10 }, { id: 'gnd', label: '－（GND）', x: 16, y: 10 }, { id: 'vcc', label: '＋（5V）', x: 17, y: 10 }],
    w: 19, h: 10, defaults: { jam: false },
    props: [{ key: 'jam', label: '转轴', kind: 'choice', options: [{ v: false, label: '没有阻挡' }, { v: true, label: '用手挡住' }], live: true }],
    build: c => {
      const v = c.n('vcc'), g = c.n('gnd'), I = ['in1', 'in2', 'in3', 'in4'].map(c.n), st = c.st
      // pos：转子实际走到第几格；goal：线圈要它走到第几格。0 是 A、B 两组同时通电的位置
      st.coil = [0, 0, 0, 0]; st.pos = 0; st.lost = 0; st.still = 0; st.idle = 0; st.rate = 0
      let goal = 0, at = 0, bad = 0, held = 0, null2 = false
      const wrap = (d: number) => ((((d + 2) % 4) + 4) % 4) - 2
      c.s.elements.push({
        stamp: s => { for (const k of I) s.g(k, g, 1 / 3900); s.g(v, g, Math.max(1e-6, st.coil.reduce((a: number, b: number) => a + b, 0) / 42)) },
        commit: s => {
          const vs = s.v(v) - s.v(g), on = I.map(k => (s.v(k) - s.v(g) > 2 && vs > 2.5 ? 1 : 0)), n = on[0] + on[1] + on[2] + on[3]
          const fx = on[0] - on[2], fy = on[1] - on[3], pull = Math.min(1, Math.hypot(fx, fy)) * Math.min(1.2, vs / 5), was = st.pos
          st.powered = vs > 2.5; st.i = Math.max(0, vs) * Math.max(1e-6, n / 42); smooth(st, 'iAvg', st.i, s.dt)
          if (on.some((q, k) => q !== st.coil[k])) {
            const none = n > 1 && pull < 0.5
            if (none && !null2) bad++ // 对面两组一起通电，力气抵消
            null2 = none
            if (pull > 0.5) {
              const d = wrap(Math.atan2(fy, fx) / (Math.PI / 2) - 0.5 - goal)
              if (Math.abs(d) > 1.9) { bad++; goal = st.pos + wrap(Math.atan2(fy, fx) / (Math.PI / 2) - 0.5 - st.pos) } else { goal += d; bad = Math.max(0, bad - 0.25); if (d) { st.gap = s.time - at; at = s.time } }
            }
            st.coil = on; st.idle = 0
          } else st.idle += s.dt
          if (c.inst.props.jam && !st.jam) held = st.pos
          st.jam = !!c.inst.props.jam
          if (pull > 0.2) st.pos += 748 * pull * Math.sin(((Math.atan2(fy, fx) / (Math.PI / 2) - 0.5 - st.pos) * Math.PI) / 2) * s.dt
          if (st.jam) st.pos = Math.max(held - 0.4, Math.min(held + 0.4, st.pos))
          st.angle = (st.pos / 2048) * 360
          st.rate += ((st.pos - was) / s.dt - st.rate) * Math.min(1, s.dt * 12)
          st.still = Math.abs(st.rate) < 3 ? st.still + s.dt : 0
          st.lost = Math.abs(goal - st.pos) > 2.5 ? Math.round(goal - st.pos) : 0
          if (bad >= 6) c.sim.alert('step-order', 'warn', '步进电机只抖不转', '线圈没有按 IN1、IN2、IN3、IN4 的顺序挨个通电，磁铁被来回拉扯。先查四根信号线的顺序。如果用的是 Stepper 库，引脚要写成 IN1、IN3、IN2、IN4，中间两个对调。', c.inst.id)
          else if (st.lost && st.jam) c.sim.alert('step-jam', 'info', '它被挡住了，自己却不知道', '代码照样在数步子，转轴并没有动。步进电机没有回报，丢掉的步数只能靠重新回零找回来。', c.inst.id)
          else if (st.lost && !c.sim.alerts.has('step-jam')) c.sim.alert('step-lost', 'warn', '步进电机跟不上，丢步了', `现在每 ${((st.gap ?? 0) * 1000).toFixed(1)} 毫秒就换一组线圈，磁铁还没转到位，下一组就亮了。这种小电机每一步至少留 2 毫秒，用 Stepper 库的话 setSpeed 不要超过 15。`, c.inst.id)
        },
      })
    },
  },
  ultrasonic: {
    type: 'ultrasonic', name: '超声波 HC-SR04', what: '喊一声，听回声，算出距离', kind: 'module', group: '传感',
    pins: [{ id: 'vcc', label: 'VCC 5V', x: 6, y: 8 }, { id: 'trig', label: 'TRIG 触发', x: 7, y: 8 }, { id: 'echo', label: 'ECHO 回声', x: 8, y: 8 }, { id: 'gnd', label: 'GND', x: 9, y: 8 }],
    w: 15, h: 8, defaults: { cm: 40 },
    props: [{ key: 'cm', label: '障碍物距离', kind: 'range', min: 3, max: 200, step: 1, unit: 'cm', live: true }],
    build: c => {
      const v = c.n('vcc'), g = c.n('gnd'), t = c.n('trig'), e = c.n('echo')
      c.s.elements.push({
        stamp: s => {
          s.g(v, g, 1 / 400); s.g(t, g, 1 / 50000)
          const hi = c.st.powered && s.time < (c.st.echoEnd ?? 0) && s.time >= (c.st.echoStart ?? 0)
          s.source(e, g, hi ? Math.min(5, c.st.vcc) : 0, 200)
        },
        commit: s => { c.st.vcc = s.v(v) - s.v(g); c.st.powered = c.st.vcc > 4.4; c.st.i = c.st.vcc / 400 },
      })
    },
  },
  dht: {
    type: 'dht', name: '温湿度 DHT22', what: '一根线报出温度和湿度', kind: 'module', group: '传感',
    pins: [{ id: 'vcc', label: 'VCC', x: 2, y: 9 }, { id: 'data', label: 'DATA 数据', x: 3, y: 9 }, { id: 'gnd', label: 'GND', x: 4, y: 9 }],
    w: 6, h: 9, defaults: { temp: 24, hum: 55 },
    props: [
      { key: 'temp', label: '温度', kind: 'range', min: -10, max: 60, step: 0.5, unit: '°C', live: true },
      { key: 'hum', label: '湿度', kind: 'range', min: 5, max: 99, step: 1, unit: '%', live: true },
    ],
    build: c => {
      const v = c.n('vcc'), g = c.n('gnd'), d = c.n('data')
      c.s.elements.push({
        stamp: s => { s.g(v, g, 1 / 3300); s.g(d, v, 1 / 10000) },
        commit: s => { c.st.vcc = s.v(v) - s.v(g); c.st.powered = c.st.vcc > 2.9; c.st.i = c.st.vcc / 3300 },
      })
    },
  },
  mic: {
    type: 'mic', name: '麦克风 INMP441', what: 'I²S 数字麦克风，每秒把声音量成上万个数字。只能用 3.3V', kind: 'module', group: '传感',
    pins: [{ id: 'sd', label: 'SD 数据', x: 1, y: 9 }, { id: 'vcc', label: 'VDD（3.3V）', x: 2, y: 9 }, { id: 'gnd', label: 'GND', x: 3, y: 9 }, { id: 'lr', label: 'L/R 左右', x: 4, y: 9 }, { id: 'ws', label: 'WS 换边', x: 5, y: 9 }, { id: 'sck', label: 'SCK 拍子', x: 6, y: 9 }],
    w: 7, h: 9, defaults: { src: 'quiet' },
    props: [
      { key: 'src', label: '周围', kind: 'choice', options: [{ v: 'quiet', label: '很安静' }, { v: 'talk', label: '有人说话' }, { v: 'live', label: '电脑的麦克风' }], live: true },
      { key: 'clap', label: '拍一下手', kind: 'act' },
    ],
    build: c => {
      const v = c.n('vcc'), g = c.n('gnd'), lr = c.n('lr'), sd = c.n('sd'), ws = c.n('ws'), k = c.n('sck'), st = c.st
      st.clapAt = -9; st.claps = 0; st.read = 0
      c.s.elements.push({
        stamp: s => { s.g(v, g, st.burned ? 1e-6 : 1 / 2350); s.g(lr, g, 1e-8); for (const x of [sd, ws, k]) s.g(x, g, 1e-7) },
        commit: s => {
          st.vcc = s.v(v) - s.v(g); st.powered = !st.burned && st.vcc > 1.62; st.right = s.v(lr) - s.v(g) > st.vcc / 2
          if (st.pressed) { st.pressed = false; st.clapAt = c.sim.time; st.claps++ }
          if (st.vcc > 4) c.sim.burn(c.inst, '麦克风烧掉了', `INMP441 最多只能承受 3.63V，它刚才接到了 ${st.vcc.toFixed(1)}V。改接 3.3V。`)
        },
      })
    },
  },
  camera: {
    type: 'camera', name: '摄像头 OV2640', what: '200 万像素，靠一条软排线插在带摄像头座的 ESP32 上', kind: 'module', group: '传感',
    pins: [], w: 13, h: 15, defaults: { seat: true, view: 'hall' },
    props: [
      { key: 'seat', label: '排线', kind: 'choice', options: [{ v: false, label: '没插紧' }, { v: true, label: '插好了' }] },
      { key: 'view', label: '镜头前', kind: 'choice', options: [{ v: 'hall', label: '空走廊' }, { v: 'cat', label: '猫走过' }, { v: 'dark', label: '关了灯' }, { v: 'live', label: '电脑的摄像头' }], live: true },
    ],
  },
  oled: {
    type: 'oled', name: 'OLED 屏幕', what: '128×64 像素的 SSD1306 小屏，I²C 接口', kind: 'module', group: '输出',
    pins: [{ id: 'gnd', label: 'GND', x: 4, y: 11 }, { id: 'vcc', label: 'VCC', x: 5, y: 11 }, { id: 'scl', label: 'SCL 时钟', x: 6, y: 11 }, { id: 'sda', label: 'SDA 数据', x: 7, y: 11 }],
    w: 11, h: 11, defaults: { addr: 0x3c },
    props: [{ key: 'addr', label: 'I²C 地址', kind: 'choice', options: [{ v: 0x3c, label: '0x3C' }, { v: 0x3d, label: '0x3D' }], live: true }],
    build: c => {
      const v = c.n('vcc'), g = c.n('gnd'), a = c.n('sda'), k = c.n('scl')
      c.s.elements.push({
        stamp: s => { s.g(v, g, 1 / 250); s.g(a, v, 1 / 4700); s.g(k, v, 1 / 4700) },
        commit: s => { c.st.vcc = s.v(v) - s.v(g); c.st.powered = c.st.vcc > 2.9; if (!c.st.powered) c.st.fb = null; c.st.i = c.st.vcc / 250 },
      })
    },
  },
  neopixel: {
    type: 'neopixel', name: '彩灯条 WS2812', what: '8 颗灯只用一根数据线，每颗单独调色', kind: 'module', group: '输出',
    pins: [{ id: 'vcc', label: '5V', x: 0, y: 1 }, { id: 'din', label: 'DIN 数据', x: 0, y: 2 }, { id: 'gnd', label: 'GND', x: 0, y: 3 }],
    w: 18, h: 4, defaults: { count: 8 },
    build: c => {
      const v = c.n('vcc'), g = c.n('gnd'), d = c.n('din')
      const load = () => { let sum = 0; for (const p of (c.st.px ?? []) as number[]) sum += ((p >> 16) & 255) + ((p >> 8) & 255) + (p & 255); return 0.008 + (sum / 255) * 0.02 }
      c.s.elements.push({
        stamp: s => { s.g(v, g, load() / 5); s.g(d, g, 1 / 100000) },
        commit: s => { c.st.vcc = s.v(v) - s.v(g); c.st.powered = c.st.vcc > 3.2; if (!c.st.powered) c.st.px = null; c.st.i = (load() * c.st.vcc) / 5; smooth(c.st, 'iAvg', c.st.i!, s.dt) },
      })
    },
  },
  relay: {
    type: 'relay', name: '继电器模块', what: '用小信号去拨动一个真正的大开关', kind: 'module', group: '输出',
    pins: [
      { id: 'vcc', label: 'VCC 5V', x: 1, y: 8 }, { id: 'gnd', label: 'GND', x: 2, y: 8 }, { id: 'in', label: 'IN 控制', x: 3, y: 8 },
      { id: 'no', label: 'NO 常开', x: 1, y: 0 }, { id: 'com', label: 'COM 公共', x: 3, y: 0 }, { id: 'nc', label: 'NC 常闭', x: 5, y: 0 },
    ],
    w: 6, h: 8, defaults: {},
    build: c => {
      const v = c.n('vcc'), g = c.n('gnd'), i = c.n('in'), no = c.n('no'), com = c.n('com'), nc = c.n('nc')
      c.s.elements.push({
        stamp: s => {
          s.g(i, g, 1 / 5000)
          s.g(v, g, c.st.on ? 1 / 70 : 1 / 5000)
          s.g(com, no, c.st.on ? 20 : 1e-11); s.g(com, nc, c.st.on ? 1e-11 : 20)
        },
        commit: s => {
          const was = !!c.st.on
          c.st.on = s.v(v) - s.v(g) > 3.8 && s.v(i) - s.v(g) > 2
          if (was !== c.st.on) c.st.clicks = (c.st.clicks ?? 0) + 1
          c.st.i = (s.v(v) - s.v(g)) * (c.st.on ? 1 / 70 : 1 / 5000)
        },
      })
    },
  },
  soil: {
    type: 'soil', name: '土壤湿度传感器', what: '插进花盆，越湿输出电压越低（电容式）', kind: 'module', group: '传感',
    pins: [{ id: 'gnd', label: 'GND', x: 1, y: 11 }, { id: 'vcc', label: 'VCC', x: 2, y: 11 }, { id: 'ao', label: 'AOUT 模拟输出', x: 3, y: 11 }],
    w: 4, h: 11, defaults: { wet: 30 },
    props: [{ key: 'wet', label: '土壤湿度', kind: 'range', min: 0, max: 100, step: 1, unit: '%', live: true }],
    build: c => {
      const v = c.n('vcc'), g = c.n('gnd'), a = c.n('ao')
      c.s.elements.push({
        stamp: s => { s.g(v, g, 1 / 1000); s.source(a, g, c.st.powered ? 2.9 - 1.6 * (c.inst.props.wet / 100) : 0, 1000) },
        commit: s => {
          c.st.vcc = s.v(v) - s.v(g); c.st.powered = c.st.vcc > 2.9; c.st.i = c.st.vcc / 1000
          // 水泵开着，土就会慢慢变湿；停了会慢慢变干
          const pump = c.sim.partsOf('motor').find(p => p.inst.props.skin === 'pump')
          if (pump && c.sim.world.soil) {
            const flow = Math.max(0, Math.min(1, (pump.st.w ?? 0) / 200))
            c.inst.props.wet = Math.max(0, Math.min(100, c.inst.props.wet + (flow * 14 - 0.8) * s.dt))
          }
        },
      })
    },
  },
  pir: {
    type: 'pir', name: '人体感应 PIR', what: '有人走过时输出高电平', kind: 'module', group: '传感',
    pins: [{ id: 'vcc', label: 'VCC 5V', x: 2, y: 8 }, { id: 'out', label: 'OUT 输出', x: 3, y: 8 }, { id: 'gnd', label: 'GND', x: 4, y: 8 }],
    w: 6, h: 8, defaults: { motion: false },
    props: [{ key: 'motion', label: '前面有人', kind: 'choice', options: [{ v: false, label: '没人' }, { v: true, label: '有人走过' }], live: true }],
    build: c => {
      const v = c.n('vcc'), g = c.n('gnd'), o = c.n('out')
      c.s.elements.push({
        stamp: s => { s.g(v, g, 1 / 8000); s.source(o, g, c.st.powered && c.inst.props.motion ? 3.3 : 0, 1000) },
        commit: s => { c.st.powered = s.v(v) - s.v(g) > 4.2; c.st.i = (s.v(v) - s.v(g)) / 8000 },
      })
    },
  },
  battery: {
    type: 'battery', name: '电池盒', what: '独立电源，带马达时很有用', kind: 'module', group: '供电',
    pins: [{ id: 'p', label: '＋ 正极', x: 3, y: 8 }, { id: 'n', label: '－ 负极', x: 5, y: 8 }],
    w: 8, h: 8, defaults: { kind: 'aa4' },
    props: [{ key: 'kind', label: '类型', kind: 'choice', live: true, options: [{ v: 'aa2', label: '2 节五号 3V' }, { v: 'aa4', label: '4 节五号 6V' }, { v: 'lipo', label: '锂电池 3.7V' }, { v: '9v', label: '9V 方块' }] }],
    build: c => {
      const p = c.n('p'), n = c.n('n')
      const T = { aa2: [3.0, 0.4], aa4: [6.0, 0.6], lipo: [3.9, 0.15], '9v': [9, 1.8] } as Record<string, [number, number]>
      let over = 0
      c.s.elements.push({
        stamp: s => { const [v, r] = T[c.inst.props.kind]; s.source(p, n, v, r) },
        commit: s => {
          const [v, r] = T[c.inst.props.kind]
          c.st.v = s.v(p) - s.v(n); c.st.i = (v - c.st.v) / r; smooth(c.st, 'iAvg', c.st.i!, s.dt)
          over = Math.max(0, over + (c.st.iAvg! > 2 ? s.dt : -s.dt))
          if (over > 0.3) c.sim.alert('batt-short', 'danger', '电池被短路了', '正极和负极之间几乎没有电阻，电池会迅速发烫，锂电池甚至会起火。先断开它，再检查哪根线直接连通了两极。', c.inst.id)
        },
      })
    },
  },
}

/* ————— 主板 ————— */

const unoTop: [string, string][] = [['SCL', 'SCL'], ['SDA', 'SDA'], ['AREF', 'AREF'], ['GND.1', 'GND'], ['13', '13'], ['12', '12'], ['11', '~11'], ['10', '~10'], ['9', '~9'], ['8', '8']]
const unoPins: PinDef[] = [
  ...unoTop.map(([id, label], i) => ({ id, label, x: 7.4 + i, y: 1 })),
  ...['7', '~6', '~5', '4', '~3', '2', 'TX1', 'RX0'].map((label, i) => ({ id: String(7 - i), label, x: 18 + i, y: 1 })),
  ...([['RESET', 'RESET'], ['3V3', '3.3V'], ['5V', '5V'], ['GND.2', 'GND'], ['GND.3', 'GND'], ['VIN', 'VIN']] as const).map(([id, label], i) => ({ id, label, x: 13 + i, y: 20 })),
  ...[0, 1, 2, 3, 4, 5].map(i => ({ id: 'A' + i, label: 'A' + i, x: 20 + i, y: 20 })),
]
const espTop = ['23', '22', '1', '3', '21', '19', '18', '5', '17', '16', '4', '2', '15', 'GND.1', '3V3']
const espBot = ['EN', '36', '39', '34', '35', '32', '33', '25', '26', '27', '14', '12', '13', 'GND.2', 'VIN']
const espLabel: Record<string, string> = { '1': 'TX0', '3': 'RX0', '17': 'TX2', '16': 'RX2', '36': 'VP', '39': 'VN', 'GND.1': 'GND', 'GND.2': 'GND', '3V3': '3V3', EN: 'EN', VIN: 'VIN' }
export const ESP_HINT: Record<string, string> = {
  '34': '只能当输入', '35': '只能当输入', '36': '只能当输入', '39': '只能当输入',
  '0': '启动时决定是否进入下载模式', '2': '连着板载蓝灯，启动时不能被拉高', '12': '启动时被拉高会导致无法开机', '15': '启动时有电平要求',
  '1': '串口 TX，和电脑通信用', '3': '串口 RX，和电脑通信用', '21': '默认 I²C SDA', '22': '默认 I²C SCL', '5': '启动时有电平要求',
}
const espPins: PinDef[] = [
  ...espTop.map((id, i) => ({ id, label: espLabel[id] ?? 'D' + id, x: 3 + i, y: 0.6, hint: ESP_HINT[id] })),
  ...espBot.map((id, i) => ({ id, label: espLabel[id] ?? 'D' + id, x: 3 + i, y: 10.6, hint: ESP_HINT[id] })),
]

PARTS.uno = { type: 'uno', name: 'Arduino UNO', what: '最经典的入门板，5V，皮实', kind: 'mcu', group: '主板', pins: unoPins, w: 27, h: 21, defaults: { usb: true } }
PARTS.esp32 = { type: 'esp32', name: 'ESP32 开发板', what: '自带 WiFi 和蓝牙，3.3V，双核', kind: 'mcu', group: '主板', pins: espPins, w: 21, h: 11.2, defaults: { usb: true } }

export const MCU_POS = { uno: { x: 2, y: 20 }, esp32: { x: 5, y: 21 } } as const

/** 把元件的引脚换算成台面坐标 */
export function pinPos(inst: Inst, pin: string): { x: number; y: number } {
  if (inst.ends) {
    const first = PARTS[inst.type].pins[0].id === pin
    return first ? { x: inst.ends[0], y: inst.ends[1] } : { x: inst.ends[2], y: inst.ends[3] }
  }
  const d = PARTS[inst.type].pins.find(p => p.id === pin)
  return d ? { x: inst.x + d.x, y: inst.y + d.y } : { x: inst.x, y: inst.y }
}

/** 主板上同名网络（几个 GND 在板内是连通的） */
export function pinNet(type: string, pin: string) {
  if (pin.startsWith('GND')) return 'GND'
  if (type === 'uno' && pin === 'SDA') return 'A4'
  if (type === 'uno' && pin === 'SCL') return 'A5'
  return pin
}
export { isEsp }
