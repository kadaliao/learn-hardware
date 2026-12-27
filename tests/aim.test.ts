import { describe, expect, it } from 'vitest'
import { CASES } from '../src/content/clinic'
import { LABS } from '../src/content/labs'
import { autowire } from '../src/engine/autowire'
import { HOLES, holeAt, holesOfStrip, stripOf } from '../src/engine/geometry'
import { PARTS, pinPos } from '../src/engine/parts'
import type { Circuit, Inst } from '../src/engine/types'
import { aimAt, canPlace, handle, inBody, landing, nudge, onBoard, settle, visible } from '../src/lab/aim'
import { occupant } from '../src/lab/store'

const inst = (type: string, x: number, y: number): Inst => { const d = PARTS[type]; return { id: 'p', type, x: 0, y: 0, props: { ...d.defaults }, ...(d.kind === 'flex' ? { ends: [x, y, x + d.span![0], y] as Inst['ends'] } : { x, y }) } }
const ROW: Record<string, number> = { button: 7, pot: 4 }
const TYPES = Object.values(PARTS).filter(d => d.kind === 'flex' || d.kind === 'grid').map(d => d.type)
const one = (t: string): Circuit => ({ parts: [inst(t, 10, ROW[t] ?? 5)], wires: [] })
const grid = (f: (x: number, y: number) => void) => { for (let x = 5; x <= 20; x += 0.1) for (let y = -1; y <= 15; y += 0.1) f(x, y) }

describe('按下去算什么', () => {
  it.each(TYPES)('%s：按在身上任何一点都是抓住它，不会从底下的孔拉出线', t => {
    const c = one(t); let n = 0
    grid((x, y) => { if (!inBody(c.parts[0], { x, y })) return; n++; const a = aimAt(c, { x, y }, {}); expect([a.k, x, y]).toEqual([t === 'pot' && a.k === 'knob' ? 'knob' : 'part', x, y]) })
    expect(n).toBeGreaterThan(20)
  })
  it.each(TYPES)('%s：旁边露出来的空孔，按正中间都能拉线', t => {
    const c = one(t)
    for (const h of HOLES) if (visible(c, h.id) && !occupant(c, h.id)) for (const coarse of [false, true]) expect([h.id, aimAt(c, h, {}, { coarse })]).toEqual([h.id, { k: 'hole', term: h.id }])
  })
  it('通电后按键是按下，断电时是抓住；旋钮拧，外壳挪', () => {
    expect(aimAt(one('button'), { x: 11, y: 8.5 }, {}, { running: true }).k).toBe('press')
    expect(aimAt(one('button'), { x: 11, y: 8.5 }, {}).k).toBe('part')
    expect(aimAt(one('pot'), { x: 12, y: 6.3 }, {}).k).toBe('knob')
    expect(aimAt(one('pot'), { x: 14, y: 8 }, {}).k).toBe('part')
  })
  it('导线：中段是选中，线头是改插，看不见的边让给孔', () => {
    const c: Circuit = { parts: [], wires: [{ id: 'w', a: 'a3', b: 'a9', color: '' }] }
    expect(aimAt(c, { x: 6, y: 3 }, { wire: 'w' })).toEqual({ k: 'wire', id: 'w', under: undefined })
    expect(aimAt(c, { x: 9.1, y: 3 }, { wire: 'w' })).toEqual({ k: 'end', id: 'w', end: 'b' })
    expect(aimAt(c, { x: 6, y: 3 }, { wire: 'w', soft: true })).toEqual({ k: 'hole', term: 'a6' })
  })
  it('指给我看的孔被元件盖住了，也还能拉线', () => {
    const c = one('buzzer'), h = 'b11'
    expect(aimAt(c, { x: 11, y: 4 }, {}).k).toBe('part')
    expect(aimAt(c, { x: 11, y: 4 }, {}, { guide: new Set([h]) })).toEqual({ k: 'hole', term: h })
  })
  it('调脚的圆点不压在 LED 这类小元件身上', () => {
    for (const t of ['led', 'capacitor', 'ldr']) for (const e of [0, 1] as const) { const p = one(t).parts[0]; expect(inBody(p, handle(p, e))).toBe(false) }
  })
})

describe('松手落在哪', () => {
  it('线头落到有脚的孔：换成同一列的空孔', () => {
    const c = one('led'), q = landing(c, { x: 10, y: 5 })!
    expect(q.via).toBe('c10'); expect(stripOf(q.term)).toBe(stripOf('c10')); expect(occupant(c, q.term)).toBeNull(); expect(visible(c, q.term)).toBe(true)
  })
  it('元件落在沟槽或别人的脚上：滑到最近的空位', () => {
    const c = one('led'), a = settle(c, c.parts[0], 0, 3.4)
    expect(canPlace(c, a)).toBe(true); expect([7, 10]).toContain(a.ends![1])
    const d: Circuit = { parts: [...c.parts, { ...inst('led', 14, 5), id: 'q' }], wires: [] }, b = settle(d, d.parts[0], 4, 0)
    expect(canPlace(d, b)).toBe(true); expect(Math.hypot(b.ends![0] - 14, b.ends![1] - 5)).toBeLessThanOrEqual(1.01)
  })
  it('方向键能跨过沟槽，到头就停', () => {
    const c: Circuit = { parts: [inst('led', 10, 7)], wires: [] }
    expect(nudge(c, c.parts[0], 0, 1)!.ends).toEqual([10, 10, 11, 10])
    expect(nudge({ parts: [inst('led', 29, 7)], wires: [] }, inst('led', 29, 7), 1, 0)).toBeNull()
  })
})

describe('元件盖住孔以后，每只脚都还接得上线', () => {
  const rows: [string, Circuit][] = [...LABS.map(l => ['实验 ' + l.id, { parts: l.parts, wires: [] }] as [string, Circuit]), ...CASES.map(k => ['病例 ' + k.id, autowire(structuredClone(k.parts), k.links)] as [string, Circuit])]
  it.each(rows)('%s', (_, c) => {
    for (const p of c.parts) if (onBoard(p)) for (const pin of PARTS[p.type].pins) {
      const q = pinPos(p, pin.id), s = stripOf(holeAt(q.x, q.y)!.id)
      expect([p.id, pin.id, holesOfStrip(s).some(h => visible(c, h.id))]).toEqual([p.id, pin.id, true])
    }
  })
})
