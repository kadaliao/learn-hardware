import { useEffect, useMemo, useRef, useState } from 'react'
import cortex from '../assets/cortex.webp'
import { BASE_EDGES, colorOf, edgeKey, NODE, NODES } from './graph'
import { along, axon, drawAxon, drawNeuron, grow, type Axon, type Morph } from './neuron'
import { progress, useProgress } from './progress'

const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
/** 上一次画出来的生长程度；回到图谱时从这里接着长 */
const shownN = new Map<string, number>(), shownE = new Map<string, number>()
let warm = false
const R0 = 9
const MORPH = new Map<string, Morph>(NODES.map(n => [n.id, grow(n.id, R0)]))
const LBL: Record<string, [number, number]> = { }

export function BrainMap({ sel, onSel, demo, focus }: { sel: string | null; onSel: (id: string | null) => void; demo: boolean; focus: string | null }) {
  const P = useProgress()
  const box = useRef<HTMLDivElement>(null), base = useRef<HTMLCanvasElement>(null), top = useRef<HTMLCanvasElement>(null)
  const [w, setW] = useState(0)
  const st = useRef({ sel, demo, focus, hover: null as string | null, dirty: true })
  if (st.current.sel !== sel || st.current.demo !== demo || st.current.focus !== focus) st.current.dirty = true
  Object.assign(st.current, { sel, demo, focus })
  useEffect(() => { const el = box.current!, ro = new ResizeObserver(() => setW(el.clientWidth)); ro.observe(el); setW(el.clientWidth); return () => ro.disconnect() }, [])
  const h = (w * 5) / 7
  const keys = useMemo(() => [...new Set([...BASE_EDGES.map(([a, b]) => edgeKey(a, b)), ...Object.keys(P.s.edges)])].filter(k => k.split('|').every(i => NODE.has(i))), [P.ver]) // eslint-disable-line react-hooks/exhaustive-deps
  const ax = useMemo(() => {
    const m = new Map<string, Axon>()
    if (!w) return m
    const k = w / 1180
    for (const key of keys) { const [a, b] = key.split('|').map(i => NODE.get(i)!); m.set(key, axon(key, (a.x / 100) * w, (a.y / 100) * h, (b.x / 100) * w, (b.y / 100) * h, R0 * k * 1.1, R0 * k * 1.3)) }
    return m
  }, [w, h, keys])

  useEffect(() => { st.current.dirty = true }, [P.ver, w])
  useEffect(() => {
    if (!w) return
    const r = Math.min(2, devicePixelRatio), k = w / 1180
    for (const c of [base.current!, top.current!]) { c.width = w * r; c.height = h * r }
    const bx = base.current!.getContext('2d')!, tx = top.current!.getContext('2d')!
    if (!warm) { warm = true; for (const n of NODES) shownN.set(n.id, demo ? 1 : progress.mastery(n.id)); for (const e of keys) shownE.set(e, demo ? 20 : progress.edge(e)) }
    type Pulse = { e: string; t: number; v: number; rev: boolean }
    const pulses: Pulse[] = [], flash = new Map<string, number>()
    let raf = 0, last = performance.now(), next = 300, on = true
    const io = new IntersectionObserver(e => { on = e[0].isIntersecting }); io.observe(box.current!)
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (!on || document.hidden) { last = now; return }
      const dt = Math.min(50, now - last); last = now
      const S = st.current
      let moving = false
      const ease = 1 - Math.exp(-dt / (reduce ? 1 : 420))
      for (const n of NODES) { const to = S.demo ? 0.86 + ((n.x * 7) % 10) / 80 : progress.mastery(n.id), a = shownN.get(n.id) ?? 0; if (Math.abs(to - a) > 0.004) { shownN.set(n.id, a + (to - a) * ease); moving = true } else shownN.set(n.id, to) }
      for (const e of keys) { const to = S.demo ? 8 + (e.length * 5) % 16 : progress.edge(e), a = shownE.get(e) ?? 0; if (Math.abs(to - a) > 0.05) { shownE.set(e, a + (to - a) * ease); moving = true } else shownE.set(e, to) }
      const pick = S.hover ?? S.sel
      if (moving || S.dirty) {
        S.dirty = false
        bx.setTransform(r, 0, 0, r, 0, 0); bx.clearRect(0, 0, w, h)
        const near = new Set<string>(); if (pick) for (const e of keys) { const [a, b] = e.split('|'); if (a === pick || b === pick) { near.add(a); near.add(b) } }
        for (const e of keys) { const [a, b] = e.split('|'), s = shownE.get(e) ?? 0; bx.globalAlpha = pick && a !== pick && b !== pick ? 0.28 : 1; const f = S.demo ? 1 : Math.min(progress.fresh(a), progress.fresh(b)); drawAxon(bx, ax.get(e)!, s < 0.5 ? 0 : s, colorOf(a), colorOf(b), f, k * 1.05) }
        for (const n of NODES) { bx.globalAlpha = pick && n.id !== pick && !near.has(n.id) ? 0.34 : 1; const m = shownN.get(n.id)!; drawNeuron(bx, MORPH.get(n.id)!, (n.x / 100) * w, (n.y / 100) * h, k * (0.82 + m * 0.42), m < 0.01 ? 0 : m, colorOf(n.id), S.demo ? 1 : progress.fresh(n.id)) }
      }
      // 动态层：沿轴突跑的脉冲永远是电的黄色
      tx.setTransform(r, 0, 0, r, 0, 0); tx.clearRect(0, 0, w, h)
      next -= dt
      const live = keys.filter(e => (shownE.get(e) ?? 0) >= 1)
      if (!reduce && next < 0 && live.length) { next = 90 + Math.random() * 1500 / Math.min(12, live.length); const e = live[Math.floor(Math.random() * live.length)]; pulses.push({ e, t: 0, v: (90 + Math.random() * 60) * k, rev: false }) }
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i], A = ax.get(p.e)
        if (!A) { pulses.splice(i, 1); continue }
        p.t += (p.v * dt) / 1000 / A.len
        if (p.t >= 1) { flash.set(p.e.split('|')[1], 1); pulses.splice(i, 1); continue }
        for (let q = 0; q < 6; q++) { const t = p.t - (q * 5 * k) / A.len; if (t < 0) break; const [px, py] = along(A, t); tx.globalAlpha = 1 - q / 6; tx.fillStyle = q ? '#ffd02e' : '#fff6c8'; tx.beginPath(); tx.arc(px, py, (3 - q * 0.36) * k + 0.5, 0, 7); tx.fill() }
      }
      for (const [id, v] of flash) { const n = NODE.get(id)!; if (v < 0.03) { flash.delete(id); continue } flash.set(id, v * Math.exp(-dt / 220)); tx.globalAlpha = v * 0.9; tx.strokeStyle = '#ffd02e'; tx.lineWidth = 3 * k; tx.beginPath(); tx.arc((n.x / 100) * w, (n.y / 100) * h, (R0 + (1 - v) * 22) * k, 0, 7); tx.stroke() }
      if (S.focus && !S.demo) { const n = NODE.get(S.focus)!, t = (now % 1900) / 1900; tx.strokeStyle = '#23244a'; tx.lineWidth = 2; for (const q of reduce ? [0.4] : [t, (t + 0.5) % 1]) { tx.globalAlpha = (1 - q) * 0.8; tx.beginPath(); tx.arc((n.x / 100) * w, (n.y / 100) * h, (13 + q * 24) * k, 0, 7); tx.stroke() } }
      if (pick) { const n = NODE.get(pick)!; tx.globalAlpha = 1; tx.strokeStyle = '#23244a'; tx.lineWidth = 2; tx.beginPath(); tx.arc((n.x / 100) * w, (n.y / 100) * h, 17 * k, 0, 7); tx.stroke() }
      tx.globalAlpha = 1
    }
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); io.disconnect() }
  }, [w, h, ax, keys]) // eslint-disable-line react-hooks/exhaustive-deps

  const hov = (id: string | null) => { if (st.current.hover !== id) { st.current.hover = id; st.current.dirty = true } }
  return (
    <div className="brain" ref={box} style={{ height: h || undefined }} onClick={e => { if (e.target === e.currentTarget || (e.target as Element).tagName === 'CANVAS') onSel(null) }}>
      <div className="cortex" style={{ maskImage: `url(${cortex})`, WebkitMaskImage: `url(${cortex})` }} aria-hidden="true" />
      <canvas ref={base} aria-hidden="true" /><canvas ref={top} aria-hidden="true" />
      <ul aria-label="知识点">{NODES.map(n => { const m = P.mastery(n.id), o = LBL[n.id] ?? [0, 0]; return (
        <li key={n.id} style={{ left: n.x + '%', top: n.y + '%' }}><button className={(m > 0.01 || demo ? 'in' : '') + (sel === n.id ? ' on' : '') + (focus === n.id && !demo ? ' next' : '')} style={{ ['--dx' as string]: o[0] + 'px', ['--dy' as string]: o[1] + 'px' }} onClick={() => onSel(n.id)} onPointerEnter={() => hov(n.id)} onPointerLeave={() => hov(null)} onFocus={() => hov(n.id)} onBlur={() => hov(null)} aria-label={`${n.name}，${m > 0.01 ? '掌握 ' + Math.round(m * 100) + '%' : '还没学'}`}><span>{n.name}</span></button></li>
      ) })}</ul>
    </div>
  )
}
