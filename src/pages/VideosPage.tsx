import { useEffect, useRef } from 'react'
import { useProgress } from '../brain/progress'
import { Icon } from '../ui/icons'
import { FILMS } from '../video/films'
import { VIDEOS } from '../video/meta'
import { drawPoster, lengthOf } from '../video/player'

function Poster({ id }: { id: string }) {
  const c = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = c.current!, f = FILMS[id], m = {}; let raf = 0, T = f.poster.t, last = 0
    const still = () => drawPoster(el, f, T, m, 0.4); still(); document.fonts.ready.then(still)
    const ro = new ResizeObserver(still); ro.observe(el)
    // 鼠标移上去，海报就动起来
    const go = () => { cancelAnimationFrame(raf); last = 0; const k = (n: number) => { const dt = Math.min(0.05, (n - (last || n)) / 1000); last = n; T += dt; drawPoster(el, f, T, m, dt); raf = requestAnimationFrame(k) }; raf = requestAnimationFrame(k) }, stop = () => cancelAnimationFrame(raf), a = el.closest('a')!
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { a.addEventListener('pointerenter', go); a.addEventListener('pointerleave', stop); a.addEventListener('focus', go); a.addEventListener('blur', stop) }
    return () => { stop(); ro.disconnect(); a.removeEventListener('pointerenter', go); a.removeEventListener('pointerleave', stop); a.removeEventListener('focus', go); a.removeEventListener('blur', stop) }
  }, [id])
  return <canvas ref={c} aria-hidden="true" />
}
export default function VideosPage() {
  const P = useProgress()
  return (
    <main className="page videos"><h1>放映室</h1><p className="lead-in">十二部短片，每部一分钟左右。放到关键的地方会停下来，把旋钮交给你。</p>
      <ul className="reel">{VIDEOS.map(v => { const s = Math.round(lengthOf(FILMS[v.id])), done = P.isDone('video-' + v.id); return <li key={v.id}><a href={'#video-' + v.id}><div className="frame"><Poster id={v.id} /><span className="num">{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</span>{done && <em><Icon n="check" s={16} />看过了</em>}</div><h2>{v.title}</h2><p>{v.line}</p></a></li> })}</ul>
    </main>
  )
}
