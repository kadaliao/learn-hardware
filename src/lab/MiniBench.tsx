import { memo, useMemo } from 'react'
import { autowire } from '../engine/autowire'
import { PARTS } from '../engine/parts'
import type { Link } from '../engine/match'
import type { Inst } from '../engine/types'
import { Breadboard, dirOf, wirePath } from './Bench'
import { Defs, PartView } from './partViews'
import { termPos } from './store'

/** 实验的缩略图：直接画出接好的电路 */
export const MiniBench = memo(function MiniBench({ parts, links }: { parts: Inst[]; links: Link[] }) {
  const c = useMemo(() => autowire(parts, links), [parts, links])
  const box = useMemo(() => { let x0 = -1, y0 = -2, x1 = 32, y1 = 19; for (const p of parts) { const k = PARTS[p.type].kind; if (k !== 'module' && k !== 'mcu') continue; x0 = Math.min(x0, p.x - 1); y0 = Math.min(y0, p.y - (p.type === 'ultrasonic' ? 8 : 1)); x1 = Math.max(x1, p.x + PARTS[p.type].w + 1); if (k === 'module') y1 = Math.max(y1, p.y + PARTS[p.type].h + 1); else y1 = Math.max(y1, p.y + 9) } const w = x1 - x0, h = y1 - y0, W = Math.max(w, h * 1.6); return `${(x0 - (W - w) / 2) * 10} ${y0 * 10} ${W * 10} ${h * 10}` }, [parts])
  return (
    <svg viewBox={box} className="mini" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><Defs /><Breadboard />
      {c.parts.map(p => <PartView key={p.id} inst={p} />)}
      {c.wires.map((w, i) => { const a = termPos(c, w.a)!, b = termPos(c, w.b)!, d = wirePath(a, b, dirOf(c, w.a), dirOf(c, w.b), i); return <g key={w.id}><path d={d} fill="none" stroke="#17182b" strokeWidth={5} strokeLinecap="round" /><path d={d} fill="none" stroke={w.color} strokeWidth={3.8} strokeLinecap="round" /></g> })}
    </svg>
  )
})
