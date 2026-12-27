import { Nets } from './netlist'
import { PARTS } from './parts'
import type { Circuit } from './types'

/** 目标接线：每条是一对“角色.引脚”，两端要在电气上连通 */
export type Link = [string, string]
export type Role = { type: string; props?: Record<string, any> }
export type Target = { roles: Record<string, Role>; links: Link[] }

const SYM: Record<string, string> = { resistor: 'ab', ldr: 'ab', ntc: 'ab', bulb: 'ab' }

/** 两个可互换引脚的别名：按键的 a1/a2 本来就是一个点 */
function terms(id: string, type: string, pin: string, flip: boolean): string[] {
  if (type === 'button') { const s = pin[0]; const o = flip ? (s === 'a' ? 'b' : 'a') : s; return [id + '.' + o + '1', id + '.' + o + '2'] }
  if (type === 'pot' && flip && pin !== 'w') return [id + '.' + (pin === '1' ? '2' : '1')]
  if (flip && SYM[type]) return [id + '.' + (pin === 'a' ? 'b' : 'a')]
  if (type === 'uno' && pin.startsWith('GND')) return [id + '.GND.1']
  if (type === 'esp32' && pin.startsWith('GND')) return [id + '.GND.1']
  return [id + '.' + pin]
}

/**
 * 用户可以把元件插在任何地方，只要电气上等价就算对。
 * 做法：把“角色”分配给用户放的同类元件（含可翻转的元件），取满足连线最多的分配。
 */
export function matchCircuit(c: Circuit, t: Target): { ok: boolean[]; placed: Record<string, string>; score: number; flip: Record<string, boolean> } {
  const nets = new Nets(c)
  const roles = Object.entries(t.roles)
  const cand = roles.map(([, r]) => c.parts.filter(p => p.type === r.type && (!r.props || Object.entries(r.props).every(([k, v]) => p.props[k] === v))))
  let best = { ok: t.links.map(() => false), placed: {} as Record<string, string>, score: -1, flip: {} as Record<string, boolean> }
  const cur: Record<string, { id: string; type: string; flip: boolean }> = {}
  const used = new Set<string>()
  let budget = 20000
  const done = new Set<number>()

  const linkOk = (l: Link): boolean | null => {
    const [ra, pa] = [l[0].slice(0, l[0].indexOf('.')), l[0].slice(l[0].indexOf('.') + 1)]
    const [rb, pb] = [l[1].slice(0, l[1].indexOf('.')), l[1].slice(l[1].indexOf('.') + 1)]
    const A = cur[ra], B = cur[rb]
    if (!A || !B) return null
    const na = terms(A.id, A.type, pa, A.flip).map(x => nets.net(x)), nb = terms(B.id, B.type, pb, B.flip).map(x => nets.net(x))
    return na.some(x => nb.includes(x))
  }
  const rec = (i: number) => {
    if (--budget < 0) return
    if (i === roles.length) {
      const ok = t.links.map(l => linkOk(l) === true)
      const n = Object.keys(cur).length
      const score = ok.filter(Boolean).length * 10 + n
      if (score > best.score) best = { ok, score, placed: Object.fromEntries(Object.entries(cur).map(([k, v]) => [k, v.id])), flip: Object.fromEntries(Object.entries(cur).map(([k, v]) => [k, v.flip])) }
      if (ok.every(Boolean) && n === roles.length) budget = -1
      return
    }
    const [name, r] = roles[i]
    for (const p of cand[i]) {
      if (used.has(p.id)) continue
      used.add(p.id)
      const flips = SYM[r.type] || r.type === 'button' || r.type === 'pot' ? [false, true] : [false]
      for (const flip of flips) { cur[name] = { id: p.id, type: p.type, flip }; rec(i + 1) }
      delete cur[name]
      used.delete(p.id)
    }
    if (cand[i].length < roles.filter(([, x]) => x.type === r.type).length) rec(i + 1)
  }
  void done
  rec(0)
  return best
}

export function pinName(type: string, pin: string): string {
  const d = PARTS[type].pins.find(p => p.id === pin)
  if (type === 'uno') return pin.startsWith('GND') ? 'GND' : pin === '3V3' ? '3.3V' : /^\d+$/.test(pin) ? 'D' + pin : pin
  if (type === 'esp32') return pin.startsWith('GND') ? 'GND' : /^\d+$/.test(pin) ? 'GPIO ' + pin : pin
  if (type === 'button') return pin[0] === 'a' ? '左侧' : '右侧'
  return d?.label ?? pin
}
