import { useEffect, useRef } from 'react'
import { REGIONS } from '../brain/graph'
import { useProgress } from '../brain/progress'
import { Icon } from '../ui/icons'
import { FILMS } from '../video/films'
import { SHELVES, VIDEOS, type VideoMeta } from '../video/meta'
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
const card = (v: VideoMeta, done: boolean) => { const s = Math.round(lengthOf(FILMS[v.id])); return <li key={v.id}><a href={'#video-' + v.id}><div className="frame"><Poster id={v.id} /><span className="num">{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</span>{done && <em><Icon n="check" s={16} />看过了</em>}</div><h3>{v.title}</h3><p>{v.line}</p></a></li> }
/** 六个脑区在前，专门的架子在后 */
const ROWS = [...REGIONS.map(r => ({ id: r.id, name: r.name, note: '', color: r.color, L: VIDEOS.filter(v => !v.shelf && v.region === r.id) })), ...SHELVES.map(r => ({ ...r, L: VIDEOS.filter(v => v.shelf === r.id) }))]
export default function VideosPage() {
  const P = useProgress(), seen = VIDEOS.filter(v => P.isDone('video-' + v.id)).length
  return (
    <main className="page videos"><h1>放映室</h1><p className="lead-in">每个知识点都有片子，还有买零件、焊接、破案和跟着做，一共 {VIDEOS.length} 部，大多一分钟左右。放到关键的地方会停下来，把旋钮交给你。{seen > 0 && `你看过了 ${seen} 部。`}</p>
      <nav className="jump" aria-label="跳到分区">{ROWS.map(r => <button key={r.id} style={{ borderColor: r.color }} onClick={() => document.getElementById('reel-' + r.id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })}>{r.name}</button>)}</nav>
      {ROWS.map(r => <section key={r.id} aria-labelledby={'reel-' + r.id}><h2 id={'reel-' + r.id} style={{ borderColor: r.color }}>{r.name}<small>{r.L.length} 部</small></h2>{r.note && <p className="rownote">{r.note}</p>}<ul className="reel">{r.L.map(v => card(v, P.isDone('video-' + v.id)))}</ul></section>)}
    </main>
  )
}
