import { useEffect, useRef, useState } from 'react'
import { colorOf, NODE } from './graph'
import { along, axon, drawAxon, drawNeuron, grow } from './neuron'
import { progress, useProgress, type Growth } from './progress'

/** 练完以后，看着两颗神经元之间长出新的突触 */
export function GrowthToast() {
  const P = useProgress(), cv = useRef<HTMLCanvasElement>(null)
  const [g, setG] = useState<Growth | null>(null), seen = useRef(0)
  useEffect(() => { const n = P.growth; if (n && n.at !== seen.current && Date.now() - n.at < 4000) { seen.current = n.at; setG(n); const t = setTimeout(() => setG(x => (x === n ? null : x)), 6800); return () => clearTimeout(t) } }, [P.growth])
  useEffect(() => {
    const c = cv.current
    if (!g || !c) return
    const W = c.clientWidth, H = c.clientHeight, r = devicePixelRatio, x = c.getContext('2d')!
    c.width = W * r; c.height = H * r
    const ids = g.nodes.slice(0, 5), n = ids.length
    const at = ids.map((_, i) => n === 1 ? [W / 2, H / 2] : [W * (0.13 + (0.74 * i) / (n - 1)), H * (i % 2 ? 0.68 : 0.36)])
    const M = ids.map(i => grow(i, 10)), t0 = performance.now()
    const E = ids.slice(1).map((b, i) => ({ a: ids[i], b, A: axon(ids[i] + b, at[i][0], at[i][1], at[i + 1][0], at[i + 1][1], 12, 13) }))
    let raf = 0
    const f = (now: number) => {
      const t = (now - t0) / 1000, e = Math.min(1, t / 1.9), k = 1 - Math.pow(1 - e, 3)
      x.setTransform(r, 0, 0, r, 0, 0); x.fillStyle = '#2c2e5a'; x.fillRect(0, 0, W, H)
      E.forEach(({ a, b, A }) => { drawAxon(x, A, Math.max(1, Math.round(k * 16)), colorOf(a), colorOf(b), 1, 1.1, Math.min(1, t / 0.8)); const q = ((t * 0.9) % 1.4) / 1.2; if (t > 0.8 && q < 1) { const [px, py] = along(A, q); x.fillStyle = '#ffd02e'; x.beginPath(); x.arc(px, py, 3.6, 0, 7); x.fill() } })
      ids.forEach((id, i) => drawNeuron(x, M[i], at[i][0], at[i][1], 1, Math.min(1, 0.12 + k * (0.3 + progress.mastery(id) * 0.6)), colorOf(id), 1, Math.max(0, 1 - t)))
      if (t < 7) raf = requestAnimationFrame(f)
    }
    raf = requestAnimationFrame(f)
    return () => cancelAnimationFrame(raf)
  }, [g])
  if (!g) return null
  const names = g.nodes.slice(0, 4).map(i => NODE.get(i)!.name).join('、')
  return <div className="growth" role="status"><canvas ref={cv} aria-hidden="true" /><p><b>{g.total > 0 ? `长出 ${g.total} 个突触` : '一颗神经元醒了'}</b><br />{names}</p></div>
}
