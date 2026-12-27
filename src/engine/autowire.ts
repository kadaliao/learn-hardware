import { HOLES, HOLE_BY_ID, RAILS, stripOf } from './geometry'
import { matchCircuit, type Link, type Target } from './match'
import { Nets, splitTerm } from './netlist'
import { PARTS, pinPos } from './parts'
import type { Circuit, Inst } from './types'
import { occupant, termPos, wireColor } from '../lab/store'

const isPower = (inst: Inst, pin: string) => PARTS[inst.type].kind === 'mcu' && /^(GND|5V|3V3|VIN)/.test(pin)

function freePoints(c: Circuit, nets: Nets, net: string): string[] {
  const out: string[] = []
  for (const h of HOLES) if (nets.net(h.id) === net && !occupant(c, h.id)) out.push(h.id)
  for (const p of c.parts) if (PARTS[p.type].kind === 'module' || PARTS[p.type].kind === 'mcu') for (const pin of PARTS[p.type].pins) { const t = p.id + '.' + pin.id; if (nets.net(t) === net && !occupant(c, t)) out.push(t) }
  return out
}
const onStrip = (nets: Nets, net: string) => HOLES.some(h => nets.net(h.id) === net)

/** 为“让 a 和 b 连通”挑一根最顺手的线；电源引脚会先引到电源轨上，方便一分多 */
export function suggest(c: Circuit, a: string, b: string, fan: (t: string) => number = () => 1): { a: string; b: string } | null {
  const nets = new Nets(c)
  if (nets.same(a, b)) return null
  for (const [x, y] of [[a, b], [b, a]]) {
    const t = splitTerm(x)
    if (!t) continue
    const inst = nets.byId.get(t.part)
    if (!inst || !['mcu', 'module'].includes(PARTS[inst.type].kind)) continue
    const net = nets.net(x)
    if (onStrip(nets, net) || !(isPower(inst, t.pin) || fan(x) > 1)) continue
    const from = freePoints(c, nets, net)
    if (!from.length) continue
    const other = termPos(c, y) ?? { x: 15, y: 8 }
    const neg = /GND|gnd|^n$/.test(t.pin), pos = /5V|3V3|VIN|vcc|^p$/.test(t.pin)
    const rails = (neg ? ['t-', 'b-'] : pos ? ['t+', 'b+'] : []).filter(r => { const rn = nets.net(r + '1'); return !HOLES.some(h => h.row === r && occupant(c, h.id)) && rn !== net })
    if (rails.length) {
      rails.sort((p, q) => Math.abs((p[0] === 't' ? 0 : 17) - other.y) - Math.abs((q[0] === 't' ? 0 : 17) - other.y))
      const pt = termPos(c, from[0])!
      const hole = HOLES.filter(h => h.row === rails[0]).sort((p, q) => Math.abs(p.x - pt.x) - Math.abs(q.x - pt.x))[0]
      return { a: from[0], b: hole.id }
    }
  }
  const A = freePoints(c, nets, nets.net(a)), B = freePoints(c, nets, nets.net(b))
  let best: { a: string; b: string } | null = null, bd = 1e9
  for (const p of A) for (const q of B) {
    const P = termPos(c, p)!, Q = termPos(c, q)!
    const hp = HOLE_BY_ID.get(p), hq = HOLE_BY_ID.get(q)
    // 尽量别占用紧挨元件脚的孔，也别横穿中缝
    const d = Math.hypot(P.x - Q.x, P.y - Q.y) + (hp && !RAILS.includes(hp.row) && 'e f'.includes(hp.row) ? 0.8 : 0) + (hq && !RAILS.includes(hq.row) && 'e f'.includes(hq.row) ? 0.8 : 0)
    if (d < bd) { bd = d; best = { a: p, b: q } }
  }
  return best
}

export const fanOf = (links: Link[]) => (t: string) => links.filter(l => l[0] === t || l[1] === t).length

/** 按连线清单把整个电路接好 */
export function autowire(parts: Inst[], links: Link[]): Circuit {
  const c: Circuit = { parts, wires: [] }
  const fan = fanOf(links)
  const real = (t: string) => { const s = splitTerm(t)!; const p = parts.find(x => x.id === s.part)!; return p.type === 'button' ? t + '1' : /^(uno|esp)\.GND$/.test(t) ? t + '.1' : t }
  let n = 0
  for (const [a, b] of links) for (let k = 0; k < 4; k++) {
    const w = suggest(c, real(a), real(b), t => fan(t.replace(/\.GND\.1$/, '.GND')))
    if (!w) break
    c.wires = [...c.wires, { id: 'w' + ++n, a: w.a, b: w.b, color: wireColor(w.a, w.b, n) }]
  }
  return c
}

/** 当前电路下，某条目标连线的下一根线该怎么插 */
export function nextWire(c: Circuit, t: Target, link: Link, m = matchCircuit(c, t)): { a: string; b: string } | null {
  const real = (x: string) => {
    const s = splitTerm(x)!, id = m.placed[s.part]
    if (!id) return null
    const inst = c.parts.find(p => p.id === id)!, f = m.flip[s.part]
    if (inst.type === 'button') { const side = f ? (s.pin === 'a' ? 'b' : 'a') : s.pin; return id + '.' + side + '1' }
    if (inst.type === 'pot' && f && s.pin !== 'w') return id + '.' + (s.pin === '1' ? '2' : '1')
    if (f && ['resistor', 'ldr', 'ntc', 'bulb'].includes(inst.type)) return id + '.' + (s.pin === 'a' ? 'b' : 'a')
    return s.pin === 'GND' ? id + '.GND.1' : x.replace(s.part + '.', id + '.')
  }
  const a = real(link[0]), b = real(link[1])
  const fan = fanOf(t.links)
  const back = Object.fromEntries(Object.entries(m.placed).map(([r, id]) => [id, r]))
  return a && b ? suggest(c, a, b, q => { const s = splitTerm(q); return s ? fan((back[s.part] ?? s.part) + '.' + (s.pin.startsWith('GND.') ? 'GND' : s.pin)) : 1 }) : null
}
export { stripOf, pinPos }
