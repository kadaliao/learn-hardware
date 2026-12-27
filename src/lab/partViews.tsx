import { memo, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { LED_COLORS, MCU_POS, PARTS } from '../engine/parts'
import { hear, paint, senses } from '../engine/senses'
import type { Inst } from '../engine/types'
import { lab } from './store'

/** 1 孔距 = 10 个 SVG 单位 */
export const U = 10
const INK = '#23244a'

/** 每一帧直接改 DOM，不经过 React */
export function useTick(f: () => void, deps: unknown[] = []) {
  useEffect(() => { lab.ticks.add(f); f(); return () => { lab.ticks.delete(f) } }, deps) // eslint-disable-line react-hooks/exhaustive-deps
}
const st = (id: string) => (lab.running ? lab.sim?.part(id)?.st : undefined)

const BAND = ['#1b1b1b', '#7a4a21', '#d23a2e', '#ef7d22', '#f2c521', '#3a9c4a', '#2c63c9', '#7d49b8', '#8d8d8d', '#f3f0e8']
export function bandColors(r: number): string[] {
  let e = 0, v = r
  while (v >= 100) { v /= 10; e++ }
  while (v < 10) { v *= 10; e-- }
  const d = Math.round(v)
  return [BAND[Math.floor(d / 10)], BAND[d % 10], e < 0 ? '#c9a43a' : BAND[e], '#c9a43a']
}

function Flex({ inst, children, body }: { inst: Inst; children: ReactNode; body: number }) {
  const [ax, ay, bx, by] = inst.ends!.map(v => v * U)
  const mx = (ax + bx) / 2, my = (ay + by) / 2, ang = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI
  const L = Math.hypot(bx - ax, by - ay)
  return (
    <g>
      {L > body * 0.6 && <line x1={ax} y1={ay} x2={bx} y2={by} stroke="#8d919c" strokeWidth={1.5} strokeLinecap="round" />}
      <circle cx={ax} cy={ay} r={1.7} fill="#6f7380" /><circle cx={bx} cy={by} r={1.7} fill="#6f7380" />
      <g transform={`translate(${mx} ${my}) rotate(${ang})`}>{children}</g>
    </g>
  )
}

const Smoke = ({ id }: { id: string }) => {
  const ref = useRef<SVGGElement>(null)
  useTick(() => {
    const s = st(id), g = ref.current
    if (!g) return
    if (!s?.burned) { g.style.display = 'none'; return }
    g.style.display = ''
    const t = lab.sim!.time - (s.burnAt ?? 0)
    ;[...g.children].forEach((c, i) => { const p = ((t * 0.6 + i / 5) % 1); c.setAttribute('cy', String(-6 - p * 34)); c.setAttribute('cx', String(Math.sin(p * 5 + i * 2) * 6)); c.setAttribute('r', String(2.5 + p * 6)); c.setAttribute('opacity', String(t > 6 ? 0.12 * (1 - p) : 0.55 * (1 - p))) })
  }, [id])
  return <g ref={ref} style={{ display: 'none', pointerEvents: 'none' }}>{[0, 1, 2, 3, 4].map(i => <circle key={i} fill="#c9c6d2" />)}</g>
}

function Resistor({ inst }: { inst: Inst }) {
  const hot = useRef<SVGRectElement>(null)
  useTick(() => hot.current?.setAttribute('opacity', String(Math.min(0.75, (st(inst.id)?.hot ?? 0) * 0.75))), [inst.id])
  const b = bandColors(inst.props.ohms)
  return (
    <Flex inst={inst} body={24}>
      <path d="M-13 0c0-3.2 2-4.6 4.6-4.6 1.8 0 2.4.9 4 .9h8.8c1.6 0 2.2-.9 4-.9 2.6 0 4.6 1.4 4.6 4.6s-2 4.6-4.6 4.6c-1.8 0-2.4-.9-4-.9h-8.8c-1.6 0-2.2.9-4 .9-2.6 0-4.6-1.4-4.6-4.6z" fill="#e8cfa2" stroke={INK} strokeWidth={0.7} />
      {b.map((c, i) => <rect key={i} x={[-9.4, -4.4, -0.4, 7][i]} y={i === 0 || i === 3 ? -4.4 : -3.6} width={2.2} height={i === 0 || i === 3 ? 8.8 : 7.2} fill={c} />)}
      <rect ref={hot} x={-13} y={-4.6} width={26} height={9.2} rx={4} fill="#ff3d1f" opacity={0} />
      <Smoke id={inst.id} />
    </Flex>
  )
}

function Led({ inst }: { inst: Inst }) {
  const glow = useRef<SVGCircleElement>(null), core = useRef<SVGCircleElement>(null), dome = useRef<SVGPathElement>(null)
  const c = LED_COLORS[inst.props.color]?.hex ?? '#f33'
  useTick(() => {
    const s = st(inst.id)
    const b = s?.burned ? 0 : Math.pow(Math.min(1, Math.max(0, (s?.iAvg ?? 0)) / 0.018), 0.55)
    glow.current?.setAttribute('opacity', String(b * 0.95)); glow.current?.setAttribute('r', String(12 + b * 26))
    core.current?.setAttribute('opacity', String(b))
    dome.current?.setAttribute('fill', s?.burned ? '#3a3230' : c)
  }, [inst.id, c])
  return (
    <Flex inst={inst} body={14}>
      <circle ref={glow} r={12} fill={`url(#glow-${inst.props.color})`} opacity={0} style={{ pointerEvents: 'none' }} />
      <path ref={dome} d="M5.6 -5.9 A8 8 0 1 0 5.6 5.9 Z" fill={c} fillOpacity={0.82} stroke={INK} strokeWidth={0.8} strokeLinejoin="round" />
      <path d="M-4.6 -3.4 A6 6 0 0 1 0.6 -5.4" stroke="#fff" strokeWidth={1.4} strokeLinecap="round" fill="none" opacity={0.75} />
      <circle ref={core} r={4.6} fill="#fff" opacity={0} />
      <path d="M-4.6 0h3M-3.1 -1.5v3" stroke={INK} strokeWidth={0.8} opacity={0.75} /><path d="M2 0h2.6" stroke={INK} strokeWidth={0.8} opacity={0.75} />
      <Smoke id={inst.id} />
    </Flex>
  )
}
const Diode = ({ inst }: { inst: Inst }) => (
  <Flex inst={inst} body={18}><rect x={-9} y={-3.6} width={18} height={7.2} rx={1.2} fill="#2a2a33" stroke={INK} strokeWidth={0.6} /><rect x={4.4} y={-3.6} width={2.6} height={7.2} fill="#d7d9de" /></Flex>
)
function Cap({ inst }: { inst: Inst }) {
  const lvl = useRef<SVGCircleElement>(null)
  useTick(() => { const v = Math.min(1, Math.abs(st(inst.id)?.vc ?? 0) / 5); lvl.current?.setAttribute('stroke-dasharray', `${v * 50.3} 60`) }, [inst.id])
  return (
    <Flex inst={inst} body={20}>
      <circle r={10.5} fill="#2d3f73" stroke={INK} strokeWidth={0.8} />
      <path d="M7.4 -7.4 A10.5 10.5 0 0 1 7.4 7.4 Z" fill="#d6dbe8" />
      <circle r={7.4} fill="#c5cad6" stroke="#8d93a3" strokeWidth={0.5} /><path d="M-3.4 0h6.8M0-3.4v6.8" stroke="#8d93a3" strokeWidth={0.7} />
      <circle ref={lvl} r={8} fill="none" stroke="#ffd02e" strokeWidth={1.8} strokeDasharray="0 60" transform="rotate(-90)" />
      <path d="M8 0h1.8" stroke={INK} strokeWidth={0.9} /><Smoke id={inst.id} />
    </Flex>
  )
}
const Ldr = ({ inst }: { inst: Inst }) => (
  <Flex inst={inst} body={18}><circle r={8.6} fill="#e9a43c" stroke={INK} strokeWidth={0.7} /><path d="M-5.6 -4h9.4c2 0 2 2.6 0 2.6h-7.6c-2 0-2 2.8 0 2.8h7.6c2 0 2 2.6 0 2.6h-9.4" fill="none" stroke="#8d2f1a" strokeWidth={1.3} strokeLinecap="round" /></Flex>
)
const Ntc = ({ inst }: { inst: Inst }) => (
  <Flex inst={inst} body={14}><circle r={6.6} fill="#1f3c66" stroke={INK} strokeWidth={0.7} /><text y={2.2} textAnchor="middle" fontSize={5.4} fill="#cfe0f7" fontWeight={600}>103</text></Flex>
)
function Button({ inst }: { inst: Inst }) {
  const cap = useRef<SVGGElement>(null)
  useTick(() => cap.current?.setAttribute('transform', `translate(10 15) scale(${st(inst.id)?.pressed ? 0.86 : 1})`), [inst.id])
  return (
    <g>
      {[0, 20].map(x => [0, 30].map(y => <rect key={x + '' + y} x={x - 1.6} y={y - 2} width={3.2} height={4} rx={0.8} fill="#a9adb8" />))}
      <rect x={-4.5} y={2} width={29} height={26} rx={2.4} fill="#34364a" stroke={INK} strokeWidth={0.7} />
      {[[-1, 5.5], [21, 5.5], [-1, 24.5], [21, 24.5]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1.2} fill="#595c74" />)}
      <g ref={cap} transform="translate(10 15)" className="btn-cap"><circle r={8.6} fill="#c9302a" /><circle r={8.6} fill="none" stroke={INK} strokeWidth={0.7} /><circle r={6} fill="#e8524a" /></g>
    </g>
  )
}
function Pot({ inst }: { inst: Inst }) {
  return (
    <g>
      <rect x={-5} y={-3} width={50} height={46} rx={3} fill="#2b5fae" stroke={INK} strokeWidth={0.8} />
      {[0, 20, 40].map(x => <rect key={x} x={x - 2} y={-2} width={4} height={4} rx={0.8} fill="#c5c9d3" />)}
      <circle cx={20} cy={23} r={16.5} fill="#1f467f" />
      <path d={arc(20, 23, 15, -135, -135 + 270 * (inst.props.pos / 100))} stroke="#ffd02e" strokeWidth={2} fill="none" strokeLinecap="round" />
      <g className="knob" transform={`rotate(${-135 + 270 * (inst.props.pos / 100)} 20 23)`}><circle cx={20} cy={23} r={11.4} fill="#f4f1ea" stroke={INK} strokeWidth={0.8} /><rect x={18.7} y={12.5} width={2.6} height={9} rx={1.2} fill={INK} /></g>
    </g>
  )
}
export function arc(cx: number, cy: number, r: number, a0: number, a1: number) {
  const p = (a: number) => [cx + r * Math.sin((a * Math.PI) / 180), cy - r * Math.cos((a * Math.PI) / 180)]
  const [x0, y0] = p(a0), [x1, y1] = p(a1)
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`
}
const Transistor = ({ inst }: { inst: Inst }) => {
  const mos = inst.type === 'nmos'
  const g = useRef<SVGRectElement>(null)
  useTick(() => g.current?.setAttribute('opacity', String(Math.min(1, Math.abs(st(inst.id)?.iAvg ?? 0) / 0.1))), [inst.id])
  return (
    <g>
      {mos && <rect x={-9} y={-13} width={38} height={7} rx={1.4} fill="#b9bdc8" stroke={INK} strokeWidth={0.6} />}
      {mos ? <rect x={-9} y={-7} width={38} height={13} rx={1.5} fill="#262733" stroke={INK} strokeWidth={0.6} /> : <path d="M-6 5.5 V-3 A16 11 0 0 1 26 -3 V5.5 Z" fill="#262733" stroke={INK} strokeWidth={0.6} />}
      <text x={10} y={mos ? 0.2 : 0} textAnchor="middle" fontSize={4.6} fill="#c8cad6">{mos ? 'IRLZ44N' : 'S8050'}</text>
      {(mos ? ['G', 'D', 'S'] : ['E', 'B', 'C']).map((l, i) => <text key={l} x={i * 10} y={5} textAnchor="middle" fontSize={4.2} fill="#ffd02e" fontWeight={700}>{l}</text>)}
      <rect ref={g} x={-9} y={-7} width={38} height={1.6} fill="#ffd02e" opacity={0} />
    </g>
  )
}
function Buzzer({ inst }: { inst: Inst }) {
  const w = useRef<SVGGElement>(null)
  useTick(() => {
    const on = lab.running && !lab.paused && (lab.sim?.buzzHz(inst.id) ?? 0) > 0
    if (w.current) { w.current.style.display = on ? '' : 'none'; if (on) [...w.current.children].forEach((c, i) => { const p = (performance.now() / 700 + i / 3) % 1; c.setAttribute('r', String(23 + p * 22)); c.setAttribute('opacity', String(0.7 * (1 - p))) }) }
  }, [inst.id])
  return (
    <g>
      <g ref={w} style={{ display: 'none', pointerEvents: 'none' }}>{[0, 1, 2].map(i => <circle key={i} cx={15} cy={0} fill="none" stroke="#ffd02e" strokeWidth={1.4} />)}</g>
      <circle cx={15} cy={0} r={22} fill="#262733" stroke={INK} strokeWidth={0.8} /><circle cx={15} cy={0} r={17} fill="none" stroke="#3d3e4f" strokeWidth={1} /><circle cx={15} cy={0} r={3.6} fill="#0e0e14" />
      <text x={0} y={2.4} textAnchor="middle" fontSize={8} fill="#ffd02e" fontWeight={700}>+</text>
    </g>
  )
}

/* ————— 独立模块 ————— */
const Pins = ({ type }: { type: string }) => <>{PARTS[type].pins.map(p => <g key={p.id} transform={`translate(${p.x * U} ${p.y * U})`}><rect x={-3} y={-3} width={6} height={6} rx={1} fill="#1d1e2a" /><rect x={-1.5} y={-1.5} width={3} height={3} fill="#e4bd55" /></g>)}</>

function Bulb({ inst }: { inst: Inst }) {
  const g = useRef<SVGCircleElement>(null), f = useRef<SVGPathElement>(null)
  useTick(() => { const b = Math.min(1, Math.abs(st(inst.id)?.iAvg ?? 0) / 0.09) ** 1.6; g.current?.setAttribute('opacity', String(b)); f.current?.setAttribute('stroke', b > 0.05 ? '#ffb52e' : '#6b5a4a') }, [inst.id])
  return (
    <g>
      <circle ref={g} cx={20} cy={18} r={52} fill="url(#glow-yellow)" opacity={0} style={{ pointerEvents: 'none' }} />
      <circle cx={20} cy={18} r={18} fill="#fff" fillOpacity={0.22} stroke="#dfe2ee" strokeWidth={1.2} />
      <path ref={f} d="M14 34 V22 l3-6 3 6 3-6 3 6 V34" fill="none" strokeWidth={1.5} strokeLinejoin="round" />
      <rect x={11} y={34} width={18} height={17} rx={2} fill="#c9a43a" stroke={INK} strokeWidth={0.7} /><path d="M11 38h18M11 42h18M11 46h18" stroke="#8d6f1e" strokeWidth={0.8} />
      <path d="M13 51 L10 60 M27 51 L30 60" stroke="#8d919c" strokeWidth={1.6} /><Pins type="bulb" />
    </g>
  )
}
function Motor({ inst }: { inst: Inst }) {
  const r = useRef<SVGGElement>(null)
  useTick(() => { const s = st(inst.id); if (s && r.current) r.current.setAttribute('transform', `translate(40 34) rotate(${((s.angle ?? 0) * 9) % 360})`) }, [inst.id])
  const pump = inst.props.skin === 'pump'
  return (
    <g>
      <path d="M33 66 L30 80 M47 66 L50 80" stroke="#8d919c" strokeWidth={1.8} />
      <circle cx={40} cy={34} r={33} fill={pump ? '#cfd6e6' : '#fff'} fillOpacity={pump ? 1 : 0.1} stroke="#d6d9e6" strokeWidth={1.4} />
      {pump && <><path d="M8 24 h-14 v-10" stroke="#5aa6e8" strokeWidth={7} fill="none" /><circle cx={40} cy={34} r={24} fill="#eef2fa" stroke={INK} strokeWidth={0.6} /></>}
      <g ref={r} transform="translate(40 34)">{[0, 120, 240].map(a => <path key={a} transform={`rotate(${a}) ${pump ? 'scale(.66)' : ''}`} d="M0 -4 C10 -30 24 -24 20 -12 C16 -4 8 -2 0 4 Z" fill={pump ? '#5aa6e8' : '#f0742b'} stroke={INK} strokeWidth={0.7} />)}<circle r={6} fill="#c5cad6" stroke={INK} strokeWidth={0.7} /></g>
      <Pins type="motor" /><text x={30} y={76} fontSize={6} textAnchor="end" fill="#fff" dx={-5} dy={5}>+</text>
    </g>
  )
}
function Servo({ inst }: { inst: Inst }) {
  const h = useRef<SVGGElement>(null), t = useRef<SVGTextElement>(null)
  useTick(() => { const a = st(inst.id)?.angle ?? 90; h.current?.setAttribute('transform', `translate(40 26) rotate(${90 - a})`); if (t.current) t.current.textContent = Math.round(a) + '°' }, [inst.id])
  return (
    <g>
      <path d="M20 90 V72 M30 90 V72 M40 90 V72" stroke="#7a4a21" strokeWidth={3} /><path d="M30 90V70" stroke="#e23d36" strokeWidth={3} /><path d="M40 90V70" stroke="#f0742b" strokeWidth={3} />
      <rect x={-2} y={40} width={84} height={9} rx={2} fill="#2f6fe0" stroke={INK} strokeWidth={0.7} /><circle cx={5} cy={44.5} r={2.4} fill={INK} /><circle cx={75} cy={44.5} r={2.4} fill={INK} />
      <rect x={10} y={8} width={60} height={66} rx={4} fill="#3b7df0" stroke={INK} strokeWidth={0.8} /><circle cx={40} cy={26} r={15} fill="#2f6fe0" />
      <path d={arc(40, 26, 24, -90, 90)} stroke="#fff" strokeOpacity={0.35} strokeWidth={1.2} strokeDasharray="1.4 3" fill="none" />
      <g ref={h} transform="translate(40 26)"><path d="M-6 0 C-6 -8 -3.4 -30 0 -30 S6 -8 6 0 A6 6 0 0 1 -6 0Z" fill="#fff" stroke={INK} strokeWidth={0.8} />{[-24, -18, -12].map(y => <circle key={y} cy={y} r={1.1} fill="#9aa0b5" />)}<circle r={2.6} fill="#9aa0b5" /></g>
      <text ref={t} x={40} y={66} textAnchor="middle" fontSize={9} fill="#fff" fontWeight={600}>90°</text><Pins type="servo" />
    </g>
  )
}
/** 上面是它听见的声音，下面是麦克风模块 */
function Mic({ inst }: { inst: Inst }) {
  const w = useRef<SVGPathElement>(null), h = useRef<SVGGElement>(null)
  useTick(() => {
    const on = lab.running && lab.sim, s = st(inst.id), t = on ? lab.sim!.time : 0, src = inst.props.src
    const v = on && s?.powered ? hear(src, Math.max(0, t - 0.03), 120, 4000, s.clapAt) : null
    w.current?.setAttribute('d', 'M' + Array.from({ length: 60 }, (_, i) => { const a = v ? v[i * 2] + 120 : 0; return `${(5 + i * 1.03).toFixed(1)} ${(20 - Math.sign(a) * Math.min(13, Math.sqrt(Math.abs(a)) * 0.42)).toFixed(1)}` }).join('L'))
    h.current?.setAttribute('opacity', String(s && t - (s.clapAt ?? -9) < 0.25 ? 1 : 0))
  }, [inst.id, inst.props.src])
  return (
    <g>
      <rect x={0} y={2} width={70} height={36} rx={4} fill="#10202b" stroke={INK} strokeWidth={0.8} /><path ref={w} d="M5 20H66" stroke="#ffd02e" strokeWidth={1.6} fill="none" strokeLinejoin="round" />
      <path d="M35 38v6" stroke={INK} strokeWidth={1} strokeDasharray="2 2" />
      <rect x={4} y={44} width={62} height={38} rx={19} fill="#3a4fc4" stroke={INK} strokeWidth={0.8} /><rect x={24} y={50} width={22} height={17} rx={2} fill="#d7dae4" stroke={INK} strokeWidth={0.7} /><circle cx={35} cy={58.5} r={2.6} fill={INK} />
      <g ref={h} opacity={0} stroke="#ffd02e" strokeWidth={2} strokeLinecap="round" fill="none"><path d="M12 52l-6 -5M10 60h-7M58 52l6 -5M60 60h7" /></g>
      <path d="M10 80v10M20 80v10M30 80v10M40 80v10M50 80v10M60 80v10" stroke="#8d919c" strokeWidth={1.6} /><Pins type="mic" />
      {['SD', 'VDD', 'GND', 'L/R', 'WS', 'SCK'].map((l, i) => <text key={l} x={10 + i * 10} y={76.5} textAnchor="middle" fontSize={3.9} fill="#fff" fontWeight={600}>{l}</text>)}
    </g>
  )
}
const tiny = (view: string, t: number): string => {
  if (typeof document === 'undefined' || view === 'live' && !senses.eye) return ''
  const c = document.createElement('canvas'); c.width = 120; c.height = 90
  c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(paint(view, t, 120, 90, true)), 120, 90), 0, 0)
  return c.toDataURL('image/jpeg', 0.85)
}
/** 上面是镜头前的画面，下面是摄像头模块，一条软排线插到板子左边的座上 */
function Camera({ inst }: { inst: Inst }) {
  const im = useRef<SVGImageElement>(null), eye = useRef<SVGCircleElement>(null), at = useRef(0), view = inst.props.view, seat = inst.props.seat
  const still = useMemo(() => tiny(view, 2.6), [view])
  useTick(() => {
    const now = performance.now(), on = lab.running && lab.sim
    eye.current?.setAttribute('opacity', on && lab.sim!.eye ? '1' : '0.15')
    if (!im.current || now - at.current < 140) return
    at.current = now
    const src = on && (view === 'cat' || view === 'live') ? tiny(view, lab.sim!.time) : still
    im.current.setAttribute('href', src); im.current.setAttribute('visibility', src ? 'visible' : 'hidden')
  }, [view, still])
  const home = inst.id !== '__icon' && (!lab.circuit.parts.some(p => p.id === inst.id) || lab.board() === 'esp32'), X = MCU_POS.esp32.x * U - inst.x * U + 3, Y = MCU_POS.esp32.y * U - inst.y * U + 56, ex = home ? (seat ? X : X - 9) : 118, ey = home ? (seat ? Y : Y + 5) : 140
  const bend = Math.max(24, Math.abs(ex - 88) / 2), rib = `M88 129C${88 + bend} 129 ${ex - bend} ${ey} ${ex} ${ey}`
  return (
    <g>
      {home && <g transform={`translate(${X} ${Y})`}><rect x={-2} y={-17} width={10} height={34} rx={1.5} fill="#f4f1e6" stroke={INK} strokeWidth={0.8} /><rect x={seat ? 4 : 7} y={-17} width={4} height={34} rx={1} fill="#23242e" /></g>}
      <path d={rib} stroke={INK} strokeWidth={21} fill="none" /><path d={rib} stroke="#e89b3c" strokeWidth={19} fill="none" /><path d={rib} stroke="#c97a22" strokeWidth={12} fill="none" opacity={0.35} />
      <path d="M36 112L8 97H122L94 112Z" fill="transparent" /><path d="M36 112L8 97M94 112L122 97" stroke="#8ecbe8" strokeWidth={1} strokeDasharray="3 3" />
      <rect x={0} y={0} width={130} height={99} rx={5} fill={INK} stroke="#8ecbe8" strokeWidth={1} /><text x={65} y={53} textAnchor="middle" fontSize={8} fill="#cfd1e4">通电后打开</text>
      <image ref={im} href={still || undefined} visibility={still ? 'visible' : 'hidden'} x={5} y={4.5} width={120} height={90} />
      <rect x={36} y={104} width={58} height={48} rx={4} fill="#1d1e28" stroke="#5a5c7c" strokeWidth={0.9} /><circle cx={65} cy={128} r={17} fill="#3a3c4c" stroke="#8d919c" strokeWidth={1} /><circle cx={65} cy={128} r={10.5} fill="#0d1230" /><circle cx={65} cy={128} r={5.5} fill="#31408f" /><circle cx={61.5} cy={124} r={2.4} fill="#cfe6ff" opacity={0.9} />
      <circle ref={eye} cx={87} cy={111} r={2.6} fill="#ff4b3e" opacity={0.15} />
    </g>
  )
}
/** 左边是电机，右边是驱动板。板上四颗小灯，亮的就是正在通电的那组线圈 */
function Stepper({ inst }: { inst: Inst }) {
  const h = useRef<SVGGElement>(null), t = useRef<SVGTextElement>(null), L = useRef<SVGGElement>(null)
  useTick(() => {
    const s = st(inst.id), p = s?.pos ?? 0
    h.current?.setAttribute('transform', `translate(44 42) rotate(${s?.angle ?? 0})`)
    if (t.current) t.current.textContent = Math.round(p) + ' 步'
    if (L.current) [...L.current.children].forEach((c, i) => c.setAttribute('fill', s?.coil?.[i] ? '#ff4b3e' : '#5b2530'))
  }, [inst.id])
  return (
    <g>
      <path d="M78 40 C92 34 92 40 102 34 M78 44 C92 39 92 45 102 39 M78 48 C92 44 92 50 102 44" stroke="#f0a02b" strokeWidth={1.8} fill="none" /><path d="M78 52 C92 49 92 55 102 49" stroke="#5aa6e8" strokeWidth={1.8} fill="none" />
      <rect x={-2} y={34} width={92} height={16} rx={7} fill="#c5cad6" stroke={INK} strokeWidth={0.7} /><circle cx={5} cy={42} r={2.8} fill={INK} /><circle cx={83} cy={42} r={2.8} fill={INK} />
      <circle cx={44} cy={42} r={33} fill="#dfe3ee" stroke={INK} strokeWidth={0.9} /><rect x={32} y={70} width={24} height={9} rx={2} fill="#3b7df0" stroke={INK} strokeWidth={0.7} />
      {Array.from({ length: 24 }, (_, k) => <path key={k} d={k % 6 ? 'M0 -30V-27.5' : 'M0 -30V-25'} transform={`translate(44 42) rotate(${k * 15})`} stroke={INK} strokeWidth={k % 6 ? 0.6 : 1.3} />)}
      <g ref={h} transform="translate(44 42)"><path d="M-3.4 0 L-1.6 -23 H1.6 L3.4 0Z" fill="#e23d36" stroke={INK} strokeWidth={0.7} /><circle r={6.5} fill="#ffd02e" stroke={INK} strokeWidth={0.8} /><path d="M-3.4 -2.4H3.4M-3.4 2.4H3.4" stroke={INK} strokeWidth={0.8} /></g>
      {inst.props.jam && <g transform="translate(20 42) rotate(-90) scale(1.7)" style={{ pointerEvents: 'none' }}><path d="M-9 -16 h18 v14 a9 9 0 0 1 -18 0z" fill="#f3c7a5" stroke={INK} strokeWidth={0.8} /><path d="M-4.5 -4v9M0 -4v11M4.5 -4v9" stroke={INK} strokeWidth={0.6} /></g>}
      <rect x={100} y={6} width={86} height={80} rx={4} fill="#1d7a4c" stroke={INK} strokeWidth={0.8} />
      <rect x={106} y={26} width={13} height={34} rx={1.5} fill="#f7f8fb" stroke={INK} strokeWidth={0.6} /><rect x={128} y={34} width={50} height={16} rx={1.5} fill="#2a2a33" /><text x={153} y={44.6} textAnchor="middle" fontSize={6.6} fill="#c9cde0">ULN2003</text>
      <g ref={L}>{[0, 1, 2, 3].map(i => <circle key={i} cx={132 + i * 13} cy={18} r={4} fill="#5b2530" stroke="#fff" strokeWidth={0.8} />)}</g>
      {['A', 'B', 'C', 'D'].map((c, i) => <text key={c} x={132 + i * 13} y={30} textAnchor="middle" fontSize={5.6} fill="#fff" fontWeight={600}>{c}</text>)}
      <text ref={t} x={153} y={61} textAnchor="middle" fontSize={8} fill="#fff" fontWeight={600}>0 步</text>
      <path d="M110 86v14M120 86v14M130 86v14M140 86v14M160 86v14M170 86v14" stroke="#8d919c" strokeWidth={1.6} /><Pins type="stepper" />
      {['IN1', 'IN2', 'IN3', 'IN4', '', '−', '+'].map((l, i) => l && <text key={l} x={110 + i * 10} y={i > 4 ? 80 : 78} textAnchor="middle" fontSize={i > 4 ? 9 : 4.8} fill="#fff" fontWeight={600}>{l}</text>)}
    </g>
  )
}
function Sonar({ inst }: { inst: Inst }) {
  const w = useRef<SVGGElement>(null)
  useTick(() => { const s = st(inst.id); if (!w.current) return; const on = s?.powered && s.pings; w.current.style.display = on ? '' : 'none'; if (on) [...w.current.children].forEach((c, i) => { const p = (performance.now() / 900 + i / 3) % 1; c.setAttribute('transform', `translate(75 ${-8 - p * 46}) scale(${0.5 + p})`); c.setAttribute('opacity', String((1 - p) * 0.8)) }) }, [inst.id])
  const y = -14 - (inst.props.cm / 200) * 70
  return (
    <g>
      <g ref={w} style={{ display: 'none', pointerEvents: 'none' }}>{[0, 1, 2].map(i => <path key={i} d="M-26 6 Q0 -10 26 6" fill="none" stroke="#ffd02e" strokeWidth={2} strokeLinecap="round" />)}</g>
      <g className="obstacle" transform={`translate(75 ${y})`}><rect x={-34} y={-7} width={68} height={8} rx={2} fill="#e3a3ae" stroke={INK} strokeWidth={0.7} /><text y={-10} textAnchor="middle" fontSize={8} fill="#fff">{inst.props.cm} cm</text></g>
      <rect x={0} y={8} width={150} height={62} rx={4} fill="#1f6fb2" stroke={INK} strokeWidth={0.8} />
      {[32, 118].map(x => <g key={x}><circle cx={x} cy={36} r={25} fill="#c5cad6" stroke={INK} strokeWidth={0.8} /><circle cx={x} cy={36} r={19} fill="#4c5064" /><circle cx={x} cy={36} r={19} fill="url(#mesh)" /></g>)}
      <text x={75} y={22} textAnchor="middle" fontSize={6.4} fill="#fff">HC-SR04</text>
      {['VCC', 'TRIG', 'ECHO', 'GND'].map((l, i) => <text key={l} transform={`translate(${62 + i * 10} 71) rotate(-90)`} fontSize={5.4} fill="#fff">{l}</text>)}
      <Pins type="ultrasonic" />
    </g>
  )
}
const Dht = ({ inst }: { inst: Inst }) => (
  <g>
    <rect x={4} y={0} width={52} height={74} rx={4} fill="#f7f8fb" stroke={INK} strokeWidth={0.8} />
    {Array.from({ length: 5 }, (_, r) => Array.from({ length: 4 }, (_, c) => <rect key={r + '' + c} x={11 + c * 10} y={8 + r * 10} width={7} height={6} rx={1} fill="#b9c0d0" />))}
    <text x={30} y={68} textAnchor="middle" fontSize={7.5} fill={INK} fontWeight={600}>{inst.props.temp}° {inst.props.hum}%</text>
    <path d="M20 74v16M30 74v16M40 74v16" stroke="#8d919c" strokeWidth={1.6} /><Pins type="dht" />
    {['+', 'D', '−'].map((l, i) => <text key={l} x={20 + i * 10 + 2.4} y={82} fontSize={5} fill="#fff">{l}</text>)}
  </g>
)
let cv: HTMLCanvasElement | null = null
function Oled({ inst }: { inst: Inst }) {
  const img = useRef<SVGImageElement>(null), last = useRef(-1)
  useTick(() => {
    const s = st(inst.id), el = img.current
    if (!el) return
    if (!s?.fb) { if (last.current !== -1) { el.setAttribute('href', ''); el.style.display = 'none'; last.current = -1 } return }
    if (s.ver === last.current) return
    last.current = s.ver
    cv ??= Object.assign(document.createElement('canvas'), { width: 128, height: 64 })
    const x = cv.getContext('2d')!, d = x.createImageData(128, 64)
    const w = s.fw, h = s.fb.length / w
    for (let i = 0; i < 128 * 64; i++) { const px = i % 128, py = (i / 128) | 0; const on = (px < w && py < h ? s.fb[py * w + px] : 0) ^ (s.inv ? 1 : 0); d.data[i * 4] = on ? 190 : 6; d.data[i * 4 + 1] = on ? 236 : 8; d.data[i * 4 + 2] = on ? 255 : 16; d.data[i * 4 + 3] = 255 }
    x.putImageData(d, 0, 0)
    el.setAttribute('href', cv.toDataURL()); el.style.display = ''
  }, [inst.id])
  return (
    <g>
      <rect x={0} y={0} width={110} height={104} rx={4} fill="#23356b" stroke={INK} strokeWidth={0.8} />
      {[[6, 6], [104, 6], [6, 98], [104, 98]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={3} fill="#e4bd55" />)}
      <rect x={5} y={14} width={100} height={62} rx={2} fill="#0b0d16" /><rect x={7} y={16} width={96} height={48} fill="#06080f" />
      <image ref={img} x={7} y={16} width={96} height={48} style={{ imageRendering: 'pixelated', display: 'none' }} preserveAspectRatio="none" />
      <path d="M38 110V100M50 110V100M60 110V100M70 110V100" stroke="none" />
      {['GND', 'VCC', 'SCL', 'SDA'].map((l, i) => <text key={l} transform={`translate(${42 + i * 10} 104) rotate(-90)`} fontSize={5.6} fill="#fff">{l}</text>)}
      <Pins type="oled" />
    </g>
  )
}
function Neo({ inst }: { inst: Inst }) {
  const g = useRef<SVGGElement>(null)
  useTick(() => {
    const px = st(inst.id)?.px as number[] | undefined
    if (g.current) [...g.current.children].forEach((c, i) => {
      const v = px?.[i] ?? 0, r = (v >> 16) & 255, gg = (v >> 8) & 255, b = v & 255, m = Math.max(r, gg, b)
      const col = m ? `rgb(${Math.round((r / m) * 255)},${Math.round((gg / m) * 255)},${Math.round((b / m) * 255)})` : '#fff', k = m ? 0.25 + 0.75 * (m / 255) ** 0.5 : 0
      c.children[0].setAttribute('fill', col); c.children[0].setAttribute('opacity', String(k * 0.5)); c.children[2].setAttribute('fill', m ? col : '#eceff6'); c.children[2].setAttribute('opacity', m ? String(k) : '1')
    })
  }, [inst.id])
  return (
    <g>
      <rect x={-4} y={2} width={186} height={36} rx={3} fill="#17181f" stroke="#4a4c66" strokeWidth={0.8} />
      <g ref={g}>{Array.from({ length: inst.props.count }, (_, i) => <g key={i} transform={`translate(${24 + i * 21} 20)`}><circle r={17} opacity={0} style={{ mixBlendMode: 'screen' }} /><rect x={-7} y={-7} width={14} height={14} rx={1.6} fill="#f7f8fb" stroke={INK} strokeWidth={0.5} /><circle r={5} fill="#eceff6" /></g>)}</g>
      {['5V', 'DIN', 'GND'].map((l, i) => <text key={l} x={-7} y={12 + i * 10} textAnchor="end" fontSize={6} fill="#fff">{l}</text>)}
      <Pins type="neopixel" />
    </g>
  )
}
function Relay({ inst }: { inst: Inst }) {
  const l = useRef<SVGCircleElement>(null), arm = useRef<SVGLineElement>(null)
  useTick(() => { const on = !!st(inst.id)?.on; l.current?.setAttribute('fill', on ? '#2fd06a' : '#254a35'); arm.current?.setAttribute('x2', on ? '14' : '46') }, [inst.id])
  return (
    <g>
      <rect x={-2} y={-2} width={64} height={84} rx={4} fill="#1d3b8a" stroke={INK} strokeWidth={0.8} /><rect x={5} y={22} width={50} height={42} rx={2} fill="#2f7be0" stroke={INK} strokeWidth={0.6} />
      <line x1={30} y1={48} x2={46} y2={30} ref={arm} stroke="#fff" strokeWidth={2} strokeLinecap="round" /><circle cx={14} cy={30} r={2} fill="#fff" /><circle cx={46} cy={30} r={2} fill="#fff" /><circle cx={30} cy={48} r={2} fill="#fff" />
      {['NO', 'COM', 'NC'].map((t, i) => <text key={t} x={10 + i * 20} y={12} textAnchor="middle" fontSize={6} fill="#fff">{t}</text>)}{['VCC', 'GND', 'IN'].map((t, i) => <text key={t} x={10 + i * 10} y={74} textAnchor="middle" fontSize={4.6} fill="#fff">{t}</text>)}
      <circle ref={l} cx={50} cy={72} r={2.6} fill="#254a35" /><Pins type="relay" />
    </g>
  )
}
function Soil({ inst }: { inst: Inst }) {
  const g = useRef<SVGGElement>(null), soil = useRef<SVGPathElement>(null)
  useTick(() => {
    const wet = lab.sim?.part(inst.id)?.inst.props.wet ?? inst.props.wet
    const droop = Math.max(0, 1 - wet / 38)
    if (g.current) [...g.current.children].forEach((c, i) => c.setAttribute('transform', `rotate(${(i % 2 ? 1 : -1) * (18 + droop * 62)} 0 ${-i * 9})`))
    g.current?.setAttribute('fill', wet < 14 ? '#b8963e' : wet < 26 ? '#8fae45' : '#2e9e5b')
    soil.current?.setAttribute('fill', `rgb(${Math.round(150 - wet * 0.75)},${Math.round(110 - wet * 0.6)},${Math.round(80 - wet * 0.45)})`)
  }, [inst.id, inst.props.wet])
  return (
    <g>
      <g transform="translate(-34 62)">
        <path d="M0 0 V-52" stroke="#3c7a43" strokeWidth={2.4} /><g ref={g} fill="#2e9e5b">{[0, 1, 2, 3, 4, 5].map(i => <path key={i} d={`M0 ${-i * 9} c${i % 2 ? 8 : -8} -12 ${i % 2 ? 22 : -22} -12 ${i % 2 ? 26 : -26} -3 c${i % 2 ? -8 : 8} 6 ${i % 2 ? -18 : 18} 6 ${i % 2 ? -26 : 26} 3z`} stroke={INK} strokeWidth={0.5} />)}</g>
        <path ref={soil} d="M-27 2 H27 L24 14 H-24Z" /><path d="M-30 -2 H30 V6 H-30Z M-26 6 H26 L20 44 H-20Z" fill="#d86b45" stroke={INK} strokeWidth={0.8} />
      </g>
      <path d="M2 0 H38 V70 L20 78 L2 70Z" fill="#17181f" stroke="#4a4c66" strokeWidth={0.8} transform="translate(0 28)" /><rect x={7} y={34} width={26} height={42} rx={2} fill="#2b2d36" />
      <text x={20} y={56} textAnchor="middle" fontSize={7} fill="#fff" fontWeight={600}>{Math.round(inst.props.wet)}%</text>
      <path d="M10 104V110M20 104V110M30 104V110" stroke="#8d919c" strokeWidth={1.6} />{['GND', 'VCC', 'AO'].map((l, i) => <text key={l} transform={`translate(${12 + i * 10} 103) rotate(-90)`} fontSize={5} fill="#fff">{l}</text>)}<Pins type="soil" />
    </g>
  )
}
const Pir = ({ inst }: { inst: Inst }) => (
  <g>
    {inst.props.motion && <g transform="translate(76 34)" fill="#ffd02e"><circle cy={-16} r={7} /><path d="M-8 -7h16l3 18h-6l-1 16h-8l-1-16h-6z" /></g>}
    <rect x={0} y={4} width={60} height={68} rx={4} fill="#1f7a4d" stroke={INK} strokeWidth={0.8} /><circle cx={30} cy={36} r={25} fill="#f7f8fb" stroke={INK} strokeWidth={0.8} />
    {[-14, -5, 5, 14].map(d => <path key={d} d={`M${30 + d} ${36 - Math.sqrt(600 - d * d)}V${36 + Math.sqrt(600 - d * d)}M${30 - Math.sqrt(600 - d * d)} ${36 + d}H${30 + Math.sqrt(600 - d * d)}`} stroke="#c9cedd" strokeWidth={0.8} />)}
    <path d="M20 72v8M30 72v8M40 72v8" stroke="#8d919c" strokeWidth={1.6} /><Pins type="pir" />{['VCC', 'OUT', 'GND'].map((t, i) => <text key={t} x={20 + i * 10} y={70} textAnchor="middle" fontSize={4} fill="#fff">{t}</text>)}
  </g>
)
const Battery = ({ inst }: { inst: Inst }) => {
  const k = inst.props.kind as string
  return (
    <g>
      <path d="M30 72V80" stroke="#e23d36" strokeWidth={2.6} /><path d="M50 72V80" stroke="#111" strokeWidth={2.6} />
      <rect x={0} y={0} width={80} height={72} rx={5} fill="#15161e" stroke="#4a4c66" strokeWidth={0.8} />
      {k === 'lipo' ? <g><rect x={9} y={12} width={62} height={46} rx={3} fill="#c5cad6" /><rect x={9} y={12} width={62} height={9} fill="#e9b04a" /><text x={40} y={43} textAnchor="middle" fontSize={11} fill={INK} fontWeight={600}>3.7V</text></g>
        : k === '9v' ? <g><rect x={14} y={14} width={52} height={50} rx={3} fill="#f0742b" /><rect x={14} y={14} width={52} height={14} fill="#23244a" /><text x={40} y={50} textAnchor="middle" fontSize={16} fill="#fff" fontWeight={700}>9V</text></g>
          : Array.from({ length: k === 'aa2' ? 2 : 4 }, (_, i) => <g key={i} transform={`translate(${k === 'aa2' ? 20 + i * 22 : 7 + i * 17} 7)`}><rect y={3} width={14} height={54} rx={2} fill="#2e9e5b" /><rect y={3} width={14} height={16} fill="#f5b700" /><rect x={4} width={6} height={4} fill="#c5cad6" /></g>)}
      <text x={24} y={78} fontSize={9} fill="#ff8a80" textAnchor="end" fontWeight={700}>+</text><text x={56} y={77} fontSize={9} fill="#fff" fontWeight={700}>−</text><Pins type="battery" />
    </g>
  )
}

/* ————— 主板 ————— */
const Header = ({ x, y, n }: { x: number; y: number; n: number }) => <g><rect x={x - 5} y={y - 5} width={n * 10} height={10} rx={1} fill="#17181f" />{Array.from({ length: n }, (_, i) => <rect key={i} x={x + i * 10 - 2} y={y - 2} width={4} height={4} rx={0.6} fill="#000" stroke="#4a4c5a" strokeWidth={0.6} />)}</g>

function Uno({ inst }: { inst: Inst }) {
  const l = useRef<SVGCircleElement>(null), on = useRef<SVGCircleElement>(null), tx = useRef<SVGCircleElement>(null), ver = useRef(0)
  useTick(() => {
    const s = lab.running ? lab.sim : null
    on.current?.setAttribute('opacity', s?.powered ? '1' : '0.15')
    const p = s?.pins.get(13); l.current?.setAttribute('opacity', String(s?.powered && p?.mode === 1 ? 0.15 + 0.85 * (p.pwm ? p.duty : p.f) : 0.15))
    tx.current?.setAttribute('opacity', s && s.serialVer !== ver.current ? '1' : '0.15'); if (s) ver.current = s.serialVer
  }, [])
  return (
    <g>
      <path d="M4 0 H262 L268 8 V44 L278 54 V156 L268 166 V206 Q268 210 264 210 H4 Q0 210 0 206 V4 Q0 0 4 0Z" fill="#00838c" stroke={INK} strokeWidth={1} />
      <path d="M150 60 H120 L104 76 V120 M230 66 H190 L176 80 M60 150 H100 L112 162 H150 M210 150 L224 164 V184" stroke="#19a0a8" strokeWidth={2} fill="none" />
      <rect x={-22} y={36} width={62} height={46} rx={2} fill="#c5cad6" stroke={INK} strokeWidth={0.8} /><path d="M-22 48h50M-22 70h50" stroke="#969cab" strokeWidth={1} />
      <rect x={-10} y={146} width={50} height={38} rx={3} fill="#1b1c25" stroke={INK} strokeWidth={0.8} /><circle cx={-10} cy={165} r={0} />
      <rect x={128} y={132} width={128} height={34} rx={2} fill="#24252f" stroke={INK} strokeWidth={0.6} />{Array.from({ length: 14 }, (_, i) => <g key={i}><rect x={132 + i * 9} y={128} width={4} height={5} fill="#c5cad6" /><rect x={132 + i * 9} y={165} width={4} height={5} fill="#c5cad6" /></g>)}
      <text x={192} y={152} textAnchor="middle" fontSize={7} fill="#9a9db0">ATmega328P</text>
      <rect x={62} y={62} width={24} height={24} rx={1.5} fill="#24252f" transform="rotate(45 74 74)" />
      <text x={150} y={92} textAnchor="middle" fontSize={21} fill="#fff" fontWeight={700} letterSpacing={0.5}>UNO</text><text x={150} y={106} textAnchor="middle" fontSize={8} fill="#c8f1f2">Arduino 兼容板</text>
      <Header x={74} y={10} n={10} /><Header x={180} y={10} n={8} /><Header x={130} y={200} n={6} /><Header x={200} y={200} n={6} />
      {PARTS.uno.pins.map(p => <text key={p.id} transform={`translate(${p.x * U + 2.2} ${p.y < 10 ? 19 : 191}) rotate(-90)`} textAnchor={p.y < 10 ? 'end' : 'start'} fontSize={6.6} fill="#fff" fontWeight={500}>{p.label}</text>)}
      <text x={215} y={48} textAnchor="middle" fontSize={6} fill="#c8f1f2">数字引脚（~ 可调光）</text>
      <g fontSize={5.6} fill="#fff"><circle ref={l} cx={112} cy={48} r={2.6} fill="#ffc21a" opacity={0.15} /><text x={118} y={50}>L</text><circle ref={tx} cx={112} cy={57} r={2.6} fill="#ffc21a" opacity={0.15} /><text x={118} y={59}>TX</text><circle ref={on} cx={240} cy={92} r={2.6} fill="#4dff8b" opacity={0.15} /><text x={246} y={94}>ON</text></g>
      {!inst.props.usb && <text x={8} y={62} textAnchor="middle" fontSize={7} fill={INK}>未插</text>}
    </g>
  )
}
function Esp({ inst }: { inst: Inst }) {
  const l = useRef<SVGCircleElement>(null), on = useRef<SVGCircleElement>(null), wf = useRef<SVGGElement>(null)
  useTick(() => {
    const s = lab.running ? lab.sim : null
    on.current?.setAttribute('opacity', s?.powered ? '1' : '0.15')
    const p = s?.pins.get(2); l.current?.setAttribute('opacity', String(s?.powered && !s.sleeping && p?.mode === 1 ? 0.12 + 0.88 * (p.pwm ? p.duty : p.f) : 0.12))
    if (wf.current) { const up = s && s.net.ssid && s.net.up(s.time * 1e6), join = s && s.net.ssid && !up; wf.current.setAttribute('opacity', up ? '1' : join ? String(0.3 + 0.5 * Math.abs(Math.sin(performance.now() / 200))) : '0.18') }
  }, [])
  return (
    <g>
      <rect x={0} y={0} width={210} height={112} rx={6} fill="#17181f" stroke="#5a5c7c" strokeWidth={1} />
      {[[8, 20], [202, 20], [8, 92], [202, 92]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={4} fill="#2c2e5a" stroke="#e4bd55" strokeWidth={1.4} />)}
      <rect x={18} y={26} width={86} height={60} rx={2} fill="#c5cad6" stroke={INK} strokeWidth={0.8} /><rect x={18} y={26} width={18} height={60} fill="#23242e" /><path d="M22 32h10v8h-10v8h10v8h-10v8h10v8h-10v8h10" stroke="#e4bd55" strokeWidth={1.6} fill="none" />
      <text x={70} y={52} textAnchor="middle" fontSize={8.6} fill={INK} fontWeight={700}>ESP32</text><text x={70} y={62} textAnchor="middle" fontSize={5} fill="#5d6173">{inst.props.cam ? 'WROVER-E' : 'WROOM-32E'}</text>
      <g ref={wf} transform="translate(70 77)" stroke="#e23d36" strokeWidth={1.8} fill="none" strokeLinecap="round" opacity={0.18}><path d="M-6 -4a8.5 8.5 0 0 1 12 0M-3.4 -1.2a4.8 4.8 0 0 1 6.8 0" /><circle cy={2} r={0.8} fill="#e23d36" /></g>
      <rect x={116} y={34} width={18} height={18} rx={1} fill="#2b2d36" /><rect x={118} y={62} width={14} height={20} rx={1} fill="#2b2d36" />
      <rect x={184} y={40} width={34} height={32} rx={2} fill="#c5cad6" stroke={INK} strokeWidth={0.8} /><text x={201} y={58} textAnchor="middle" fontSize={5.4} fill="#6a6f80">USB</text>
      {[['EN', 26], ['BOOT', 78]].map(([t, y]) => <g key={t}><rect x={152} y={+y} width={18} height={11} rx={1.5} fill="#c5cad6" /><circle cx={161} cy={+y + 5.5} r={3.4} fill="#23242e" /><text x={149} y={+y + 7.5} textAnchor="end" fontSize={5} fill="#cfd1e4">{t}</text></g>)}
      <circle ref={l} cx={146} cy={56} r={3} fill="#4d8dff" opacity={0.12} /><text x={146} y={66} textAnchor="middle" fontSize={4.6} fill="#cfd1e4">D2</text><circle ref={on} cx={160} cy={56} r={3} fill="#ff5a4d" opacity={0.15} /><text x={160} y={66} textAnchor="middle" fontSize={4.6} fill="#cfd1e4">电源</text>
      <Header x={30} y={6} n={15} /><Header x={30} y={106} n={15} />
      {PARTS.esp32.pins.map(p => <text key={p.id} x={p.x * U} y={p.y < 5 ? 19 : 97.5} textAnchor="middle" fontSize={4.9} fill={p.hint ? '#ffcf87' : '#fff'} fontWeight={600}>{p.label}</text>)}
      {!inst.props.usb && <text x={201} y={82} textAnchor="middle" fontSize={5} fill="#fff">未插</text>}
    </g>
  )
}

const VIEWS: Record<string, (p: { inst: Inst }) => ReactNode> = { resistor: Resistor, led: Led, diode: Diode, capacitor: Cap, ldr: Ldr, ntc: Ntc, button: Button, pot: Pot, npn: Transistor, nmos: Transistor, buzzer: Buzzer, bulb: Bulb, motor: Motor, servo: Servo, stepper: Stepper, mic: Mic, camera: Camera, ultrasonic: Sonar, dht: Dht, oled: Oled, neopixel: Neo, relay: Relay, soil: Soil, pir: Pir, battery: Battery, uno: Uno, esp32: Esp }
export const PartView = memo(function PartView({ inst }: { inst: Inst }) {
  const V = VIEWS[inst.type]
  return inst.ends ? <V inst={inst} /> : <g transform={`translate(${inst.x * U} ${inst.y * U})`}><V inst={inst} /></g>
})

export const Defs = () => (
  <defs>
    {Object.entries(LED_COLORS).map(([k, c]) => <radialGradient key={k} id={'glow-' + k}><stop offset="0" stopColor={c.hex} stopOpacity={0.95} /><stop offset="0.35" stopColor={c.hex} stopOpacity={0.45} /><stop offset="1" stopColor={c.hex} stopOpacity={0} /></radialGradient>)}
    <pattern id="mesh" width={4} height={4} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H4M0 0V4" stroke="#7a7f94" strokeWidth={0.8} /></pattern>
  </defs>
)

/** 元件盒里的小图 */
export function PartIcon({ type, size = 52 }: { type: string; size?: number }) {
  const d = PARTS[type]
  const inst: Inst = { id: '__icon', type, x: 0, y: 0, props: { ...d.defaults }, ends: d.kind === 'flex' ? [0, 0, d.span![0], d.span![1]] : undefined }
  const box = d.kind === 'flex' ? [-14, -14, d.span![0] * 10 + 28, 28] : type === 'button' ? [-10, -4, 40, 38] : type === 'pot' ? [-10, -8, 60, 56] : type === 'buzzer' ? [-12, -26, 54, 52] : type === 'npn' || type === 'nmos' ? [-14, -20, 48, 34] : type === 'ultrasonic' ? [-6, 0, 162, 90] : type === 'neopixel' ? [-24, -14, 214, 70] : type === 'soil' ? [-68, -14, 112, 130] : type === 'uno' ? [-24, -4, 306, 218] : type === 'esp32' ? [-4, -4, 226, 120] : [-10, -6, d.w * 10 + 20, d.h * 10 + 14]
  return <svg viewBox={box.join(' ')} width={size} height={size} aria-hidden="true"><PartView inst={inst} /></svg>
}
