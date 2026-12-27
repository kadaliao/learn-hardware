import { useEffect, useRef, type ReactNode } from 'react'

export const C = { mat: '#2c2e5a', deep: '#1c1e40', line: '#4a4d88', text: '#e6e3f4', volt: '#ffd02e', red: '#ff6a5f', teal: '#3fd0d8', green: '#5bd68a', orange: '#ff9a5c', blue: '#7fb0ff', violet: '#b592ff', pink: '#f1c9cf', white: '#fffdfb' }

/** 深蓝色的工作垫：页面上凡是这个颜色的地方，都可以动手 */
export function Mat({ children, say, controls }: { children: ReactNode; say?: ReactNode; controls?: ReactNode }) {
  return <figure className="widget"><div className="wview">{children}</div>{controls && <div className="wctl">{controls}</div>}{say && <figcaption>{say}</figcaption>}</figure>
}
export function Slide({ label, v, set, min, max, step = 1, show }: { label: string; v: number; set: (n: number) => void; min: number; max: number; step?: number; show: string }) {
  return <label className="slide"><span>{label}</span><input type="range" min={min} max={max} step={step} value={v} onChange={e => set(+e.target.value)} aria-label={label} aria-valuetext={show} /><b className="num">{show}</b></label>
}
export function Pick<T extends string | number>({ label, v, set, opts }: { label?: string; v: T; set: (t: T) => void; opts: [T, string][] }) {
  return <div className="pick" role="group" aria-label={label}>{label && <span>{label}</span>}{opts.map(([k, n]) => <button key={k} aria-pressed={v === k} onClick={() => set(k)}>{n}</button>)}</div>
}
/** 随屏幕缩放的画布；离开视野就停。坐标系固定宽 w、高 h */
export function Plot({ w = 640, h = 220, draw, label }: { w?: number; h?: number; draw: (x: CanvasRenderingContext2D, t: number, dt: number) => void; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null), f = useRef(draw)
  f.current = draw
  useEffect(() => {
    const c = ref.current!, x = c.getContext('2d')!
    let raf = 0, last = 0, on = true
    const io = new IntersectionObserver(e => { on = e[0].isIntersecting }); io.observe(c)
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      if (!on) { last = now; return }
      const r = Math.min(2, devicePixelRatio), W = c.clientWidth
      if (!W) return
      const pw = Math.round(W * r), ph = Math.round((W * h / w) * r)
      if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph }
      x.setTransform(pw / w, 0, 0, ph / h, 0, 0); x.clearRect(0, 0, w, h); x.lineCap = 'round'; x.lineJoin = 'round'; x.font = '15px "PingFang SC","Noto Sans SC",sans-serif'
      f.current(x, now / 1000, last ? Math.min(0.05, (now - last) / 1000) : 0); last = now
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); io.disconnect() }
  }, [w, h])
  return <canvas ref={ref} style={{ aspectRatio: `${w}/${h}` }} role="img" aria-label={label} />
}
export const txt = (x: CanvasRenderingContext2D, s: string, X: number, Y: number, color = C.text, size = 15, align: CanvasTextAlign = 'left', w = 400) => { x.fillStyle = color; x.font = `${w} ${size}px "PingFang SC","Noto Sans SC",sans-serif`; x.textAlign = align; x.fillText(s, X, Y); x.textAlign = 'left' }
export const rr = (x: CanvasRenderingContext2D, X: number, Y: number, W: number, H: number, r: number, fill?: string, stroke?: string, lw = 2) => { x.beginPath(); x.roundRect(X, Y, W, H, r); if (fill) { x.fillStyle = fill; x.fill() } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw; x.stroke() } }
export const ln = (x: CanvasRenderingContext2D, p: number[], color: string, w = 2, dash?: number[]) => { x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.strokeStyle = color; x.lineWidth = w; x.setLineDash(dash ?? []); x.stroke(); x.setLineDash([]) }
export const dot = (x: CanvasRenderingContext2D, X: number, Y: number, r: number, c: string) => { x.beginPath(); x.arc(X, Y, r, 0, 7); x.fillStyle = c; x.fill() }
export const glow = (x: CanvasRenderingContext2D, X: number, Y: number, r: number, c: string, a: number) => { if (a <= 0) return; const g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, c); g.addColorStop(1, 'transparent'); x.save(); x.globalAlpha *= Math.min(1, a); x.fillStyle = g; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); x.restore() }
export const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82]
export const ohm = (r: number) => r >= 1e6 ? +(r / 1e6).toFixed(2) + ' MΩ' : r >= 1000 ? +(r / 1000).toFixed(2) + ' kΩ' : +r.toFixed(1) + ' Ω'
export const amp = (a: number) => a >= 1 ? a.toFixed(2) + ' A' : a >= 1e-3 ? +(a * 1000).toFixed(1) + ' mA' : +(a * 1e6).toFixed(0) + ' µA'
let ac: AudioContext | null = null
export function beep(hz: number, ms = 260, type: OscillatorType = 'square', vol = 0.05) { try { ac ??= new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.value = hz; g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0, t + ms / 1000, 0.02); o.connect(g).connect(ac.destination); o.start(); o.stop(t + ms / 1000 + 0.2) } catch { /* 没有声音设备 */ } }
