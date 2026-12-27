import { useSyncExternalStore } from 'react'
import { diagnose } from '../engine/doctor'
import { holeAt, HOLE_BY_ID } from '../engine/geometry'
import { splitTerm } from '../engine/netlist'
import { MCU_POS, PARTS, pinPos } from '../engine/parts'
import { Sim, type Alert } from '../engine/sim'
import type { Circuit, Inst, Wire } from '../engine/types'

export type Sel = { kind: 'part' | 'wire'; id: string } | null
export type MeterMode = 'V' | 'A' | 'ohm' | 'beep'
export const WIRE_COLORS = ['#e23d36', '#1f2030', '#f0742b', '#f5b700', '#2e9e5b', '#2f6fe0', '#7a4bd0', '#f4f1ea']

const clone = (c: Circuit): Circuit => ({ parts: c.parts.map(p => ({ ...p, ends: p.ends && ([...p.ends] as any), props: { ...p.props } })), wires: c.wires.map(w => ({ ...w })) })
let uid = 1
export const newId = (t: string) => t + '_' + (uid++).toString(36) + Math.random().toString(36).slice(2, 5)

/** 某个孔里已经插了什么 */
export function occupant(c: Circuit, term: string, ignore?: string): { kind: 'wire' | 'part'; id: string; end?: 'a' | 'b' } | null {
  for (const w of c.wires) if (w.id !== ignore) { if (w.a === term) return { kind: 'wire', id: w.id, end: 'a' }; if (w.b === term) return { kind: 'wire', id: w.id, end: 'b' } }
  if (!term.includes('.')) for (const p of c.parts) {
    const d = PARTS[p.type]
    if (p.id === ignore || (d.kind !== 'flex' && d.kind !== 'grid')) continue
    for (const pin of d.pins) { const q = pinPos(p, pin.id); if (holeAt(q.x, q.y)?.id === term) return { kind: 'part', id: p.id } }
  }
  return null
}
export function termPos(c: Circuit, term: string): { x: number; y: number } | null {
  const t = splitTerm(term)
  if (!t) return HOLE_BY_ID.get(term) ?? null
  const p = c.parts.find(x => x.id === t.part)
  return p ? pinPos(p, t.pin) : null
}

export class LabStore {
  circuit: Circuit = { parts: [], wires: [] }
  code: string | null = null
  sim: Sim | null = null
  running = false
  speed = 1
  sel: Sel = null
  xray = false
  toast: { text: string; n: number } | null = null
  alerts: Alert[] = []
  meter: { on: boolean; mode: MeterMode; red: string | null; black: string | null; value: number } = { on: false, mode: 'V', red: null, black: null, value: NaN }
  scope: { ch: (string | null)[]; msPerDiv: number; picking: number | null; hold: boolean } = { ch: [null, null], msPerDiv: 5, picking: null, hold: false }
  undoS: Circuit[] = []
  redoS: Circuit[] = []
  codeRun: string | null = null
  dirtyCode = false
  ghost: { parts: Inst[]; wires: Wire[] } | null = null
  paused = false
  ver = 0
  ticks = new Set<() => void>()
  onEdit: (() => void) | null = null
  private subs = new Set<() => void>()
  private raf = 0
  private lastT = 0
  private slowT = 0
  private lastTouch = 0

  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f) } }
  snapshot = () => this.ver
  emit() { this.ver++; this.subs.forEach(f => f()) }

  load(c: Circuit, code: string | null) {
    this.stop(); this.circuit = clone(c); this.code = code; this.undoS = []; this.redoS = []; this.sel = null; this.alerts = []; this.dirtyCode = false; this.paused = false
    this.meter = { ...this.meter, red: null, black: null, value: NaN }; this.scope = { ...this.scope, ch: [null, null], picking: null }
    this.emit()
  }
  board() { return this.circuit.parts.find(p => PARTS[p.type].kind === 'mcu')?.type as 'uno' | 'esp32' | undefined }
  addBoard(t: 'uno' | 'esp32') { return { id: t === 'uno' ? 'uno' : 'esp', type: t, ...MCU_POS[t], props: { usb: true } } as Inst }

  edit(f: (c: Circuit) => void, opt: { merge?: string } = {}) {
    if (!opt.merge || opt.merge !== this.mergeKey) { this.undoS.push(this.circuit); if (this.undoS.length > 80) this.undoS.shift() }
    this.mergeKey = opt.merge ?? null
    this.redoS = []
    const c = clone(this.circuit); f(c); this.circuit = c
    this.afterEdit()
  }
  private mergeKey: string | null = null
  endMerge() { this.mergeKey = null }
  private afterEdit() { if (this.running) this.rebuild(); this.onEdit?.(); this.emit() }
  undo() { const c = this.undoS.pop(); if (!c) return; this.redoS.push(this.circuit); this.circuit = c; this.sel = null; this.mergeKey = null; this.afterEdit() }
  redo() { const c = this.redoS.pop(); if (!c) return; this.undoS.push(this.circuit); this.circuit = c; this.sel = null; this.afterEdit() }

  /** 旋钮、滑块等不改变连接关系的参数：直接推给仿真，不重启 */
  setProp(id: string, key: string, v: any) {
    this.circuit = { ...this.circuit, parts: this.circuit.parts.map(p => (p.id === id ? { ...p, props: { ...p.props, [key]: v } } : p)) }
    this.sim?.setProp(id, key, v)
    this.onEdit?.()
    this.emit()
  }
  remove(sel: Sel) {
    if (!sel) return
    const p = sel.kind === 'part' ? this.circuit.parts.find(x => x.id === sel.id) : null
    if (p && PARTS[p.type].kind === 'mcu') return this.say('主板要在“更换主板”里切换')
    this.sel = null
    this.edit(c => {
      if (sel.kind === 'wire') c.wires = c.wires.filter(w => w.id !== sel.id)
      else { c.parts = c.parts.filter(x => x.id !== sel.id); c.wires = c.wires.filter(w => !w.a.startsWith(sel.id + '.') && !w.b.startsWith(sel.id + '.')) }
    })
  }
  flip(id: string) { this.edit(c => { const p = c.parts.find(x => x.id === id); if (p?.ends) p.ends = [p.ends[2], p.ends[3], p.ends[0], p.ends[1]] }) }
  addWire(a: string, b: string, color?: string): boolean {
    if (a === b) return false
    const used = this.circuit.wires.length
    this.edit(c => { c.wires.push({ id: newId('w'), a, b, color: color ?? wireColor(a, b, used) }) })
    return true
  }
  select(s: Sel) { this.sel = s; this.emit() }
  say(text: string) { this.toast = { text, n: Date.now() }; this.emit(); const n = this.toast.n; setTimeout(() => { if (this.toast?.n === n) { this.toast = null; this.emit() } }, 3600) }

  /* ————— 运行 ————— */
  private rebuild() {
    const old = this.sim
    this.sim = new Sim(this.circuit, this.board() ? this.codeRun ?? this.code : null)
    if (old) { this.sim.monitorBaud = old.monitorBaud; this.sim.net.weather = old.net.weather; this.sim.nvs = old.nvs; this.sim.net.mqtt.retained = old.net.mqtt.retained; for (const [id, p] of this.sim.parts) { const o = old.parts.get(id); if (o?.st.burned) p.st.burned = true; if (o?.st.w) p.st.w = o.st.w } }
    this.bindProbes()
  }
  bindProbes() { if (!this.sim) return; this.sim.probes = []; for (const c of this.scope.ch) if (c) this.sim.addProbe(c) }
  start() {
    this.codeRun = this.code; this.dirtyCode = false; this.paused = false
    this.sim = null; this.rebuild()
    this.running = true
    this.lastT = performance.now()
    cancelAnimationFrame(this.raf)
    this.loop()
    this.emit()
  }
  stop() { cancelAnimationFrame(this.raf); this.running = false; this.paused = false; this.sim = null; this.meter.value = NaN; this.alerts = []; this.ticks.forEach(f => f()); this.emit() }
  toggle() { if (this.running) this.stop(); else this.start() }
  setCode(s: string) { this.code = s; this.dirtyCode = this.running && s !== this.codeRun; this.lastTouch = Date.now(); this.emit() }
  stepLine() { if (!this.running) this.start(); this.paused = true; this.sim?.stepLine(); this.refresh(); this.emit() }
  resume() { this.paused = false; this.lastT = performance.now(); this.emit() }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop)
    const now = performance.now(), ms = Math.min(50, now - this.lastT)
    this.lastT = now
    if (!this.sim) return
    if (!this.paused && !this.sim.error) this.sim.advance(ms, this.speed)
    this.ticks.forEach(f => f())
    if (now - this.slowT > 180) { this.slowT = now; this.refresh(); this.emit() }
  }
  private refresh() {
    if (!this.sim) return
    this.alerts = this.sim.time > 0.05 ? diagnose(this.sim) : []
    this.measure()
  }
  measure() {
    const m = this.meter
    if (!m.on || !m.red || !m.black) { m.value = NaN; return }
    if (m.mode === 'V') m.value = this.sim ? this.sim.volt(m.red) - this.sim.volt(m.black) : 0
    else if (m.mode === 'A') {
      // 电流档：万用表自己就是一根线，要串进回路里
      if (!this.sim) { m.value = 0; return }
      const w: Wire = { id: '__meter', a: m.red, b: m.black, color: '' }
      const t = new Sim({ parts: this.circuit.parts, wires: [...this.circuit.wires, w] }, null)
      for (const [n, p] of this.sim.pins) { const q = t.pins.get(n); if (q) { q.mode = p.mode; q.f = p.pwm ? p.duty : p.f; q.out = p.out } }
      for (const [id, p] of this.sim.parts) { const q = t.parts.get(id); if (q) { q.st.pressed = p.st.pressed; q.st.burned = p.st.burned; q.st.vc = p.st.vc } }
      for (let i = 0; i < 300; i++) t.step(2e-4)
      m.value = t.wires.find(x => x.id === '__meter')!.i
      if (t.tripped || Math.abs(m.value) > 0.8) this.say('电流档并联在电源两端就是短路！要断开一处，把表串进去。')
    } else {
      if (this.running) { m.value = NaN; return }
      m.value = Sim.ohms(this.circuit, m.red, m.black)
    }
  }
}

export function wireColor(a: string, b: string, n: number): string {
  const s = a + ' ' + b
  if (/GND|t-|b-|\.gnd|\.n\b/.test(s)) return '#1f2030'
  if (/5V|3V3|VIN|t\+|b\+|\.vcc/.test(s)) return '#e23d36'
  return ['#f5b700', '#2f6fe0', '#2e9e5b', '#f0742b', '#7a4bd0', '#f4f1ea'][n % 6]
}

export const lab = new LabStore()
export function useLab() { useSyncExternalStore(lab.subscribe, lab.snapshot); return lab }
