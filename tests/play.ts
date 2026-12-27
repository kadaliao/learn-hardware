import { autowire } from '../src/engine/autowire'
import { HOLES } from '../src/engine/geometry'
import { matchCircuit, type Link } from '../src/engine/match'
import { nodeOf } from '../src/engine/netlist'
import { Sim } from '../src/engine/sim'
import type { Circuit, Inst } from '../src/engine/types'
import { makeCtx } from '../src/content/runner'
import type { Act, Ctx } from '../src/content/types'

export const targetOf = (parts: Inst[], links: Link[]) => ({ roles: Object.fromEntries(parts.map(p => [p.id, { type: p.type }])), links })
/** 没有两样东西插在同一个孔里 */
export function clashes(c: Circuit): string[] {
  const seen = new Map<string, string>(), bad: string[] = []
  const put = (h: string, who: string) => { if (seen.has(h)) bad.push(h + ':' + seen.get(h) + '/' + who); seen.set(h, who) }
  for (const w of c.wires) { put(w.a, w.id); put(w.b, w.id) }
  for (const p of c.parts) if (p.ends) for (const [x, y] of [[p.ends[0], p.ends[1]], [p.ends[2], p.ends[3]]]) { const h = HOLES.find(q => q.x === x && q.y === y); if (!h) bad.push(p.id + ' 不在孔里'); else put(h.id, p.id) }
  return bad
}
export class Player {
  sim!: Sim
  mem: Record<string, any> = {}
  scope: (string | null)[] = []
  meter: Ctx['meter'] = { on: false, mode: 'V', red: null, black: null, value: NaN }
  phoneLog: any[] = []
  constructor(public c: Circuit, public code: string | null, public world: any = {}) { this.boot() }
  boot() { const w = this.sim?.net.weather; this.sim = new Sim(this.c, this.code); if (w) this.sim.net.weather = w; if (this.sim.error) throw new Error(`编译失败 第${this.sim.error.line}行 ${this.sim.error.msg} ${this.sim.error.tip ?? ''}`) }
  ctx() { return makeCtx(this.sim, this.c, this.code ?? '', {}, this.mem, this.meter, this.scope) }
  measure() { const m = this.meter; if (!m.red || !m.black) return; m.value = m.mode === 'V' ? this.sim.volt(m.red) - this.sim.volt(m.black) : Sim.ohms(this.c, m.red, m.black) }
  /** 推进 ms，每 40ms 问一次 check */
  async run(ms: number, check?: (x: Ctx) => boolean): Promise<boolean> {
    let ok = false
    for (let t = 0; t < ms; t += 40) { for (let i = 0; i < 400; i++) this.sim.step(); this.measure(); await Promise.resolve(); if (check && check(this.ctx())) ok = true; if (ok) return true }
    return ok
  }
  async act(a: Act, answer: string | undefined, check?: (x: Ctx) => boolean): Promise<boolean> {
    switch (a[0]) {
      case 'wait': return this.run(a[1], check)
      case 'prop': { const p = this.c.parts.find(x => x.id === a[1])!; p.props = { ...p.props, [a[2]]: a[3] }; this.sim.setProp(a[1], a[2], a[3]); return false }
      case 'press': { this.sim.press(a[1], true); const r = await this.run(a[2], check); this.sim.press(a[1], false); return r }
      case 'code': this.code = a[1] === 'answer' ? answer! : a[1]; this.mem = {}; this.boot(); return false
      case 'phone': this.sim.net.request('GET', a[1], this.sim.time * 1e6).then(r => this.phoneLog.push(r)); return false
      case 'scope': this.scope.push(a[1]); return false
      case 'meter': this.meter = { on: true, mode: a[1], red: a[2], black: a[3], value: NaN }; this.measure(); return !!check?.(this.ctx())
      case 'mqtt': this.sim.net.mqttPub(a[1], a[2], 'phone'); return false
      case 'flip': { const p = this.c.parts.find(x => x.id === a[1])!; p.ends = [p.ends![2], p.ends![3], p.ends![0], p.ends![1]]; this.boot(); return false }
      case 'send': this.sim.serialSend(a[1] + '\n'); return false
      case 'sub': (this.sim.net.weather as any)[a[1]] = a[2]; if (a[2] === 'rain') this.sim.net.weather.rain = true; return false
    }
  }
}
export { autowire, matchCircuit, nodeOf }
