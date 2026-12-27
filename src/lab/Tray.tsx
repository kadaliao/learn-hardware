import { useEffect, useRef, useState } from 'react'
import { PARTS } from '../engine/parts'
import { autoPlace } from './Bench'
import { PartIcon } from './partViews'
import { lab } from './store'

const ORDER = ['resistor', 'led', 'button', 'pot', 'capacitor', 'diode', 'nmos', 'npn', 'ldr', 'ntc', 'buzzer', 'dht', 'ultrasonic', 'pir', 'soil', 'mic', 'camera', 'oled', 'neopixel', 'servo', 'stepper', 'motor', 'relay', 'bulb', 'battery']
export type Placing = { type: string; x: number; y: number } | null

/** 粉色防静电泡棉：元件扎在上面，拖走就用 */
export function Tray({ onPlacing, want, open, onToggle }: { onPlacing: (p: Placing) => void; want?: Set<string>; open: boolean; onToggle: () => void }) {
  const st = useRef<{ type: string; x: number; y: number; on: boolean; id: number } | null>(null)
  const [tip, setTip] = useState('')
  const add = (type: string) => { const i = autoPlace(lab.circuit, type); if (!i) return lab.say('面包板满了，先挪走一些元件'); lab.edit(c => { c.parts.push(i) }); lab.select({ kind: 'part', id: i.id }) }
  useEffect(() => {
    const mv = (e: PointerEvent) => {
      const s = st.current
      if (!s || e.pointerId !== s.id) return
      // 触屏上：往上拖是取元件，横着滑是翻盒子
      if (!s.on && Math.hypot(e.clientX - s.x, e.clientY - s.y) > 8) { if (e.pointerType === 'touch' && Math.abs(e.clientX - s.x) > Math.abs(e.clientY - s.y)) { st.current = null; return } s.on = true }
      if (s.on) onPlacing({ type: s.type, x: e.clientX, y: e.clientY - (e.pointerType === 'touch' ? 50 : 0) })
    }
    const up = (e: PointerEvent) => { const s = st.current; if (!s || e.pointerId !== s.id) return; st.current = null; if (s.on) onPlacing(null); else if (e.type === 'pointerup') add(s.type) }
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up)
    return () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }
  }, [onPlacing])
  const list = want?.size ? [...ORDER].sort((a, b) => +want.has(b) - +want.has(a)) : ORDER
  return (
    <div className="tray" role="group" aria-label="元件盒，拖到台面上，或点一下自动放好">
      {open && <div className="foam">{list.map(t => (
        <button key={t} className={want?.has(t) ? 'want' : ''} onPointerDown={e => { if (e.button) return; st.current = { type: t, x: e.clientX, y: e.clientY, on: false, id: e.pointerId }; (e.target as Element).releasePointerCapture?.(e.pointerId) }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); add(t) } }} onPointerEnter={() => setTip(PARTS[t].what)} onPointerLeave={() => setTip('')}>
          <PartIcon type={t} size={50} /><span>{PARTS[t].name.replace(/ .*/, '')}</span>
        </button>
      ))}</div>}
      <p className="tray-tip"><span aria-live="polite">{open ? tip || '拖到台面上，或点一下自动放好' : ''}</span><button onClick={onToggle} aria-expanded={open}>{open ? '收起元件盒' : '打开元件盒'}</button></p>
    </div>
  )
}
