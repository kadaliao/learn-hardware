import { holeAt, HOLES, holesOfStrip, stripOf } from '../engine/geometry'
import { PARTS, pinPos } from '../engine/parts'
import type { Circuit, Inst } from '../engine/types'
import { occupant } from './store'

/** 手指或鼠标按下去，到底是冲着什么去的。
    规矩只有一条：看得见的东西优先。孔被元件盖住了，按到的就是元件；只有露在外面的孔才会拉出线来。 */
export type P2 = { x: number; y: number }
export type Aim =
  | { k: 'hole'; term: string }
  | { k: 'end'; id: string; end: 'a' | 'b' }
  | { k: 'wire'; id: string; under?: string }
  | { k: 'part' | 'press' | 'knob' | 'dist'; id: string }
  | { k: 'leg'; id: string; end: 0 | 1 }
  | { k: 'pan' }
/** 画面上最靠上的图形是谁。soft 表示只碰到导线两侧看不见的边 */
export type Top = { part?: string; wire?: string; end?: 'a' | 'b'; soft?: boolean; leg?: { id: string; end: 0 | 1 } }
export type AimOpt = { coarse?: boolean; running?: boolean; guide?: Set<string> }

export const onBoard = (i: Inst) => PARTS[i.type].kind === 'flex' || PARTS[i.type].kind === 'grid'
const dist = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.y - b.y)

/* ————— 元件的身体有多大（单位：孔距），和画出来的一致 ————— */
const FLEX: Record<string, [number, number]> = { resistor: [1.35, 0.46], led: [0.8, 0.8], diode: [0.9, 0.36], capacitor: [1.05, 1.05], ldr: [0.86, 0.86], ntc: [0.66, 0.66] }
const GRID: Record<string, [number, number, number, number]> = { button: [-0.45, -0.2, 2.45, 3.2], pot: [-0.5, -0.3, 4.5, 4.3], nmos: [-0.9, -1.3, 2.9, 0.6], npn: [-0.6, -1.4, 2.6, 0.55] }
const LEAD = 0.17

/** 点在元件身上吗？pad 是额外放宽的边 */
export function inBody(i: Inst, p: P2, pad = 0): boolean {
  if (i.ends) {
    const [ax, ay, bx, by] = i.ends, L = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / L, uy = (by - ay) / L
    const x = p.x - (ax + bx) / 2, y = p.y - (ay + by) / 2, u = Math.abs(x * ux + y * uy), v = Math.abs(y * ux - x * uy)
    const [hw, hh] = FLEX[i.type] ?? [0.8, 0.5]
    const round = hw === hh
    return (round ? Math.hypot(u, v) <= hw + pad : u <= hw + pad && v <= hh + pad) || Math.hypot(Math.max(0, u - L / 2), v) <= LEAD + pad
  }
  if (i.type === 'buzzer') return Math.hypot(p.x - i.x - 1.5, p.y - i.y) <= 2.2 + pad
  const g = GRID[i.type]
  return !!g && p.x >= i.x + g[0] - pad && p.x <= i.x + g[2] + pad && p.y >= i.y + g[1] - pad && p.y <= i.y + g[3] + pad
}
/** 最后画的在最上面 */
const topPart = (c: Circuit, p: P2, pad = 0) => c.parts.findLast(i => onBoard(i) && inBody(i, p, pad))
/** 这个孔看得见吗 */
export const visible = (c: Circuit, hole: string) => { const h = HOLES.find(x => x.id === hole)!; return !c.parts.some(i => onBoard(i) && inBody(i, h)) }

/** 离得最近的孔或模块引脚 */
export function nearTerm(c: Circuit, p: P2, r: number): { id: string; d: number } | null {
  let best: { id: string; d: number } | null = null
  for (const i of c.parts) if (!onBoard(i)) for (const q of PARTS[i.type].pins) { const d = dist(pinPos(i, q.id), p); if (d < (best?.d ?? r)) best = { id: i.id + '.' + q.id, d } }
  const h = holeAt(p.x, p.y, 1), d = h ? dist(h, p) : 9
  return h && d < (best?.d ?? r) ? { id: h.id, d } : best
}
/** 元件离得最近的那只脚插在哪个孔 */
export function nearPin(i: Inst, p: P2): string | null {
  const q = PARTS[i.type].pins.map(x => pinPos(i, x.id)).sort((a, b) => dist(a, p) - dist(b, p))[0]
  return onBoard(i) && q ? holeAt(q.x, q.y)?.id ?? null : null
}
/** 调脚用的小圆点放在哪。身体盖住脚的元件（LED、电容），圆点放到身体外侧、两排孔之间，不挡抓取 */
export function handle(i: Inst, end: 0 | 1): P2 {
  const [ax, ay, bx, by] = i.ends!, L = Math.hypot(bx - ax, by - ay) || 1, s = end ? 1 : -1, half = (FLEX[i.type] ?? [0.8])[0]
  const r = L / 2 >= half + 0.25 ? L / 2 : Math.max(L / 2 + 0.5, half + 0.2)
  return { x: (ax + bx) / 2 + (s * r * (bx - ax)) / L, y: (ay + by) / 2 + (s * r * (by - ay)) / L }
}

export function aimAt(c: Circuit, p: P2, top: Top, o: AimOpt = {}): Aim {
  const near = nearTerm(c, p, o.coarse ? 0.85 : 0.5), occ = near && occupant(c, near.id), free = near && !occ
  const grab = (i: Inst): Aim => {
    if (o.running && i.type === 'button') return { k: 'press', id: i.id }
    if (o.running && i.type === 'ultrasonic' && p.y < i.y + 0.4) return { k: 'dist', id: i.id }
    if (i.type === 'pot' && dist(p, { x: i.x + 2, y: i.y + 2.3 }) < 1.35) return { k: 'knob', id: i.id }
    return { k: 'part', id: i.id }
  }
  // 正在“指给我看”的孔，就算被盖住也要能拉线
  if (free && near.d < 0.5 && o.guide?.has(near.id)) return { k: 'hole', term: near.id }
  if (top.leg && !(free && near.d < 0.3)) return { k: 'leg', ...top.leg }
  const w = top.wire ? c.wires.find(x => x.id === top.wire) : undefined, on = topPart(c, p)
  if (w) {
    const end = top.end ?? (['a', 'b'] as const).find(e => near?.id === w[e] && near.d < (o.coarse ? 0.8 : 0.5))
    if (end) return { k: 'end', id: w.id, end }
    if (!top.soft) return { k: 'wire', id: w.id, under: on?.id }
  }
  if (on) return grab(on)
  const m = top.part ? c.parts.find(x => x.id === top.part && !onBoard(x)) : undefined
  if (free && (near.d < 0.3 || near.id.includes('.'))) return { k: 'hole', term: near.id }
  if (occ?.kind === 'wire' && near!.d < 0.5) return { k: 'end', id: occ.id, end: occ.end! }
  if (m && PARTS[m.type].kind === 'module') return grab(m)
  // 细细的引线不好瞄，放宽一圈；手指更粗，再放宽一些
  const soft = topPart(c, p, o.coarse ? 0.45 : 0.18)
  if (soft) return grab(soft)
  if (w) return { k: 'wire', id: w.id }
  if (free) return { k: 'hole', term: near.id }
  if (occ) return occ.kind === 'wire' ? { k: 'end', id: occ.id, end: occ.end! } : { k: 'part', id: occ.id }
  return { k: 'pan' }
}

/** 线头落在哪：孔已经被占了，就换成同一条金属片上最近的空孔，电路上是一回事 */
export function landing(c: Circuit, p: P2, o: { coarse?: boolean; wire?: string } = {}): { term: string; via?: string } | null {
  const on = topPart(c, p), near = nearTerm(c, p, o.coarse ? 0.95 : 0.62)
  const t = near?.id ?? (on && nearPin(on, p))
  if (!t || t.includes('.') || !occupant(c, t, o.wire)) return t ? { term: t } : null
  const h = HOLES.find(x => x.id === t)!
  const rest = holesOfStrip(stripOf(t)).filter(x => !occupant(c, x.id, o.wire)).sort((a, b) => +visible(c, b.id) - +visible(c, a.id) || dist(a, h) - dist(b, h))
  return rest[0] ? { term: rest[0].id, via: t } : { term: t }
}

export function canPlace(c: Circuit, inst: Inst): boolean {
  if (!onBoard(inst)) return true
  const seen = new Set<string>()
  return PARTS[inst.type].pins.every(p => { const q = pinPos(inst, p.id), h = holeAt(q.x, q.y); if (!h || seen.has(h.id)) return false; seen.add(h.id); return !occupant(c, h.id, inst.id) })
}
export const shift = (i: Inst, dx: number, dy: number): Inst => (i.ends ? { ...i, ends: [i.ends[0] + dx, i.ends[1] + dy, i.ends[2] + dx, i.ends[3] + dy] } : { ...i, x: i.x + dx, y: i.y + dy })
/** 把元件挪 (fx, fy)：插不进去就落到旁边最近的、能插的位置（中间的沟槽、电源轨的空格都会自动让开） */
export function settle(c: Circuit, i: Inst, fx: number, fy: number): Inst {
  const x = Math.round(fx), y = Math.round(fy), plain = shift(i, x, y)
  if (canPlace(c, plain)) return plain
  const spots: [number, number, number][] = []
  for (let a = x - 2; a <= x + 2; a++) for (let b = y - 2; b <= y + 2; b++) { const d = Math.hypot(a - fx, b - fy); if (d < 2.3) spots.push([d, a, b]) }
  for (const [, a, b] of spots.sort((p, q) => p[0] - q[0])) { const n = shift(i, a, b); if (canPlace(c, n)) return n }
  return plain
}
/** 方向键挪一格：遇到沟槽就跨过去 */
export function nudge(c: Circuit, i: Inst, dx: number, dy: number): Inst | null {
  for (let n = 1; n <= 5; n++) { const q = shift(i, dx * n, dy * n); if (canPlace(c, q)) return q }
  return null
}
