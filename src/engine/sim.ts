import { compile } from '../cpp/compiler'
import { CompileError } from '../cpp/lexer'
import { makeLib } from '../cpp/lib'
import { JsonRef, VM, type FnRef, type Module } from '../cpp/vm'
import { Solver } from './circuit'
import { Net } from './net'
import { nodeOf, Nets } from './netlist'
import { PARTS } from './parts'
import { grey, hear, paint } from './senses'
import type { Circuit, Inst, PartDef, PartState } from './types'

export type Alert = { id: string; level: 'info' | 'warn' | 'danger'; title: string; text: string; part?: string; line?: number }
export type PartRT = { inst: Inst; def: PartDef; st: PartState }
type Pin = { clk?: boolean; num: number; mode: number; out: number; hz: number; duty: number; pwm: boolean; servo: number; f: number; node: number; net: string | null; i: number; hot: number; dead: boolean; noise: number; last: number; toneOff: number; riseAt: number; freq: number; bits: number }

export const DT = 1e-4
/** 摄像头座在板子里接好的引脚（CAMERA_MODEL_WROVER_KIT），插上摄像头就不能再派别的用场 */
export const CAM_PINS = { pin_pwdn: -1, pin_reset: -1, pin_xclk: 21, pin_sccb_sda: 26, pin_sccb_scl: 27, pin_d7: 35, pin_d6: 34, pin_d5: 39, pin_d4: 36, pin_d3: 19, pin_d2: 18, pin_d1: 5, pin_d0: 4, pin_vsync: 25, pin_href: 23, pin_pclk: 22 }
export type Frame = { w: number; h: number; fmt: number; torn: boolean; rgba: () => Uint8ClampedArray }
type Eye = { w: number; h: number; fmt: number; q: number; latest: boolean; count: number; out: number; torn: boolean; last: number; free: number }
const ESP_ADC1 = new Set([32, 33, 34, 35, 36, 39]), ESP_ADC2 = new Set([0, 2, 4, 12, 13, 14, 15, 25, 26, 27])

export function pinNumber(type: string, id: string): number {
  if (id.startsWith('GND') || ['5V', '3V3', 'VIN', 'RESET', 'EN', 'AREF', 'IOREF'].includes(id)) return -1
  if (type === 'uno') { if (id[0] === 'A') return 14 + Number(id.slice(1)); if (id === 'SDA') return 18; if (id === 'SCL') return 19 }
  return Number(id)
}
export function pinId(type: string, num: number): string { return type === 'uno' && num >= 14 ? 'A' + (num - 14) : String(num) }

export class Sim {
  solver: Solver
  nets: Nets
  parts = new Map<string, PartRT>()
  mcu: PartRT | null = null
  board: 'uno' | 'esp32' | null = null
  time = 0
  mod: Module | null = null
  vm: VM | null = null
  error: { line: number; msg: string; tip?: string } | null = null
  alerts = new Map<string, Alert>()
  world = { soil: true }
  net: Net
  wires: { id: string; a: number; b: number; i: number }[] = []
  pins = new Map<number, Pin>()
  probes: { a: string; b?: string; na: number; nb: number; buf: Float32Array }[] = []
  head = 0
  serialOut = ''
  serialVer = 0
  serialIn: number[] = []
  serialBaud = 0
  monitorBaud = 0 // 0 = 自动跟随
  private txEnd = 0
  adcBits: number
  pwmBits = 8
  i2c = { sda: 21, scl: 22, on: false }
  cpuMhz = 240
  nvs: Record<string, any> = {}
  wakeTimer = 0
  wakePin: { pin: number; level: number } | null = null
  wakeCause = 0
  sleeping = false
  private wakeAt = Infinity
  private rtc: Record<string, any> = {}
  private isrs = new Map<number, { fn: FnRef; mode: number; last: number }>()
  private bootAt = 0
  private dirty = true
  boots = 0
  tripped = false
  speedNow = 1
  /** 平均电流（mA）的低通值，用来估算电池寿命 */
  mA = 0
  mAsum = 0

  constructor(public circuit: Circuit, code: string | null) {
    this.nets = new Nets(circuit)
    this.net = new Net((id, lv, t, x) => this.alert(id, lv, t, x))
    const mcuInst = circuit.parts.find(p => PARTS[p.type].kind === 'mcu')
    const batt = circuit.parts.find(p => p.type === 'battery')
    const ref = mcuInst ? mcuInst.id + '.GND' : batt ? nodeOf(circuit, batt.id + '.n') : '@none'
    this.solver = new Solver(ref)
    this.board = (mcuInst?.type as any) ?? null
    this.adcBits = this.board === 'esp32' ? 12 : 10

    for (const inst of circuit.parts) {
      const rt: PartRT = { inst: { ...inst, props: { ...inst.props } }, def: PARTS[inst.type], st: {} }
      this.parts.set(inst.id, rt)
      if (rt.def.kind === 'mcu') { this.mcu = rt; continue }
      rt.def.build?.({ s: this.solver, n: p => this.solver.node(nodeOf(circuit, inst.id + '.' + p, this.nets.byId)), inst: rt.inst, st: rt.st, sim: this })
    }
    for (const w of circuit.wires) {
      const a = nodeOf(circuit, w.a, this.nets.byId), b = nodeOf(circuit, w.b, this.nets.byId)
      const rec = { id: w.id, a: this.solver.node(a), b: this.solver.node(b), i: 0 }
      this.wires.push(rec)
      if (rec.a === rec.b) continue
      this.solver.elements.push({
        stamp: s => s.g(rec.a, rec.b, 50),
        commit: s => { const i = (s.v(rec.a) - s.v(rec.b)) * 50; rec.i += (i - rec.i) * 0.006 },
      })
    }
    if (this.mcu) this.buildMcu()
    this.solver.finalize()

    if (code !== null && this.board) {
      try { this.mod = compile(code, this.board, makeLib(this.board)); for (const w of this.mod.warnings) this.alerts.set('c' + w.line + w.title, { id: 'c' + w.line + w.title, level: 'warn', title: w.title, text: w.text, line: w.line }) }
      catch (e) {
        if (e instanceof CompileError) this.error = { line: e.line, msg: e.message, tip: e.tip }
        else { this.error = { line: 1, msg: '编译器没看懂这段代码', tip: String((e as Error).message) }; console.warn(e) }
      }
    }
  }

  /* ————— 元件查询 ————— */
  partsOf(type: string) { return [...this.parts.values()].filter(p => p.inst.type === type) }
  part(id: string) { return this.parts.get(id) }
  setProp(id: string, key: string, v: any) { const p = this.parts.get(id); if (p) p.inst.props[key] = v }
  press(id: string, on: boolean) { const p = this.parts.get(id); if (p) p.st.pressed = on }
  volt(term: string) { return this.solver.voltage(nodeOf(this.circuit, term, this.nets.byId)) }
  alert(id: string, level: Alert['level'], title: string, text: string, part?: string, line?: number) { if (!this.alerts.has(id)) this.alerts.set(id, { id, level, title, text, part, line }) }
  burn(inst: Inst, title: string, text: string) {
    const st = this.parts.get(inst.id)!.st
    if (st.burned) return
    st.burned = true; st.burnAt = this.time
    this.alerts.delete('burn-' + inst.id)
    this.alert('burn-' + inst.id, 'danger', title, text, inst.id)
  }

  /* ————— 主板电气 ————— */
  private buildMcu() {
    const { solver: S, mcu, board } = this
    const id = mcu!.inst.id, st = mcu!.st, uno = board === 'uno'
    const n5 = S.node(id + '.' + (uno ? '5V' : 'VIN')), n3 = S.node(id + '.3V3')
    st.i5 = 0; st.i3 = 0
    // 稳压源有三个区：正常供电 / 限流 / 被反灌截止。只允许在相邻区之间切换，牛顿迭代才不会来回跳
    const limited = (node: number, volts: () => number, r: number, max: number, key: string) => {
      let mode = 0
      return {
        nonlinear: true,
        stamp: (s: Solver) => {
          const V = volts(), v = s.v(node), i = (V - v) / r
          if (mode === 0) { if (i > max) mode = 1; else if (i < -2e-3) mode = 2 } else if (mode === 1) { if (i < max) mode = 0 } else if (v < V) mode = 0
          if (V < 0.1 || mode === 2) s.g(node, -1, 1e-7)
          else if (mode === 0) s.source(node, -1, V, r)
          else { s.g(node, -1, 0.02); s.i(-1, node, max + V * 0.02) }
        },
        commit: (s: Solver) => { const V = volts(), d = V - s.v(node); st[key] = V < 0.1 || mode === 2 ? 0 : mode === 0 ? Math.max(0, d / r) : max + d * 0.02 },
      }
    }
    const nVin = uno ? S.node(id + '.VIN') : -2
    let vin = 0
    const v5src = () => (this.tripped ? 0 : mcu!.inst.props.usb ? 5 : uno && vin > 6 ? Math.min(5, vin - 1.1) : 0)
    S.elements.push(limited(n5, v5src, 0.12, 0.9, 'i5'))
    S.elements.push(limited(n3, () => { const v = S.v(n5); return v > 4.2 ? 3.3 : Math.max(0, v - 0.9) }, 0.1, uno ? 0.15 : 0.6, 'i3'))
    if (nVin >= 0) S.elements.push({ stamp: s => { s.g(nVin, -1, 1e-6); if (!mcu!.inst.props.usb && vin > 6) s.i(nVin, -1, st.i5) }, commit: s => { vin = s.v(nVin) } })
    let low = 0, over = 0, spike = 0
    S.elements.push({
      stamp: s => {
        s.i(n5, -1, s.v(n5) > 0.5 ? st.i3 : 0)
        const active = this.powered && !this.sleeping
        if (uno) s.g(n5, -1, active ? 0.045 / 5 : 1e-5)
        else s.g(n3, -1, this.sleeping ? 1e-5 / 3.3 : active ? (((this.net.up(this.time * 1e6) || this.net.ssid ? 0.11 + spike : 0.045) + (this.eye ? 0.09 : 0)) / 3.3) : 1e-5)
      },
      commit: s => {
        spike = !uno && this.net.ssid && Math.floor(this.time * 1000) % 100 < 6 ? 0.16 : 0
        const v = s.v(uno ? n5 : n3), min = uno ? 4.0 : 2.75
        st.v5 = s.v(n5); st.v3 = s.v(n3)
        const total = st.i5 * 1000
        this.mA += (total - this.mA) * 0.002
        this.mAsum += total * s.dt
        over = Math.max(0, over + (st.i5 > 0.88 ? s.dt : -s.dt))
        if (over > 0.04 && !this.tripped) {
          this.tripped = true
          this.alert('short', 'danger', '短路了，USB 口自动断电保护', '5V 和 GND 之间几乎没有电阻，电流太大。真实的电脑会提示“USB 设备耗电过多”。检查有没有一根线把电源正极直接接到了 GND。', id)
        }
        low = v < min ? low + s.dt : 0
        if (this.vm && this.powered && low > 0.0008) this.brownout()
      },
    })
    // 用到的引脚
    const used = new Set<string>()
    for (const w of this.circuit.wires) for (const t of [w.a, w.b]) if (t.startsWith(id + '.')) used.add(nodeOf(this.circuit, t, this.nets.byId).slice(id.length + 1))
    const max = uno ? 20 : 40
    for (let k = 0; k < max; k++) {
      const pid = pinId(board!, k)
      const on = used.has(pid)
      const p: Pin = { num: k, mode: 0, out: 0, hz: 0, duty: 0, pwm: false, servo: 0, f: 0, node: on ? S.node(id + '.' + pid) : -2, net: on ? this.nets.net(id + '.' + pid) : null, i: 0, hot: 0, dead: false, noise: Math.random(), last: 0, toneOff: Infinity, riseAt: 0, freq: 0, bits: 8 }
      this.pins.set(k, p)
      if (!on) continue
      const RO = uno ? 25 : 30
      S.elements.push({
        stamp: s => {
          const nv = uno ? n5 : n3
          if (p.dead || !this.powered) { s.g(p.node, -1, 1e-8); return }
          if (p.clk) { s.source(p.node, -1, s.v(nv) / 2, RO); return }
          if (p.mode === 1) { if (p.f > 0) s.g(nv, p.node, p.f / RO); if (p.f < 1) s.g(p.node, -1, (1 - p.f) / RO); return }
          const vcc = s.v(nv)
          s.g(p.node, -1, 1.2e-8); s.i(-1, p.node, 1.2e-8 * vcc * p.noise)
          if (p.mode === 2) s.g(nv, p.node, 1 / 35000)
          if (p.mode === 3) s.g(p.node, -1, 1 / 45000)
        },
        commit: s => {
          const v = s.v(p.node), vcc = s.v(uno ? n5 : n3)
          p.i = p.mode === 1 && this.powered ? (p.f * (vcc - v) - (1 - p.f) * v) / RO : 0
          const a = Math.abs(p.i)
          p.hot = Math.max(0, p.hot + (a > 0.075 ? s.dt : -s.dt))
          if (a > 0.042) this.alert('pin-over-' + k, 'warn', `${uno ? '' : 'GPIO '}${pid} 号引脚在硬撑`, `它正在输出 ${(a * 1000).toFixed(0)} mA。单个引脚的极限是 40 mA，建议控制在 20 mA 以内。马达、灯带这类大胃口要用三极管、MOS 管或独立电源来带。`, id)
          if (p.hot > 0.5 && !p.dead) { p.dead = true; this.alert('pin-dead-' + k, 'danger', `${pid} 号引脚烧掉了`, '大电流持续了半秒，这个引脚内部的晶体管已经损坏。沙盒里重新运行就会换一块新板子，现实里就得换芯片了。', id) }
          if (!uno && p.mode !== 1 && v > 3.75) this.alert('overvolt-' + k, 'danger', `GPIO ${pid} 收到了 ${v.toFixed(1)}V`, 'ESP32 的引脚只能承受 3.3V，5V 信号会慢慢甚至立刻烧坏它。用两个电阻分压（例如 1 kΩ 和 2 kΩ），或者改用 3.3V 供电的模块。', id)
        },
      })
    }
  }

  get powered() {
    const st = this.mcu?.st
    return !!st && !this.tripped && (this.board === 'uno' ? st.v5 > 3.6 : st.v3 > 2.6)
  }
  private brownout() {
    const uno = this.board === 'uno'
    if (!uno) this.rawSerial('\r\nBrownout detector was triggered\r\n\r\nets Jul 29 2019 12:21:46\r\nrst:0xc (SW_CPU_RESET),boot:0x13\r\n')
    this.alert('brownout', 'warn', '供电不足，板子重启了', `电压被大电流设备拉低到了 ${(uno ? this.mcu!.st.v5 : this.mcu!.st.v3).toFixed(1)}V。马达、舵机、灯带应该用独立电源供电，并且与板子共地。`, this.mcu!.inst.id)
    this.vm = null; this.bootAt = this.time + 0.4; this.resetPins(); this.net.reset()
  }
  private resetPins() { for (const p of this.pins.values()) { p.mode = 0; p.out = 0; p.pwm = false; p.servo = 0; p.f = 0; p.hz = 0; p.freq = 0; p.bits = 8; p.clk = false } this.trains = []; this.eye = null; this.isrs.clear(); this.dirty = true; this.serialBaud = 0; this.i2c = { sda: 21, scl: 22, on: false } }

  private boot() {
    if (!this.mod) return
    if (this.board === 'esp32') {
      const p12 = this.pins.get(12)!
      if (p12.node >= -1 && this.solver.v(p12.node) > 1.8) {
        this.rawSerial('rst:0x10 (RTCWDT_RTC_RESET),boot:0x33 (SPI_FAST_FLASH_BOOT)\r\nflash read err, 1000\r\nets_main.c 371\r\n')
        this.alert('strap12', 'danger', 'GPIO12 在开机时被拉高，ESP32 启动不了', 'GPIO12 是“启动配置引脚”，上电瞬间如果是高电平，芯片会用错误的电压去读闪存。把这根线换到 GPIO13、14、25、26、27、32、33 这些安全的引脚。', this.mcu!.inst.id)
        this.bootAt = this.time + 0.8
        return
      }
    }
    this.boots++
    this.sleeping = false
    this.resetPins()
    this.vm = new VM(this.mod, this, this.board === 'uno' ? 16 : 32, this.time * 1e6)
    // 深睡眠唤醒后，RTC 内存里的变量还在
    if (Object.keys(this.rtc).length) {
      const vm = this.vm, rtc = this.rtc
      const G = this.mod.globals.filter(g => g.rtc)
      vm.run(vm.boot + 1e-6)
      const t = vm.threads[0]
      let guard = 0
      while (t.frames.length > 1 && t.frames.some(f => f.fn === vm.mod.fns[vm.mod.init]) && guard++ < 1e5) vm.run(t.t + 1)
      for (const g of G) if (g.name in rtc) vm.G[g.slot] = rtc[g.name]
    }
  }
  reboot(reason: string) { this.rawSerial(`\r\nrst:0xc (${reason})\r\n`); this.vm && (this.vm.halted = 'reboot'); this.vm = null; this.bootAt = this.time + 0.15; this.wakeCause = 0; this.rtc = {}; this.resetPins(); this.net.reset() }
  deepSleep(vm: VM) {
    this.rtc = {}
    for (const g of this.mod!.globals) if (g.rtc) this.rtc[g.name] = vm.G[g.slot]
    vm.halted = 'sleep'
    this.sleeping = true
    this.wakeAt = this.wakeTimer ? this.time + this.wakeTimer / 1e6 : Infinity
    if (!this.wakeTimer && !this.wakePin) this.alert('sleep-forever', 'warn', '它睡着了，而且没人叫它', '进入深度睡眠前要先设置唤醒方式，例如 esp_sleep_enable_timer_wakeup(微秒);')
    const wp = this.wakePin
    this.resetPins(); this.net.reset()
    this.wakePin = wp
    this.vm = null
  }

  /* ————— 供虚拟机调用的硬件接口 ————— */
  private pin(p: number): Pin | undefined {
    const q = this.pins.get(p)
    if (!q) this.alert('nopin' + p, 'warn', `没有 ${p} 号引脚`, this.board === 'uno' ? 'UNO 的数字引脚是 0–13，模拟引脚是 A0–A5。' : 'ESP32 的 GPIO 编号是 0–39，而且并不连续。', undefined, this.vm?.line)
    return q
  }
  pinMode(n: number, mode: number) {
    const p = this.pin(n)
    if (!p) return
    if (this.board === 'esp32') {
      if (n >= 6 && n <= 11) { this.alert('flash' + n, 'danger', `GPIO ${n} 不能用`, 'GPIO 6 到 11 连着存放程序的闪存，一动它就会死机重启。', undefined, this.vm?.line); return }
      if (n >= 34 && mode !== 0) { this.alert('inonly' + n, 'warn', `GPIO ${n} 只能当输入`, mode === 1 ? '34、35、36、39 这四个引脚内部没有输出电路，点不亮任何东西。换成 25、26、27、32、33 等引脚。' : '34、35、36、39 内部没有上拉和下拉电阻，需要自己在外面接一个。', undefined, this.vm?.line); if (mode === 1) return; mode = 0 }
    }
    if (mode === 3 && this.board === 'uno') return
    p.mode = mode; p.pwm = false; p.clk = false; p.f = p.out; this.dirty = true
  }
  digitalWrite(n: number, v: number) {
    const p = this.pin(n)
    if (!p) return
    v = v ? 1 : 0
    p.pwm = false; p.hz = 0; p.servo = 0
    if (p.mode !== 1) {
      if (this.board === 'uno') p.mode = v ? 2 : 0 // AVR：对输入引脚写 HIGH 等于打开上拉
      if (v) this.alert('nomode' + n, 'warn', `${n} 号引脚还没设成输出`, `忘了在 setup() 里写 pinMode(${n}, OUTPUT);。没有这句，引脚只能送出一丁点电流，LED 会非常暗或者完全不亮。`, undefined, this.vm?.line)
      this.dirty = true
      return
    }
    if (v !== p.out) {
      const now = this.vm?.now ?? 0
      if (v) p.riseAt = now
      else if (now - p.riseAt >= 8 && p.net) for (const u of this.partsOf('ultrasonic')) if (u.st.powered && this.linked(u.inst.id + '.trig', p.net)) { u.st.trigAt = now; const t = now / 1e6 + 0.00045; u.st.echoStart = t; u.st.echoEnd = t + (u.inst.props.cm * 58.3) / 1e6; u.st.pings = (u.st.pings ?? 0) + 1 }
      p.out = v; p.f = v; this.dirty = true
    }
  }
  private settle() { if (!this.dirty) return; const s = this.solver, dt = s.dt; s.dt = 2e-6; s.solve(); s.dt = dt; this.dirty = false }
  digitalRead(n: number): number {
    if (this.board === 'uno' && n < 0) return 0
    const p = this.pin(n)
    if (!p) return 0
    if (p.mode === 1) return p.out
    if (p.node < -1) { if (p.mode === 2) return 1; if (p.mode === 3) return 0; return Math.sin(this.time * 314) + Math.random() - 0.5 > 0 ? 1 : 0 }
    this.settle()
    return this.level(p)
  }
  private level(p: Pin): number {
    const v = this.solver.v(p.node), uno = this.board === 'uno'
    if (v > (uno ? 3 : 2.3)) p.last = 1; else if (v < (uno ? 1.5 : 0.9)) p.last = 0
    return p.last
  }
  analogVolts(n: number): number {
    if (this.board === 'uno' && n < 6) n += 14
    const p = this.pin(n)
    if (!p) return 0
    if (this.board === 'esp32') {
      if (!ESP_ADC1.has(n) && !ESP_ADC2.has(n)) { this.alert('noadc' + n, 'warn', `GPIO ${n} 不能读模拟电压`, '在经典 ESP32 上，用 32、33、34、35、36（VP）、39（VN）来读模拟信号最稳妥。', undefined, this.vm?.line); return 0 }
      if (ESP_ADC2.has(n) && this.net.ssid) { this.alert('adc2' + n, 'warn', `开着 WiFi 时，GPIO ${n} 读不了模拟值`, '它属于 ADC2，而 ADC2 会被 WiFi 占用。把传感器换到 32、33、34、35、36、39 这几个 ADC1 引脚。', undefined, this.vm?.line); return 0 }
    } else if (n < 14) return 0
    if (p.node < -1) return 1.4 + Math.sin(this.time * 314) * 0.6 + Math.random() * 0.8
    this.settle()
    return Math.max(0, this.solver.v(p.node))
  }
  analogRead(n: number): number {
    const full = 2 ** this.adcBits - 1, vref = this.board === 'uno' ? this.mcu!.st.v5 : 3.3
    const x = (this.analogVolts(n) / vref) * full + (Math.random() - 0.5) * (this.board === 'esp32' ? 14 : 1.4)
    return Math.max(0, Math.min(full, Math.round(x)))
  }
  private setPwm(n: number, duty: number, hz: number) {
    const p = this.pin(n)
    if (!p || p.mode === 0 && n >= 34 && this.board === 'esp32') return
    p.mode = 1; p.servo = 0; p.duty = Math.max(0, Math.min(1, duty)); p.hz = hz
    p.pwm = p.duty > 0 && p.duty < 1; p.out = p.duty >= 1 ? 1 : 0; p.f = p.out; this.dirty = true
  }
  analogWrite(n: number, d: number) {
    if (this.board === 'uno' && ![3, 5, 6, 9, 10, 11].includes(n)) {
      this.alert('nopwm' + n, 'warn', `${n} 号引脚不支持 analogWrite`, 'UNO 只有标了波浪线 ~ 的 3、5、6、9、10、11 号引脚能输出 PWM。其他引脚只会变成全开或全关。', undefined, this.vm?.line)
      return this.setPwm(n, d >= 128 ? 1 : 0, 490)
    }
    const full = this.board === 'uno' ? 255 : 2 ** this.pwmBits - 1
    if (d > full) this.alert('pwmover', 'warn', 'analogWrite 的值超出了范围', `这里最大是 ${full}，代码里给了 ${d}。${this.board === 'uno' ? 'analogRead 的结果是 0–1023，要先除以 4 或者用 map() 换算。' : 'ESP32 的 analogRead 是 0–4095，要先用 map() 换算到 0–255。'}`, undefined, this.vm?.line)
    this.setPwm(n, (this.board === 'uno' ? d & 255 : Math.min(d, full)) / full, this.board === 'uno' ? (n === 5 || n === 6 ? 980 : 490) : 1000)
  }
  ledc(n: number, hz: number, bits: number) { const p = this.pin(n); if (p) { p.freq = hz; p.bits = bits; p.mode = 1 } }
  ledcWrite(n: number, d: number) { const p = this.pin(n); if (!p) return; if (!p.freq) { this.alert('ledc' + n, 'warn', '还没有 ledcAttach', `先在 setup() 里写 ledcAttach(${n}, 5000, 8);`); return } this.setPwm(n, d / (2 ** p.bits - 1), Math.min(p.freq, 5000)) }
  /** 一刻不停的高速时钟，比仿真的一步还快，按平均值算：一半的电压 */
  clock(n: number) { const p = this.pin(n); if (p) { this.pinMode(n, 1); p.clk = true; p.f = 0.5 } }
  tone(n: number, hz: number, ms?: number) {
    const p = this.pin(n)
    if (!p) return
    if (hz <= 0) { p.pwm = false; p.hz = 0; p.f = 0; p.out = 0; p.toneOff = Infinity } else { p.mode = 1; p.pwm = true; p.duty = 0.5; p.hz = hz; p.toneOff = ms ? this.time + ms / 1000 : Infinity }
    this.dirty = true
  }
  servo(n: number, us: number) { const p = this.pin(n); if (!p) return; p.mode = 1; p.servo = us; p.pwm = us > 0; p.hz = 50; p.duty = us / 20000 }
  /** Stepper 库：一口气走很多步。每一步该在什么时候换线圈先排好，时间到了再换 */
  private trains: { pins: number[]; n: number; dir: number; left: number; next: number; gap: number }[] = []
  stepTrain(pins: number[], n: number, dir: number, left: number, next: number, gap: number) { this.trains.push({ pins, n, dir, left, next, gap }) }
  private runTrains(until: number) {
    if (!this.trains.length) return
    for (const t of this.trains) while (t.left > 0 && t.next < until) {
      t.n += t.dir; t.left--; t.next += t.gap
      const k = ((t.n % 4) + 4) % 4, on = t.pins.length === 2 ? [[0, 1], [1, 1], [1, 0], [0, 0]][k] : [[1, 0, 1, 0], [0, 1, 1, 0], [0, 1, 0, 1], [1, 0, 0, 1]][k]
      t.pins.forEach((p, i) => this.digitalWrite(p, on[i]))
    }
    this.trains = this.trains.filter(t => t.left > 0)
  }
  /** 两个网络相连，或者只隔着一个电阻（分压、串联保护电阻） */
  linked(term: string, net: string): boolean {
    const t = this.nets.net(term)
    if (t === net) return true
    for (const r of this.partsOf('resistor')) { const a = this.nets.net(r.inst.id + '.a'), b = this.nets.net(r.inst.id + '.b'); if ((a === t && b === net) || (b === t && a === net)) return true }
    return false
  }
  servoPulse(id: string, pin: string): number { for (const p of this.pins.values()) if (p.servo && p.net && this.linked(id + '.' + pin, p.net)) return p.servo; return 0 }
  buzzHz(id: string): number { for (const p of this.pins.values()) if (p.pwm && p.net && p.hz > 30 && !p.servo && (this.linked(id + '.p', p.net) || this.linked(id + '.n', p.net))) return p.hz; return 0 }
  pulseIn(vm: VM, n: number, _lv: number, timeout: number): number {
    const p = this.pin(n)
    if (p?.net) for (const u of this.partsOf('ultrasonic')) {
      if (!this.linked(u.inst.id + '.echo', p.net)) continue
      if (!u.st.powered) { this.alert('hc-power', 'warn', '超声波模块没有通电', 'HC-SR04 需要 5V。检查 VCC 和 GND 两根线。', u.inst.id); break }
      if (u.st.trigAt !== undefined && vm.now - u.st.trigAt < 50000) { const d = u.inst.props.cm * 58.3 * (1 + (Math.random() - 0.5) * 0.012); u.st.trigAt = undefined; vm.sleep(450 + d); return Math.round(d) }
      this.alert('hc-trig', 'warn', '超声波模块没有收到触发信号', '测距前要先让 TRIG 引脚保持 10 微秒的高电平。检查 TRIG 线接的引脚和代码里写的是不是同一个。', u.inst.id)
    }
    vm.sleep(timeout)
    return 0
  }
  attach(n: number, fn: FnRef | null, mode: number) { const p = this.pins.get(n); if (!p) return; if (fn) this.isrs.set(n, { fn, mode, last: this.digitalRead(n) }); else this.isrs.delete(n) }
  dhtRead(n: number) {
    const p = this.pin(n)
    for (const d of this.partsOf('dht')) if (p?.net && this.linked(d.inst.id + '.data', p.net)) { if (d.st.powered) return d.inst.props; this.alert('dht-power', 'warn', '温湿度传感器没有通电', '检查它的 VCC 和 GND。', d.inst.id); return null }
    this.alert('dht-nc', 'warn', '读不到温湿度传感器，得到了 nan', `代码在 ${n} 号引脚上找 DHT22，但那里没有接它的 DATA 线。nan 的意思是“不是一个数字”。`, undefined, this.vm?.line)
    return null
  }
  i2cFind(addr: number): PartRT | null {
    const [sda, scl] = this.board === 'uno' ? [18, 19] : [this.i2c.sda, this.i2c.scl]
    const a = this.pins.get(sda)?.net, k = this.pins.get(scl)?.net
    for (const o of this.partsOf('oled')) {
      const s = this.nets.net(o.inst.id + '.sda'), c = this.nets.net(o.inst.id + '.scl')
      if (o.st.powered && s === k && c === a && a) this.alert('i2c-swap', 'warn', 'SDA 和 SCL 接反了', `把这两根线对调：屏幕的 SDA 接 ${pinId(this.board!, sda)}，SCL 接 ${pinId(this.board!, scl)}。接反不会烧坏，只是谁也听不懂谁。`, o.inst.id)
      if (o.st.powered && s === a && c === k && a && k && o.inst.props.addr === addr) return o
    }
    return null
  }
  oledShow(d: any) {
    const o = this.i2cFind(d.addr)
    if (o) { o.st.fb = d.fb.slice(); o.st.fw = d.w; o.st.inv = d.inv; o.st.ver = (o.st.ver ?? 0) + 1; return }
    const any = this.partsOf('oled')[0]
    if (!any) return this.alert('oled-none', 'warn', '没有找到 OLED 屏幕', '代码在往屏幕上画东西，但电路里还没有 OLED。')
    if (!any.st.powered) return this.alert('oled-power', 'warn', '屏幕没有通电', '检查 OLED 的 VCC 和 GND。', any.inst.id)
    if (any.inst.props.addr !== d.addr) this.alert('oled-addr', 'warn', '屏幕的 I²C 地址对不上', `代码在呼叫 0x${d.addr.toString(16).toUpperCase()}，这块屏幕的地址是 0x${any.inst.props.addr.toString(16).toUpperCase()}。真机上可以用“I²C 扫描器”程序查出地址。`, any.inst.id)
    else this.alert('oled-wire', 'warn', '屏幕没有回应', `检查 SDA 和 SCL 两根线，在${this.board === 'uno' ? ' UNO 上是 A4（SDA）和 A5（SCL）' : ' ESP32 上默认是 GPIO 21（SDA）和 22（SCL）'}。`, any.inst.id)
  }
  /** I²S 麦克风：三根线都对上了，才取得到声音；对不上就是一串 0，和真机一样 */
  micRead(o: { bclk: number; ws: number; din: number; slot: number; rate: number }, from: number, n: number): number[] {
    const none = () => new Array(n).fill(0), net = (p: number) => this.pins.get(p)?.net ?? null, m = this.partsOf('mic')[0]
    if (!m) { this.alert('mic-none', 'warn', '没有找到麦克风', '代码在听声音，但台面上还没有麦克风。', undefined, this.vm?.line); return none() }
    const on = (pin: string, p: number) => { const t = net(p); return !!t && this.linked(m.inst.id + '.' + pin, t) }
    if (on('sck', o.ws) && on('ws', o.bclk)) { this.alert('mic-swap', 'warn', 'SCK 和 WS 接反了', '一根打拍子，一根换左右，对调过来就好。', m.inst.id); return none() }
    const miss = ([['sck', o.bclk, 'SCK（打拍子）'], ['ws', o.ws, 'WS（换左右）'], ['sd', o.din, 'SD（送数据）']] as const).find(([k, p]) => !on(k, p))
    if (miss) { this.alert('mic-wire', 'warn', '麦克风读出来全是 0', `代码说 ${miss[2]} 在 ${miss[1]} 号引脚，可那里没有接到麦克风。setPins 的顺序是：SCK、WS、喇叭、SD。`, m.inst.id); return none() }
    if (!m.st.powered) { this.alert('mic-power', 'warn', '麦克风没有通电', 'VDD 接 3.3V，GND 接 GND。', m.inst.id); return none() }
    if (!(o.slot & (m.st.right ? 2 : 1))) { this.alert('mic-side', 'warn', '听错了边，读出来全是 0', `L/R 接的是${m.st.right ? ' 3.3V，它在右声道说话' : ' GND，它在左声道说话'}，代码却在听另一边。改接 L/R，或者改代码里的声道。`, m.inst.id); return none() }
    m.st.read += n
    return hear(m.inst.props.src, from, n, o.rate, m.st.clapAt)
  }

  /* ————— 摄像头 ————— */
  eye: Eye | null = null
  /** 返回 ESP-IDF 的错误码，0 是成功 */
  eyeOpen(c: Record<string, number>, size: [number, number]): number {
    const m = this.partsOf('camera')[0], P: Record<string, number> = CAM_PINS
    if (this.eye) return 0x103
    if (!m) { this.alert('cam-none', 'warn', '没有找到摄像头', '代码在找摄像头，但台面上还没有。从元件盒里拿一个。'); return 0x105 }
    if (!m.inst.props.seat) { this.alert('cam-seat', 'warn', '板子找不到摄像头，报了 0x105', '最常见的原因是排线没插紧。先断电，掀起卡扣，把排线平着推到底，再扣回去。', m.inst.id); return 0x105 }
    const bad = Object.keys(P).filter(k => (c[k] ?? 0) !== P[k])
    if (bad.length) this.alert('cam-pins', 'warn', '引脚表和这块板子对不上', `${bad[0]} 应该是 ${P[bad[0]]}，代码里写的是 ${c[bad[0]] ?? 0}。摄像头座在板子里已经接死了，照厂家给的表抄就行。`, m.inst.id)
    if (bad.some(k => /xclk|sccb|pwdn|reset/.test(k))) return 0x105
    if (![0, 3, 4].includes(c.pixel_format)) return 0x106
    this.eye = { w: size[0], h: size[1], fmt: c.pixel_format, q: Math.max(4, c.jpeg_quality || 12), latest: c.grab_mode === 1, count: Math.max(1, c.fb_count), out: 0, torn: bad.length > 0, last: -1, free: this.vm?.now ?? 0 }
    m.st.on = true
    return 0
  }
  /** 取一张照片。数字表示还要等多少微秒 */
  eyeShot(now: number): Uint8Array | number {
    const e = this.eye!, gap = e.w <= 400 ? 40000 : e.w <= 800 ? 80000 : 160000, m = this.partsOf('camera')[0]
    // 总是给最新的一张；或者先把上次还回来的空位拍满，那张可能已经旧了
    const k = e.latest ? Math.floor(now / gap) : Math.ceil(e.free / gap)
    if (k <= e.last || k * gap > now) return Math.max(k, e.last + 1) * gap - now
    e.last = k; e.out++
    const t = (k * gap) / 1e6, view = m?.inst.props.view ?? 'dark', jpeg = e.fmt === 4, live = view === 'live' ? paint('live', t, e.w, e.h) : null, { w, h } = e
    const rgba = () => live ?? paint(view, t, w, h, jpeg)
    const buf = jpeg ? new Uint8Array(Math.round(w * h * 0.1 * (12 / e.q) ** 0.6 * (0.96 + ((k * 7) % 9) / 100))) : e.fmt === 3 ? grey(rgba()) : new Uint8Array(w * h * 2)
    if (jpeg) { buf[0] = 0xff; buf[1] = 0xd8; buf[buf.length - 2] = 0xff; buf[buf.length - 1] = 0xd9 }
    else if (e.fmt === 0) { const p = rgba(); for (let i = 0; i < w * h; i++) { const v = ((p[i * 4] >> 3) << 11) | ((p[i * 4 + 1] >> 2) << 5) | (p[i * 4 + 2] >> 3); buf[i * 2] = v >> 8; buf[i * 2 + 1] = v & 255 } }
    if (e.torn) for (let i = 0; i < buf.length; i++) buf[i] ^= (i * 89) & 0xb4
    if (m) { m.st.shots = (m.st.shots ?? 0) + 1; m.st.w = w; m.st.h = h }
    ;(buf as any).frame = { w, h, fmt: e.fmt, torn: e.torn, rgba } satisfies Frame
    return buf
  }
  neoShow(o: any) {
    const p = this.pins.get(o.pin)
    for (const n of this.partsOf('neopixel')) if (p?.net && this.linked(n.inst.id + '.din', p.net)) {
      if (!n.st.powered) return this.alert('neo-power', 'warn', '彩灯条没有通电', '检查它的 5V 和 GND。', n.inst.id)
      n.st.px = Array.from({ length: n.inst.props.count }, (_, i) => { const c = o.px[i] ?? 0, k = o.br / 255; return (Math.round(((c >> 16) & 255) * k) << 16) | (Math.round(((c >> 8) & 255) * k) << 8) | Math.round((c & 255) * k) })
      n.st.ver = (n.st.ver ?? 0) + 1
      return
    }
    if (this.partsOf('neopixel').length) this.alert('neo-nc', 'warn', '彩灯条没收到数据', `代码用的是 ${o.pin} 号引脚，检查 DIN 是不是接在它上面。`)
  }

  /* ————— 串口 ————— */
  serialBegin(b: number) { this.serialBaud = b }
  serialPrint(vm: VM, s: string) {
    if (!this.serialBaud) { this.alert('serial-begin', 'warn', '串口还没打开', '在 setup() 里加上 Serial.begin(9600);，否则什么都收不到。', undefined, vm.line); return }
    const us = 1e7 / this.serialBaud, cap = (this.board === 'uno' ? 64 : 256) * us
    this.txEnd = Math.max(this.txEnd, vm.now) + s.length * us
    if (this.txEnd - vm.now > cap) vm.sleep(this.txEnd - vm.now - cap)
    if (this.monitorBaud && this.monitorBaud !== this.serialBaud) { s = [...s].map(c => (c === '\n' ? (Math.random() < 0.3 ? '\n' : '⸮') : '⸮�x`~ø?¿'[Math.floor(Math.random() * 8)])).join(''); this.alert('baud', 'warn', '串口监视器里是乱码', `代码用的波特率是 ${this.serialBaud}，监视器设成了 ${this.monitorBaud}。两边必须一致。`) }
    this.rawSerial(s)
  }
  rawSerial(s: string) { this.serialOut += s; this.serialVer++; if (this.serialOut.length > 24000) this.serialOut = this.serialOut.slice(-16000) }
  serialSend(s: string) { for (const b of new TextEncoder().encode(s)) this.serialIn.push(b) }

  /* ————— 仪表 ————— */
  addProbe(a: string, b?: string) { const g = (t: string) => this.solver.index.get(nodeOf(this.circuit, t, this.nets.byId)) ?? -3; const p = { a, b, na: g(a), nb: b ? g(b) : -1, buf: new Float32Array(16384) }; this.probes.push(p); return p }
  /** 欧姆档：断电后注入一点点电流，看两端电压 */
  static ohms(c: Circuit, a: string, b: string): number {
    const parts = c.parts.filter(p => PARTS[p.type].kind !== 'mcu').map(p => ({ ...p }))
    const cc: Circuit = { parts, wires: c.wires }
    const nets = new Nets(c)
    const na = nodeOf(c, a, nets.byId), nb = nodeOf(c, b, nets.byId)
    if (na === nb) return 0
    const S = new Solver(nb)
    const fake: any = { burn() {}, alert() {}, partsOf: () => [], servoPulse: () => 0, world: {} }
    for (const p of parts) if (['resistor', 'pot', 'ldr', 'ntc', 'button', 'bulb', 'buzzer', 'motor'].includes(p.type)) PARTS[p.type].build!({ s: S, n: x => S.node(nodeOf(cc, p.id + '.' + x, nets.byId)), inst: p, st: { pressed: p.props.__pressed, contact: p.props.__pressed }, sim: fake })
    for (const w of c.wires) { const x = S.node(nodeOf(c, w.a, nets.byId)), y = S.node(nodeOf(c, w.b, nets.byId)); if (x !== y) S.elements.push({ stamp: s => s.g(x, y, 50) }) }
    const k = S.node(na), I = 1e-6
    S.elements.push({ stamp: s => s.i(-1, k, I) })
    S.finalize(); S.dt = 1; S.solve()
    const r = S.v(k) / I
    return r > 5e7 ? Infinity : Math.max(0, r)
  }

  /* ————— 时间推进 ————— */
  step(dt = DT) {
    const t0 = this.time * 1e6, t1 = (this.time + dt) * 1e6
    if (this.mcu && this.mod) {
      if (!this.vm && !this.sleeping && this.time >= this.bootAt && this.powered && this.time > 0.002) this.boot()
      if (this.sleeping) {
        if (this.time >= this.wakeAt) { this.wakeCause = 4; this.sleeping = false; this.boot() }
        else if (this.wakePin) { const p = this.pins.get(this.wakePin.pin); if (p && p.node >= -1 && this.time > 0.01) { p.mode = this.wakePin.level ? 3 : 2; if (this.level(p) === this.wakePin.level && (this.solver.v(p.node) > 2.3) === !!this.wakePin.level) { this.wakeCause = 2; this.sleeping = false; this.boot() } } }
      }
      if (this.vm && this.powered) {
        for (const [n, r] of this.isrs) {
          const l = this.pins.get(n)!.node < -1 ? (this.pins.get(n)!.mode === 2 ? 1 : 0) : this.level(this.pins.get(n)!)
          if (l !== r.last) { r.last = l; if (r.mode === 1 || (r.mode === 2 && l) || (r.mode === 3 && !l)) this.vm.interrupt(r.fn, t0) }
        }
        this.vm.run(t1); this.runTrains(t1)
        for (const [k, h] of this.vm?.hints ?? []) if (!this.alerts.has('h' + k)) this.alert('h' + k, k === 'halt' ? 'danger' : 'warn', h.title, h.text, undefined, h.line)
      }
    }
    for (const p of this.pins.values()) {
      if (p.toneOff < this.time) { p.toneOff = Infinity; p.pwm = false; p.f = 0; p.hz = 0; p.out = 0 }
      if (p.pwm && p.mode === 1) { const a = (this.time * p.hz) % 1, b = a + dt * p.hz, H = (x: number) => Math.floor(x) * p.duty + Math.min(x - Math.floor(x), p.duty); p.f = (H(b) - H(a)) / (b - a) }
      else if (p.mode === 0 && p.node >= -1 && Math.random() < 0.08) p.noise = Math.max(0, Math.min(1, 0.45 + 0.4 * Math.sin(this.time * 314) + (Math.random() - 0.5) * 0.5))
    }
    this.solver.step(dt)
    this.dirty = false
    this.time += dt
    for (const p of this.probes) p.buf[this.head & 16383] = p.na === -3 ? NaN : this.solver.v(p.na) - (p.nb === -3 ? 0 : this.solver.v(p.nb))
    this.head++
    this.track(dt)
  }

  /** 记录 LED 的亮灭节奏，实验目标用它来判断“有没有按 1 秒闪烁” */
  private trackT = 0
  private track(dt: number) {
    this.trackT += dt
    if (this.trackT < 0.001) return
    this.trackT = 0
    for (const p of this.parts.values()) if (p.inst.type === 'led') {
      const st = p.st, on = (st.iAvg ?? 0) > 0.0012
      if (on !== st.lit) { st.lit = on; (st.flips ??= []).push(this.time); if (st.flips.length > 40) st.flips.shift() }
      const lv = st.iAvg ?? 0
      ;(st.hist ??= []).push(lv); if (st.hist.length > 4000) st.hist.splice(0, 1000)
    }
  }

  /** 按真实时间推进；机器跟不上时放慢，绝不卡界面 */
  advance(ms: number, speed = 1, budget = 11): number {
    const end = this.time + (ms / 1000) * speed
    const t0 = performance.now(), s0 = this.time
    let k = 0
    while (this.time < end - 1e-9) {
      this.step(Math.min(DT, end - this.time < DT ? DT : DT))
      if (this.vm?.broke) break
      if ((++k & 15) === 0 && performance.now() - t0 > budget) break
    }
    const r = (this.time - s0) / Math.max(1e-9, (ms / 1000) * speed)
    this.speedNow += (Math.min(1, r) - this.speedNow) * 0.1
    return r
  }
  /** 单步：运行到代码的下一行 */
  stepLine(maxSec = 6) {
    if (!this.vm) { while (!this.vm && this.time < 1) this.step(); if (!this.vm) return }
    this.vm.breakOnLine = true; this.vm.broke = false
    const end = this.time + maxSec
    const t0 = performance.now()
    while (this.vm && !this.vm.broke && !this.vm.halted && this.time < end && performance.now() - t0 < 400) this.step()
    if (this.vm) { this.vm.breakOnLine = false; this.vm.broke = false }
  }

  /** 变量监视 */
  watch(): { name: string; value: string; type: string }[] {
    if (!this.vm || !this.mod) return []
    const show = (v: any, d = 0): string => {
      if (typeof v === 'number') return Number.isInteger(v) ? String(v) : v.toFixed(2)
      if (typeof v === 'string') return JSON.stringify(v.length > 28 ? v.slice(0, 28) + '…' : v)
      if (v instanceof JsonRef) return v.toString().slice(0, 40)
      if (Array.isArray(v)) return d > 1 ? '…' : '{' + v.slice(0, 8).map(x => show(x, d + 1)).join(', ') + (v.length > 8 ? ', …' : '') + '}'
      return v?.json !== undefined ? JSON.stringify(v.json).slice(0, 60) : '对象'
    }
    return this.mod.globals.filter(g => g.name && !g.isConst && g.ty.k !== 'obj').map(g => ({ name: g.name, value: g.ty.k === 'bool' ? (this.vm!.G[g.slot] ? 'true' : 'false') : show(this.vm!.G[g.slot]), type: g.ty.k }))
  }
}
