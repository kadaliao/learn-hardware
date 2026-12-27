import { useEffect, useRef, useState } from 'react'
import { BASE_EDGES, colorOf, NODE, PATH, REGION } from '../brain/graph'
import { drawNeuron, grow } from '../brain/neuron'
import { progress, useProgress } from '../brain/progress'
import { CASE_BY_ID } from '../content/clinic'
import { LAB_BY_ID } from '../content/labs'
import { LESSONS, type Block } from '../content/lessons'
import { Icon } from '../ui/icons'
import { QuizItem } from '../ui/Quiz'
import { Rich } from '../ui/Rich'
import { VIDEO_META, VIDEOS } from '../video/meta'
import { WIDGETS } from '../widgets'

function BlockView({ b }: { b: Block }) {
  if (typeof b === 'string') return <p><Rich t={b} /></p>
  if ('w' in b) { const W = WIDGETS[b.w]; return W ? <W /> : null }
  if ('code' in b) return <figure className="snip"><pre tabIndex={0}>{b.code}</pre>{b.cap && <figcaption><Rich t={b.cap} /></figcaption>}</figure>
  if ('list' in b) return <ul className="dots">{b.list.map(l => <li key={l}><Rich t={l} /></li>)}</ul>
  return <div className="tbl"><table><thead><tr>{b.table[0].map((c, i) => <th key={i}>{c}</th>)}</tr></thead><tbody>{b.table.slice(1).map((r, i) => <tr key={i}>{r.map((c, k) => (k ? <td key={k}><Rich t={c} /></td> : <th key={k} scope="row">{c}</th>))}</tr>)}</tbody></table></div>
}

/** 陪你读完这一课的那颗神经元：读得越往下，它长得越开 */
function Companion({ id, right }: { id: string; right: number }) {
  const cv = useRef<HTMLCanvasElement>(null), r = useRef(right)
  r.current = right
  useEffect(() => {
    const c = cv.current!, x = c.getContext('2d')!, M = grow(id, 17), base = progress.mastery(id), color = colorOf(id)
    let raf = 0, m = 0, hot = 0, last = 0, seen = r.current
    const f = (now: number) => {
      raf = requestAnimationFrame(f)
      const dt = last ? Math.min(50, now - last) : 16; last = now
      const max = document.documentElement.scrollHeight - innerHeight, read = max > 0 ? Math.min(1, scrollY / max) : 0
      const to = Math.max(base, 0.05 + read * 0.5 + r.current * 0.14)
      if (r.current !== seen) { seen = r.current; hot = 1 }
      if (Math.abs(to - m) < 0.0015 && hot < 0.01 && c.height === Math.round(c.clientHeight * Math.min(2, devicePixelRatio))) return
      m += (to - m) * (1 - Math.exp(-dt / 500)); hot *= Math.exp(-dt / 700)
      const d = Math.min(2, devicePixelRatio), W = c.clientWidth, H = c.clientHeight
      if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = W * d; c.height = H * d }
      x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H)
      if (hot > 0.02) { const g = x.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * 0.5); g.addColorStop(0, `rgba(255,208,46,${hot * 0.7})`); g.addColorStop(1, 'rgba(255,208,46,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H) }
      drawNeuron(x, M, W / 2, H / 2, Math.min(W, H) / 230, m, color, 1, hot)
    }
    raf = requestAnimationFrame(f)
    return () => cancelAnimationFrame(raf)
  }, [id])
  return <canvas ref={cv} className="comp" aria-hidden="true" />
}

export default function LessonPage({ id }: { id: string }) {
  const P = useProgress(), n = NODE.get(id), L = LESSONS[id], [right, setRight] = useState(0)
  if (!n || !L) return <main className="page"><h1>没有这一课</h1><p className="lead-in"><a href="#map">回到神经图谱</a></p></main>
  const r = REGION.get(n.region)!, done = P.isDone('node-' + id), near = BASE_EDGES.filter(e => e.includes(id)).map(e => (e[0] === id ? e[1] : e[0]))
  const nx = NODE.get(PATH[PATH.indexOf(id) + 1])
  const ok = () => { const k = right + 1; setRight(k); if (k === L.quiz.length) P.complete('node-' + id, [id, ...near.filter(q => P.mastery(q) > 0.01).slice(0, 3)], 6, '学完“' + n.name + '”') }
  return (
    <main className="lesson" style={{ ['--c' as string]: r.color, ['--ci' as string]: r.ink }}>
      <aside><Companion id={id} right={right} /><h1>{n.name}</h1><p className="hook">{n.hook}</p>
        <ul className="acts">
          {n.video && <li><a href={'#video-' + n.video}><b>看</b><span>{VIDEO_META[n.video].title}</span></a></li>}
          {VIDEOS.filter(v => v.shelf && v.nodes[0] === id).map(v => <li key={v.id}><a href={'#video-' + v.id}><b>看</b><span>{v.title}</span></a></li>)}
          {n.labs.map(l => <li key={l}><a href={'#lab-' + l}><b>做</b><span>{LAB_BY_ID.get(l)!.title}</span>{P.isDone('lab-' + l) && <Icon n="check" s={16} />}</a></li>)}
          {n.cases?.map(c => <li key={c}><a href={'#case-' + c}><b>修</b><span>{CASE_BY_ID.get(c)!.title}</span>{P.isDone('case-' + c) && <Icon n="check" s={16} />}</a></li>)}
        </ul>
      </aside>
      <article>
        {L.body.map((b, i) => <BlockView key={i} b={b} />)}
        <p className="keep">{L.keep}</p>
        <section className="exam"><h2>放电三次，把它固定下来</h2>
          {L.quiz.map((q, i) => <QuizItem key={i} q={q} onRight={ok} />)}
          {(right === L.quiz.length || done) && <div className="after"><p>{right === L.quiz.length ? '这颗神经元已经染上颜色。动手做一遍，它才会长出更多分支。' : '这一课学过了。再答一遍，可以加固。'}</p><div className="row">{n.labs[0] ? <a className="btn hot" href={'#lab-' + n.labs[0]}>动手：{LAB_BY_ID.get(n.labs[0])!.title}</a> : null}{nx && <a className={'btn' + (n.labs[0] ? '' : ' hot')} href={'#node-' + nx.id}>下一课：{nx.name}</a>}<a className="btn" href="#map">回到图谱</a></div></div>}
        </section>
      </article>
    </main>
  )
}
