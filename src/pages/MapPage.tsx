import { useEffect, useRef, useState } from 'react'
import { BrainMap } from '../brain/BrainMap'
import { NODE, NODES, REGION, REGIONS } from '../brain/graph'
import { progress, useProgress } from '../brain/progress'
import { CASE_BY_ID } from '../content/clinic'
import { LAB_BY_ID } from '../content/labs'
import { VIDEO_META } from '../video/meta'
import { Icon } from '../ui/icons'

export function MapPage() {
  const P = useProgress()
  const [sel, setSel] = useState<string | null>(null), [demo, setDemo] = useState(() => !P.s.seen)
  const next = P.next(), n = NODE.get(next)!, started = P.lit() > 0, due = P.due()
  useEffect(() => { if (!P.s.seen) { const t = setTimeout(() => { setDemo(false); progress.s.seen = true; progress.save() }, 3600); return () => clearTimeout(t) } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // 手机上大脑比屏幕宽：先把下一颗该学的神经元摆到正中
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { const b = box.current!; b.scrollLeft = (b.scrollWidth * n.x) / 100 - b.clientWidth / 2 }, [next]) // eslint-disable-line react-hooks/exhaustive-deps
  const learned = (r: string) => NODES.filter(x => x.region === r && P.mastery(x.id) > 0.01).length
  return (
    <main className="map">
      <div className="map-scroll" ref={box}><BrainMap sel={sel} onSel={setSel} demo={demo} focus={next} /></div>
      <section className="pitch">
        <h1>把硬件<br />学进脑子里</h1>
        <p>{started ? `已经点亮 ${P.lit()} 颗神经元，长出 ${P.synapses()} 个突触。${P.streak() > 1 ? `连续 ${P.streak()} 天在练。` : ''}` : '点一颗神经元，弄懂一件事，再到工作台上亲手做一遍。一起练过的知识，会自己长到一起。'}</p>
        <div className="row"><a className="btn hot" href={'#node-' + next}>{started ? '接着学' : '从这里开始'}：{n.name}</a>
          {due.length > 0 ? <a className="btn" href="#review">复习变淡的 {due.length} 处</a> : <button className="btn" onClick={() => setDemo(!demo)}>{demo ? '回到我的大脑' : '看看学完的样子'}</button>}</div>
      </section>
      <p className="drag">左右拖动，看整颗大脑</p>
      <ul className="legend" aria-label="六个脑区">{REGIONS.map(r => <li key={r.id}><i style={{ background: r.color }} />{r.name}<span className="num">{learned(r.id)}/{NODES.filter(x => x.region === r.id).length}</span></li>)}</ul>
      {sel && <NodeCard id={sel} onClose={() => setSel(null)} />}
    </main>
  )
}

function NodeCard({ id, onClose }: { id: string; onClose: () => void }) {
  const P = useProgress(), n = NODE.get(id)!, r = REGION.get(n.region)!, m = P.mastery(id), f = P.fresh(id)
  const links = Object.entries(P.s.edges).filter(([k]) => k.split('|').includes(id)).map(([k, e]) => ({ to: k.split('|').find(x => x !== id)!, s: e.s })).filter(x => NODE.has(x.to)).sort((a, b) => b.s - a.s)
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [onClose])
  return (
    <aside className="ncard" style={{ ['--c' as string]: r.color }} aria-label={n.name}>
      <button className="x" onClick={onClose} aria-label="关闭"><Icon n="close" /></button>
      <h2>{n.name}</h2><p className="hook">{n.hook}</p>
      <div className="grow" role="img" aria-label={`掌握 ${Math.round(m * 100)}%`}><i style={{ width: m * 100 + '%' }} /></div>
      <p className="note">{m < 0.01 ? '还没点亮' : f < 0.62 ? '好久没练，开始变淡了' : links.length ? <>和{links.slice(0, 3).map((l, i) => <span key={l.to}>{i > 0 && '、'}{NODE.get(l.to)!.name}</span>)}之间共有 {links.reduce((s, l) => s + l.s, 0)} 个突触</> : '刚刚点亮'}</p>
      <a className="btn hot" href={'#node-' + id}>{m < 0.01 ? '开始学' : '再看一遍'}</a>
      <ul>
        {n.video && VIDEO_META[n.video] && <li><a href={'#video-' + n.video}><b>看</b>{VIDEO_META[n.video].title}</a></li>}
        {n.labs.map(l => <li key={l}><a href={'#lab-' + l}><b>做</b>{LAB_BY_ID.get(l)?.title}{P.isDone('lab-' + l) && <Icon n="check" s={16} />}</a></li>)}
        {n.cases?.map(c => <li key={c}><a href={'#case-' + c}><b>修</b>{CASE_BY_ID.get(c)?.title}{P.isDone('case-' + c) && <Icon n="check" s={16} />}</a></li>)}
      </ul>
    </aside>
  )
}
