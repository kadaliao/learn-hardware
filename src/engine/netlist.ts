import { holeAt, stripOf } from './geometry'
import { PARTS, pinNet, pinPos } from './parts'
import type { Circuit, Inst } from './types'

/** 端子写法：孔位 "a5"，或 "元件id.引脚"，例如 "uno.13"、"led1.a" */
export function splitTerm(term: string): { part: string; pin: string } | null {
  const i = term.indexOf('.')
  return i < 0 ? null : { part: term.slice(0, i), pin: term.slice(i + 1) }
}

/** 端子所在的导体（同一条夹片 / 同一个独立引脚） */
export function nodeOf(c: Circuit, term: string, byId?: Map<string, Inst>): string {
  const t = splitTerm(term)
  if (!t) return stripOf(term)
  const inst = byId ? byId.get(t.part) : c.parts.find(p => p.id === t.part)
  if (!inst) return term
  const def = PARTS[inst.type]
  if (def.kind === 'mcu') return inst.id + '.' + pinNet(inst.type, t.pin)
  if (def.kind === 'module') return term
  const p = pinPos(inst, t.pin)
  const h = holeAt(p.x, p.y)
  return h ? stripOf(h.id) : term
}

export class Nets {
  private p = new Map<string, string>()
  byId: Map<string, Inst>
  constructor(public c: Circuit) {
    this.byId = new Map(c.parts.map(x => [x.id, x]))
    for (const w of c.wires) this.join(nodeOf(c, w.a, this.byId), nodeOf(c, w.b, this.byId))
  }
  private find(n: string): string {
    let r = n
    while (this.p.has(r) && this.p.get(r) !== r) r = this.p.get(r)!
    this.p.set(n, r)
    return r
  }
  private join(a: string, b: string) { const x = this.find(a), y = this.find(b); if (x !== y) this.p.set(x, y) }
  net(term: string) { return this.find(nodeOf(this.c, term, this.byId)) }
  same(a: string, b: string) { return this.net(a) === this.net(b) }
  /** 这个网络上所有元件引脚 */
  pinsOn(net: string): { inst: Inst; pin: string }[] {
    const out: { inst: Inst; pin: string }[] = []
    for (const inst of this.c.parts) for (const p of PARTS[inst.type].pins) if (this.net(inst.id + '.' + p.id) === net) out.push({ inst, pin: p.id })
    return out
  }
}
