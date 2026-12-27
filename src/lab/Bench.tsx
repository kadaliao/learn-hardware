import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as PE } from 'react'
import { COLS, HOLES, HOLE_BY_ID, holeAt, holesOfStrip, RAILS, ROW_Y, stripOf } from '../engine/geometry'
import { nodeOf, splitTerm } from '../engine/netlist'
import { PARTS, pinPos } from '../engine/parts'
import type { Circuit, Inst } from '../engine/types'
import { Defs, PartView, U, useTick } from './partViews'
import { lab, newId, occupant, termPos, useLab, wireColor } from './store'

type P2 = { x: number; y: number }
type Drag =
  | { k: 'pan'; sx: number; sy: number; cx: number; cy: number; moved: boolean }
  | { k: 'part'; id: string; ox: number; oy: number; orig: Inst; moved: boolean }
  | { k: 'leg'; id: string; end: 0 | 1 }
  | { k: 'wire'; from: string; move?: { id: string; end: 'a' | 'b' }; moved: boolean; sx: number; sy: number }
  | { k: 'knob'; id: string }
  | { k: 'press'; id: string }
  | { k: 'probe'; which: 'red' | 'black' }
  | { k: 'dist'; id: string }

const onBoard = (i: Inst) => PARTS[i.type].kind === 'flex' || PARTS[i.type].kind === 'grid'

export function canPlace(c: Circuit, inst: Inst): boolean {
  if (!onBoard(inst)) return true
  const seen = new Set<string>()
  return PARTS[inst.type].pins.every(p => { const q = pinPos(inst, p.id), h = holeAt(q.x, q.y); if (!h || seen.has(h.id)) return false; seen.add(h.id); return !occupant(c, h.id, inst.id) })
}
/** 给新元件找一个空位 */
export function autoPlace(c: Circuit, type: string): Inst | null {
  const d = PARTS[type]
  const base: Inst = { id: newId(type), type, x: 0, y: 0, props: { ...d.defaults } }
  if (d.kind === 'module') {
    const boxes = c.parts.filter(p => !onBoard(p)).map(p => ({ x: p.x, y: p.y, w: PARTS[p.type].w, h: PARTS[p.type].h }))
    const spots: P2[] = []
    for (let x = 0; x <= 30; x += 2) spots.push({ x, y: -3 - d.h })
    for (let y = -4; y < 24; y += 2) spots.push({ x: 35, y })
    for (let y = -4; y < 24; y += 2) spots.push({ x: -5 - d.w, y })
    const s = spots.find(p => boxes.every(b => p.x > b.x + b.w + 2 || p.x + d.w + 2 < b.x || p.y > b.y + b.h + 2 || p.y + d.h + 2 < b.y)) ?? { x: 35, y: -6 }
    return { ...base, ...s }
  }
  const rows = type === 'button' ? [7] : d.kind === 'grid' ? [4, 12, 5, 11] : [6, 11, 5, 12, 4, 13]
  for (const y of rows) for (let x = 3; x <= COLS - d.w; x++) {
    const i: Inst = d.kind === 'flex' ? { ...base, ends: [x, y, x + d.span![0], y + d.span![1]] } : { ...base, x, y }
    const near = PARTS[type].pins.some(p => { const q = pinPos(i, p.id); const s = stripOf(holeAt(q.x, q.y)?.id ?? ''); return c.parts.some(o => onBoard(o) && PARTS[o.type].pins.some(op => { const oq = pinPos(o, op.id); return stripOf(holeAt(oq.x, oq.y)?.id ?? 'x') === s })) || c.wires.some(w => [w.a, w.b].some(t => !t.includes('.') && stripOf(t) === s)) })
    if (!near && canPlace(c, i)) return i
  }
  return null
}

export function dirOf(c: Circuit, term: string): P2 | null {
  const t = splitTerm(term)
  if (!t) return null
  const p = c.parts.find(x => x.id === t.part)
  if (!p) return null
  const d = PARTS[p.type], pin = d.pins.find(x => x.id === t.pin)!
  if (!pin) return null
  if (p.type === 'neopixel') return { x: -1, y: 0 }
  return pin.y < d.h / 2 ? { x: 0, y: -1 } : { x: 0, y: 1 }
}
export function wirePath(a: P2, b: P2, da: P2 | null, db: P2 | null, seed = 0): string {
  const L = Math.hypot(b.x - a.x, b.y - a.y)
  const k = Math.min(7, 1.2 + L * 0.34)
  const nx = -(b.y - a.y) / (L || 1), ny = (b.x - a.x) / (L || 1)
  const bow = (((seed * 37) % 7) - 3) * 0.16 * Math.min(1, L / 8) + (L < 6 ? 0.9 : 0.5)
  const c1 = da ? { x: a.x + da.x * k, y: a.y + da.y * k } : { x: a.x + (b.x - a.x) * 0.25 + nx * bow * 1.6, y: a.y + (b.y - a.y) * 0.25 + ny * bow * 1.6 }
  const c2 = db ? { x: b.x + db.x * k, y: b.y + db.y * k } : { x: b.x - (b.x - a.x) * 0.25 + nx * bow * 1.6, y: b.y - (b.y - a.y) * 0.25 + ny * bow * 1.6 }
  return `M${a.x * U} ${a.y * U}C${c1.x * U} ${c1.y * U} ${c2.x * U} ${c2.y * U} ${b.x * U} ${b.y * U}`
}

const Mat = memo(function Mat() {
  return <g><rect x={-900} y={-900} width={2200} height={2200} fill="url(#mat)" />
    <defs><pattern id="mat" width={50} height={50} patternUnits="userSpaceOnUse"><rect width={50} height={50} fill="#2c2e5a" /><path d="M0 0H50M0 0V50" stroke="#3a3d70" strokeWidth={0.9} /><path d="M10 0V50M20 0V50M30 0V50M40 0V50M0 10H50M0 20H50M0 30H50M0 40H50" stroke="#323563" strokeWidth={0.4} /></pattern></defs></g>
})
export const Breadboard = memo(function Breadboard() {
  const d = HOLES.map(h => `M${h.x * U - 2.1} ${h.y * U - 2.1}h4.2v4.2h-4.2z`).join('')
  const X0 = -4, X1 = 314
  return (
    <g>
      <rect x={X0} y={-13} width={X1 - X0} height={196} rx={4} fill="#d9d2cb" /><rect x={X0} y={-15} width={X1 - X0} height={196} rx={4} fill="#fbf8f3" />
      <rect x={X0} y={80} width={X1 - X0} height={10} fill="#e9e3da" /><path d={`M${X0} 80H${X1}M${X0} 90H${X1}`} stroke="#d5cdc2" strokeWidth={0.6} />
      <path d={`M${X0} 20H${X1}M${X0} 150H${X1}`} stroke="#d5cdc2" strokeWidth={0.8} />
      {[[-6.4, '#e23d36'], [16.4, '#2f6fe0'], [153.6, '#e23d36'], [176.4, '#2f6fe0']].map(([y, c], i) => <line key={i} x1={6} x2={296} y1={+y} y2={+y} stroke={c as string} strokeWidth={1.3} />)}
      {[[0, '+', '#e23d36'], [10, '−', '#2f6fe0'], [160, '+', '#e23d36'], [170, '−', '#2f6fe0']].map(([y, t, c], i) => <g key={i} fill={c as string} fontSize={8} fontWeight={700} textAnchor="middle"><text x={1} y={+y + 2.8}>{t}</text><text x={306} y={+y + 2.8}>{t}</text></g>)}
      <path d={d} fill="#34333f" /><path d={HOLES.map(h => `M${h.x * U - 2.1} ${h.y * U + 2.1}h4.2`).join('')} stroke="#fff" strokeWidth={0.7} />
      {Array.from({ length: COLS }, (_, i) => i + 1).filter(i => i === 1 || i % 5 === 0).map(i => <g key={i} fontSize={5.2} fill="#8b8595" textAnchor="middle"><text x={i * U} y={25.4}>{i}</text><text x={i * U} y={148.6}>{i}</text></g>)}
      {Object.entries(ROW_Y).filter(([r]) => r.length === 1).map(([r, y]) => <g key={r} fontSize={5.4} fill="#8b8595" textAnchor="middle"><text x={1.4} y={y * U + 1.8}>{r}</text><text x={308} y={y * U + 1.8}>{r}</text></g>)}
    </g>
  )
})

const STRIPS = [...RAILS.map(r => '@' + r), ...Array.from({ length: COLS }, (_, i) => ['@T' + (i + 1), '@B' + (i + 1)]).flat()]
const stripBox = (s: string) => { const h = holesOfStrip(s), x0 = Math.min(...h.map(q => q.x)), x1 = Math.max(...h.map(q => q.x)), y0 = Math.min(...h.map(q => q.y)), y1 = Math.max(...h.map(q => q.y)); return { x: x0 * U - 3.6, y: y0 * U - 3.6, w: (x1 - x0) * U + 7.2, h: (y1 - y0) * U + 7.2 } }
const STRIP_BOX = new Map(STRIPS.map(s => [s, stripBox(s)]))
const voltColor = (v: number) => { const t = Math.max(0, Math.min(1, v / 5)); const a = [68, 74, 160], b = [255, 196, 26], c = t < 0.02 ? [52, 56, 120] : a.map((x, i) => Math.round(x + (b[i] - x) * Math.pow(t, 0.7))); return `rgb(${c})` }

/** 透视层：看见面包板底下的金属夹片；通电后按电压上色 */
const Xray = memo(function Xray({ used }: { used: Set<string> }) {
  const ref = useRef<SVGGElement>(null)
  useTick(() => {
    const g = ref.current
    if (!g) return
    const s = lab.running ? lab.sim : null
    for (const el of g.children) {
      const id = (el as SVGElement).dataset.s!, i = s?.solver.index.get(id)
      el.setAttribute('fill', s && i !== undefined ? voltColor(s.solver.v(i)) : '#c98a3a')
    }
  }, [used])
  return <g ref={ref} opacity={0.92}>{STRIPS.map(s => { const b = STRIP_BOX.get(s)!; return <rect key={s} data-s={s} x={b.x} y={b.y} width={b.w} height={b.h} rx={3} fill="#c98a3a" opacity={used.has(s) ? 1 : 0.4} /> })}</g>
})

/** 电流小点：方向和快慢都来自求解结果 */
function WireFlow({ id, d }: { id: string; d: string }) {
  const ref = useRef<SVGPathElement>(null), off = useRef(0)
  useTick(() => {
    const el = ref.current
    if (!el) return
    const i = lab.running ? lab.sim?.wires.find(w => w.id === id)?.i ?? 0 : 0, a = Math.abs(i)
    if (a < 2e-5) { el.style.display = 'none'; return }
    el.style.display = ''
    if (!lab.paused) off.current -= Math.sign(i) * Math.min(1.5, 0.12 + 0.34 * Math.log10(1 + a * 4000)) * (lab.speed < 1 ? 0.4 : 1)
    el.style.strokeDashoffset = String(off.current)
    el.setAttribute('stroke-width', String(1.1 + Math.min(1.7, Math.log10(1 + a * 1000) * 0.7)))
  }, [id, d])
  return <path ref={ref} d={d} fill="none" stroke="#ffe27a" strokeLinecap="round" strokeDasharray="0.1 7" style={{ display: 'none', pointerEvents: 'none' }} />
}

function Plug({ at, dir, color }: { at: P2; dir: P2 | null; color: string }) {
  if (!dir) return <g transform={`translate(${at.x * U} ${at.y * U})`}><circle r={3} fill={color} stroke="#17182b" strokeWidth={0.7} /><circle r={1.1} fill="#17182b" opacity={0.5} /></g>
  const a = (Math.atan2(dir.y, dir.x) * 180) / Math.PI
  return <g transform={`translate(${at.x * U} ${at.y * U}) rotate(${a})`}><rect x={-3.4} y={-3.4} width={13} height={6.8} rx={1.2} fill="#14151d" /><rect x={9} y={-1.9} width={3.4} height={3.8} rx={1} fill={color} /></g>
}

export function useCamera(c: Circuit, padTop = 0) {
  const box = useMemo(() => {
    let x0 = -3, y0 = -3, x1 = 34, y1 = 20
    for (const p of c.parts) if (!onBoard(p)) { const d = PARTS[p.type]; const extra = p.type === 'soil' ? 8 : p.type === 'ultrasonic' ? 0 : 0; const up = p.type === 'ultrasonic' ? 9 : 1; x0 = Math.min(x0, p.x - 3 - extra); y0 = Math.min(y0, p.y - up); x1 = Math.max(x1, p.x + d.w + 3); y1 = Math.max(y1, p.y + d.h + 2.5) }
    return { x: x0, y: y0 - padTop, w: x1 - x0, h: y1 - y0 + padTop }
  }, [c.parts.filter(p => !onBoard(p)).map(p => p.id + p.type).join()]) // eslint-disable-line react-hooks/exhaustive-deps
  return box
}

export function Bench({ placing, onPlaced }: { placing: { type: string; x: number; y: number } | null; onPlaced: (ok: boolean) => void }) {
  const L = useLab()
  const c = L.circuit
  const svg = useRef<SVGSVGElement>(null), wrap = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 800, h: 600 })
  const fitBox = useCamera(c)
  const [cam, setRaw] = useState({ cx: 15, cy: 10, z: 10 }), lim = useRef(fitBox)
  lim.current = fitBox
  // 视野中心不许离开台面，免得一拖就什么都看不见了
  const setCam = useCallback((u: typeof cam | ((k: typeof cam) => typeof cam)) => setRaw(k => { const n = typeof u === 'function' ? u(k) : u, b = lim.current; return { z: n.z, cx: Math.max(b.x, Math.min(b.x + b.w, n.cx)), cy: Math.max(b.y, Math.min(b.y + b.h, n.cy)) } }), [])
  const drag = useRef<Drag | null>(null)
  const ptrs = useRef(new Map<number, P2>())
  const pinch = useRef<{ d: number; z: number } | null>(null)
  const [cursor, setCursor] = useState<P2 | null>(null)
  const [pend, setPend] = useState<{ from: string; move?: { id: string; end: 'a' | 'b' } } | null>(null)
  const [hover, setHover] = useState<string | null>(null)
  const [probeAt, setProbeAt] = useState<{ which: 'red' | 'black'; p: P2 } | null>(null)
  const coarse = useMemo(() => matchMedia('(pointer: coarse)').matches, [])

  const fit = useCallback(() => { const { w, h } = size; const z = Math.min(w / fitBox.w, h / fitBox.h); setCam({ cx: fitBox.x + fitBox.w / 2, cy: fitBox.y + fitBox.h / 2, z }) }, [fitBox, size])
  useLayoutEffect(() => { const el = wrap.current!; const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight })); ro.observe(el); setSize({ w: el.clientWidth, h: el.clientHeight }); return () => ro.disconnect() }, [])
  useEffect(fit, [fit])

  const vb = { x: (cam.cx - size.w / cam.z / 2) * U, y: (cam.cy - size.h / cam.z / 2) * U, w: (size.w / cam.z) * U, h: (size.h / cam.z) * U }
  const toBoard = useCallback((e: { clientX: number; clientY: number }): P2 => { const r = wrap.current!.getBoundingClientRect(); return { x: cam.cx + (e.clientX - r.left - r.width / 2) / cam.z, y: cam.cy + (e.clientY - r.top - r.height / 2) / cam.z } }, [cam])
  const zoomAt = useCallback((f: number, at?: P2) => setCam(k => { const z = Math.max(5, Math.min(46, k.z * f)), p = at ?? { x: k.cx, y: k.cy }; return { z, cx: p.x + (k.cx - p.x) * (k.z / z), cy: p.y + (k.cy - p.y) * (k.z / z) } }), [])

  useEffect(() => {
    const el = wrap.current!
    const f = (e: WheelEvent) => { e.preventDefault(); if (e.ctrlKey || e.metaKey) zoomAt(Math.exp(-e.deltaY * 0.01), toBoard(e)); else setCam(k => ({ ...k, cx: k.cx + e.deltaX / k.z, cy: k.cy + e.deltaY / k.z })) }
    el.addEventListener('wheel', f, { passive: false })
    return () => el.removeEventListener('wheel', f)
  }, [toBoard, zoomAt])

  const pinTerms = useMemo(() => c.parts.filter(p => !onBoard(p)).flatMap(p => PARTS[p.type].pins.map(q => ({ id: p.id + '.' + q.id, ...pinPos(p, q.id), label: q.label, hint: q.hint, part: p }))), [c.parts])
  const nearest = useCallback((p: P2, r = coarse ? 0.95 : 0.62): string | null => {
    let best: string | null = null, bd = r
    for (const t of pinTerms) { const d = Math.hypot(t.x - p.x, t.y - p.y); if (d < bd) { bd = d; best = t.id } }
    const h = holeAt(p.x, p.y, 1)
    if (h && Math.hypot(h.x - p.x, h.y - p.y) < bd) best = h.id
    return best
  }, [pinTerms, coarse])

  const finishWire = (to: string | null, w: { from: string; move?: { id: string; end: 'a' | 'b' } }) => {
    setPend(null); setCursor(null)
    if (!to || to === w.from) return
    const occ = occupant(c, to, w.move?.id)
    if (occ) { L.say(to.includes('.') ? '这个引脚已经接了一根线。先把线接到面包板的一列或电源轨上，就能分出更多接点' : '这个孔已经插了东西。同一列的其他孔和它是连通的，换旁边的孔就行'); return }
    if (w.move) L.edit(k => { const q = k.wires.find(x => x.id === w.move!.id); if (q) q[w.move!.end] = to })
    else L.addWire(w.from, to)
  }

  const down = (e: PE) => {
    if (e.button === 1) return
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (ptrs.current.size === 2) { const [a, b] = [...ptrs.current.values()]; pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.z }; drag.current = null; setPend(null); return }
    svg.current!.setPointerCapture(e.pointerId)
    const p = toBoard(e), tgt = e.target as Element
    const part = tgt.closest('[data-part]')?.getAttribute('data-part'), wire = tgt.closest('[data-wire]')?.getAttribute('data-wire')
    const probe = tgt.closest('[data-probe]')?.getAttribute('data-probe') as 'red' | 'black' | null
    if (probe) { drag.current = { k: 'probe', which: probe }; setProbeAt({ which: probe, p }); return }
    const term = nearest(p)
    if (L.scope.picking !== null && term) { L.scope = { ...L.scope, ch: L.scope.ch.map((x, i) => (i === L.scope.picking ? term : x)), picking: null }; L.bindProbes(); L.emit(); return }
    if (pend) { finishWire(term, pend); if (!term) L.select(null); return }
    const leg = tgt.closest('[data-leg]')
    if (leg) { drag.current = { k: 'leg', id: leg.getAttribute('data-id')!, end: Number(leg.getAttribute('data-leg')) as 0 | 1 }; setCursor(p); return }
    const inst = part ? c.parts.find(x => x.id === part) : undefined
    if (inst && L.running && !e.altKey) {
      if (inst.type === 'button') { drag.current = { k: 'press', id: inst.id }; L.sim?.press(inst.id, true); L.sel = { kind: 'part', id: inst.id }; L.emit(); return }
      if (inst.type === 'ultrasonic' && p.y < inst.y + 0.4) { drag.current = { k: 'dist', id: inst.id }; L.select({ kind: 'part', id: inst.id }); return }
    }
    if (inst?.type === 'pot' && Math.hypot(p.x - inst.x - 2, p.y - inst.y - 2.3) < 1.7) { drag.current = { k: 'knob', id: inst.id }; L.select({ kind: 'part', id: inst.id }); return }
    if (term) {
      const occ = occupant(c, term)
      if (!occ) { drag.current = { k: 'wire', from: term, moved: false, sx: e.clientX, sy: e.clientY }; setCursor(p); return }
      if (occ.kind === 'wire') { const w = c.wires.find(x => x.id === occ.id)!; L.select({ kind: 'wire', id: w.id }); drag.current = { k: 'wire', from: occ.end === 'a' ? w.b : w.a, move: { id: w.id, end: occ.end! }, moved: false, sx: e.clientX, sy: e.clientY }; return }
    }
    if (inst && PARTS[inst.type].kind !== 'mcu') { L.select({ kind: 'part', id: inst.id }); drag.current = { k: 'part', id: inst.id, ox: p.x, oy: p.y, orig: inst, moved: false }; return }
    if (wire) { L.select({ kind: 'wire', id: wire }); return }
    drag.current = { k: 'pan', sx: e.clientX, sy: e.clientY, cx: cam.cx, cy: cam.cy, moved: false }
  }

  const [ghostPart, setGhostPart] = useState<Inst | null>(null)
  const move = (e: PE) => {
    if (ptrs.current.has(e.pointerId)) ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pinch.current && ptrs.current.size === 2) { const [a, b] = [...ptrs.current.values()]; const z = (Math.hypot(a.x - b.x, a.y - b.y) / pinch.current.d) * pinch.current.z; setCam(k => ({ ...k, z: Math.max(5, Math.min(46, z)) })); return }
    const p = toBoard(e), d = drag.current
    if (!d) { const t = nearest(p); if (t !== hover) setHover(t); if (pend) setCursor(p); return }
    switch (d.k) {
      case 'pan': if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 3) d.moved = true; setCam(k => ({ ...k, cx: d.cx - (e.clientX - d.sx) / k.z, cy: d.cy - (e.clientY - d.sy) / k.z })); break
      case 'wire': if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 6) d.moved = true; setCursor(p); setHover(nearest(p)); break
      case 'part': {
        const dx = Math.round(p.x - d.ox), dy = Math.round(p.y - d.oy)
        if (!d.moved && Math.hypot(p.x - d.ox, p.y - d.oy) < 0.4) return
        d.moved = true
        const o = d.orig
        setGhostPart(o.ends ? { ...o, ends: [o.ends[0] + dx, o.ends[1] + dy, o.ends[2] + dx, o.ends[3] + dy] } : { ...o, x: o.x + dx, y: o.y + dy }); break
      }
      case 'leg': { const o = c.parts.find(x => x.id === d.id)!; const en = [...o.ends!] as Inst['ends']; en![d.end * 2] = Math.round(p.x); en![d.end * 2 + 1] = Math.round(p.y); setGhostPart({ ...o, ends: en }); break }
      case 'knob': { const o = c.parts.find(x => x.id === d.id)!; let a = (Math.atan2(p.x - o.x - 2, -(p.y - o.y - 2.3)) * 180) / Math.PI; a = Math.max(-135, Math.min(135, a)); L.setProp(d.id, 'pos', Math.round(((a + 135) / 270) * 100)); break }
      case 'dist': { const o = c.parts.find(x => x.id === d.id)!; L.setProp(d.id, 'cm', Math.round(Math.max(3, Math.min(200, ((o.y - 1.4 - p.y) / 7) * 200)))); break }
      case 'probe': setProbeAt({ which: d.which, p }); setHover(nearest(p, 1.1)); break
    }
  }
  const up = (e: PE) => {
    ptrs.current.delete(e.pointerId)
    if (pinch.current) { if (ptrs.current.size < 2) pinch.current = null; return }
    const d = drag.current; drag.current = null
    if (!d) return
    const p = toBoard(e)
    switch (d.k) {
      case 'pan': if (!d.moved) L.select(null); break
      case 'wire': {
        const w = { from: d.from, move: d.move }
        if (d.moved) finishWire(nearest(p), w)
        else if (!d.move) { setPend(w); setCursor(p) } // 点一下起点，再点一下终点
        else setCursor(null)
        break
      }
      case 'part': case 'leg': {
        const g = ghostPart; setGhostPart(null); setCursor(null)
        if (!g) break
        if (!canPlace(c, g)) { L.say('放不下：每只脚都要插进一个空的孔里'); break }
        if (d.k === 'leg' || d.moved) L.edit(k => { k.parts = k.parts.map(x => (x.id === g.id ? g : x)) })
        break
      }
      case 'press': L.sim?.press(d.id, false); break
      case 'probe': { const t = nearest(p, 1.1); L.meter = { ...L.meter, [d.which]: t }; setProbeAt(null); L.measure(); L.emit(); if (!t) L.say('把表笔的尖端放到一个孔或引脚上'); break }
    }
  }

  /* 从元件盒拖进来 */
  const placeInst = useMemo((): Inst | null => {
    if (!placing || !wrap.current) return null
    const r = wrap.current.getBoundingClientRect()
    if (placing.x < r.left || placing.x > r.right || placing.y < r.top || placing.y > r.bottom) return null
    const d = PARTS[placing.type], p = toBoard({ clientX: placing.x, clientY: placing.y })
    const base: Inst = { id: '__new', type: placing.type, x: 0, y: 0, props: { ...d.defaults } }
    if (d.kind === 'flex') { const x = Math.round(p.x - d.span![0] / 2), y = Math.round(p.y); return { ...base, ends: [x, y, x + d.span![0], y + d.span![1]] } }
    if (placing.type === 'button') return { ...base, x: Math.round(p.x - 1), y: Math.abs(p.y - 8.5) < 3 ? 7 : Math.round(p.y - 1.5) }
    return { ...base, x: Math.round(p.x - d.w / 2), y: Math.round(p.y - d.h / 2) }
  }, [placing, toBoard])
  const lastPlace = useRef<Inst | null>(null)
  useEffect(() => {
    if (placing) { lastPlace.current = placeInst; return }
    const g = lastPlace.current; lastPlace.current = null
    if (!g) return
    if (!canPlace(c, g)) { L.say('放不下：每只脚都要插进一个空的孔里'); onPlaced(false); return }
    const id = newId(g.type)
    L.edit(k => { k.parts.push({ ...g, id }) }); L.select({ kind: 'part', id }); onPlaced(true)
  }, [placing]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('input,textarea,select,.cm-editor,[contenteditable]')) return
      if (e.key === 'Escape') { setPend(null); setCursor(null); L.select(null) }
      if ((e.key === 'Delete' || e.key === 'Backspace') && L.sel) { e.preventDefault(); L.remove(L.sel) }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) L.redo(); else L.undo() }
      if (e.key.toLowerCase() === 'f' && !e.metaKey && !e.ctrlKey && L.sel?.kind === 'part') L.flip(L.sel.id)
    }
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [L])

  const wirePaths = useMemo(() => c.wires.map((w, i) => { const a = termPos(c, w.a), b = termPos(c, w.b); if (!a || !b) return null; const da = dirOf(c, w.a), db = dirOf(c, w.b); return { w, a, b, da, db, d: wirePath(a, b, da, db, i) } }).filter(x => x !== null), [c])
  const used = useMemo(() => { const s = new Set<string>(); for (const p of c.parts) if (onBoard(p)) for (const q of PARTS[p.type].pins) s.add(nodeOf(c, p.id + '.' + q.id)); for (const w of c.wires) for (const t of [w.a, w.b]) if (!t.includes('.')) s.add(stripOf(t)); return s }, [c])
  const active = drag.current?.k === 'wire' ? (drag.current as any) : pend
  const from = active ? termPos(c, active.from) : null
  const hoverPos = hover ? termPos(c, hover) : null
  const hoverStrip = hover && !hover.includes('.') ? STRIP_BOX.get(stripOf(hover)) : null
  const hv = hover && L.running && L.sim ? L.sim.volt(hover) : NaN
  const hoverPin = hover?.includes('.') ? pinTerms.find(t => t.id === hover) : null
  const selPart = L.sel?.kind === 'part' ? c.parts.find(p => p.id === L.sel!.id) : null
  const probePos = (which: 'red' | 'black'): P2 => (probeAt?.which === which ? probeAt.p : L.meter[which] ? termPos(c, L.meter[which]!) : null) ?? { x: which === 'red' ? 33.4 : 35.4, y: 3 }

  return (
    <div className="bench" ref={wrap}>
      <svg ref={svg} viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => setHover(null)}
        className={active || L.scope.picking !== null ? 'wiring' : ''} role="application" aria-label="面包板工作台，可以拖放元件和连接导线">
        <Defs /><Mat /><Breadboard />
        {L.xray && <Xray used={used} />}
        {hoverStrip && !L.xray && <rect x={hoverStrip.x} y={hoverStrip.y} width={hoverStrip.w} height={hoverStrip.h} rx={3.4} fill="#ffd02e" opacity={0.42} style={{ pointerEvents: 'none' }} />}
        {c.parts.filter(p => PARTS[p.type].kind === 'mcu').map(p => <g key={p.id} data-part={p.id}><PartView inst={p} /></g>)}
        {c.parts.filter(p => PARTS[p.type].kind !== 'mcu').map(p => (
          <g key={p.id} data-part={p.id} className={'part' + (L.sel?.id === p.id ? ' on' : '')} opacity={ghostPart?.id === p.id ? 0.25 : 1}><PartView inst={p} /></g>
        ))}
        <g>
          {wirePaths.map(({ w, a, b, da, db, d }) => {
            const on = L.sel?.id === w.id
            const hidden = drag.current?.k === 'wire' && drag.current.move?.id === w.id && drag.current.moved
            return (
              <g key={w.id} data-wire={w.id} className="wire" opacity={hidden ? 0.15 : L.xray ? 0.55 : 1}>
                <path d={d} fill="none" stroke="transparent" strokeWidth={9} />
                {on && <path d={d} fill="none" stroke="#fff" strokeWidth={6.4} strokeLinecap="round" />}
                <path d={d} fill="none" stroke="#17182b" strokeWidth={4.3} strokeLinecap="round" /><path d={d} fill="none" stroke={w.color} strokeWidth={3.2} strokeLinecap="round" />
                <WireFlow id={w.id} d={d} /><Plug at={a} dir={da} color={w.color} /><Plug at={b} dir={db} color={w.color} />
              </g>
            )
          })}
        </g>
        {L.ghost && <g className="ghost" style={{ pointerEvents: 'none' }}>
          {L.ghost.parts.map(p => <g key={p.id} opacity={0.6}><PartView inst={p} />{PARTS[p.type].pins.filter(() => onBoard(p)).map(q => { const z = pinPos(p, q.id); return <circle key={q.id} cx={z.x * U} cy={z.y * U} r={4.6} fill="none" stroke="#ffd02e" strokeWidth={1.5} /> })}</g>)}
          {L.ghost.wires.map(w => { const cc = { parts: [...c.parts, ...L.ghost!.parts], wires: [] }; const a = termPos(cc, w.a), b = termPos(cc, w.b); return a && b && <g key={w.id}><path d={wirePath(a, b, dirOf(cc, w.a), dirOf(cc, w.b), 1)} fill="none" stroke="#ffd02e" strokeWidth={2.6} strokeDasharray="6 5" strokeLinecap="round" className="march" />{[a, b].map((q, i) => <circle key={i} cx={q.x * U} cy={q.y * U} r={5.4} fill="none" stroke="#ffd02e" strokeWidth={1.8} />)}</g> })}
        </g>}
        {selPart?.ends && [0, 1].map(i => <circle key={i} className="leg" data-leg={i} data-id={selPart.id} cx={selPart.ends![i * 2] * U} cy={selPart.ends![i * 2 + 1] * U} r={3.6} fill="#fff" stroke="#e23d36" strokeWidth={1.4} />)}
        {ghostPart && <g opacity={0.85} style={{ pointerEvents: 'none' }}><PartView inst={ghostPart} />{!canPlace(c, ghostPart) && <BadMark inst={ghostPart} />}</g>}
        {placeInst && <g opacity={0.9} style={{ pointerEvents: 'none' }}><PartView inst={placeInst} />{!canPlace(c, placeInst) && <BadMark inst={placeInst} />}</g>}
        {from && cursor && <path d={wirePath(from, hoverPos && hover !== active.from ? hoverPos : cursor, dirOf(c, active.from), hover ? dirOf(c, hover) : null)} fill="none" stroke={wireColor(active.from, hover ?? '', c.wires.length)} strokeWidth={3.2} strokeLinecap="round" opacity={0.9} style={{ pointerEvents: 'none' }} />}
        {hoverPos && <circle cx={hoverPos.x * U} cy={hoverPos.y * U} r={4.4} fill="none" stroke="#ffd02e" strokeWidth={1.7} style={{ pointerEvents: 'none' }} />}
        {L.scope.ch.map((t, i) => { const p = t && termPos(c, t); return p && <g key={i} transform={`translate(${p.x * U} ${p.y * U})`} style={{ pointerEvents: 'none' }}><path d="M0 0 L7 -15 H22 V-28 H3 V-15Z" fill={i ? '#7fd4ff' : '#ffd02e'} stroke="#17182b" strokeWidth={0.8} /><text x={12.5} y={-18} textAnchor="middle" fontSize={8.5} fontWeight={700} fill="#17182b">{i + 1}</text></g> })}
        {L.meter.on && (['black', 'red'] as const).map(k => { const p = probePos(k); return <g key={k} data-probe={k} className="probe" transform={`translate(${p.x * U} ${p.y * U}) rotate(${k === 'red' ? 28 : -28})`}><path d="M0 0 L1.4 -12 H-1.4Z" fill="#d7dbe6" stroke="#17182b" strokeWidth={0.5} /><rect x={-4} y={-52} width={8} height={41} rx={3.4} fill={k === 'red' ? '#e23d36' : '#111219'} stroke="#17182b" strokeWidth={0.7} /><rect x={-5} y={-16} width={10} height={4} rx={1.6} fill={k === 'red' ? '#a8241f' : '#34364a'} /><circle cy={-30} r={14} fill="transparent" /></g> })}
      </svg>
      {hover && hoverPos && !placing && (
        <div className="tip" style={{ left: size.w / 2 + (hoverPos.x - cam.cx) * cam.z, top: size.h / 2 + (hoverPos.y - cam.cy) * cam.z }}>
          <b>{hoverPin ? hoverPin.label : hoverLabel(hover)}</b>{Number.isFinite(hv) && <span className="num">{hv.toFixed(2)} V</span>}{hoverPin?.hint && <i>{hoverPin.hint}</i>}
        </div>
      )}
      <div className="zoom"><button onClick={() => zoomAt(1.25)} aria-label="放大">+</button><button onClick={() => zoomAt(0.8)} aria-label="缩小">−</button><button onClick={fit} aria-label="看全部">⤢</button></div>
    </div>
  )
}
const hoverLabel = (t: string) => { const h = HOLE_BY_ID.get(t); if (!h) return t; return RAILS.includes(h.row) ? `电源轨 ${h.row[1] === '+' ? '＋' : '－'}，整条相通` : `${t}，同列五孔相通` }
const BadMark = ({ inst }: { inst: Inst }) => { const p = pinPos(inst, PARTS[inst.type].pins[0].id); return <g transform={`translate(${p.x * U} ${p.y * U - 16})`}><circle r={6} fill="#e23d36" /><path d="M-2.6 -2.6L2.6 2.6M2.6 -2.6L-2.6 2.6" stroke="#fff" strokeWidth={1.6} /></g> }
