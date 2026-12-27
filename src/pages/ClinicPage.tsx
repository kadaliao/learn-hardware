import { useRef, useState } from 'react'
import { useProgress } from '../brain/progress'
import { AID, CASES } from '../content/clinic'
import { Icon } from '../ui/icons'
import { VIDEOS } from '../video/meta'

export default function ClinicPage({ tab, open }: { tab: string; open: string }) {
  const P = useProgress(), aid = tab === 'aid'
  return (
    <main className="page clinic">
      <h1>故障诊所</h1>
      <p className="lead-in">会接线不算学会，会找毛病才算。这里的电路都坏在新手最常坏的地方。</p>
      <div className="switch" role="tablist"><a role="tab" aria-selected={!aid} href="#clinic">练手：{CASES.length} 个病例</a><a role="tab" aria-selected={aid} href="#aid">我的真板子出问题了</a></div>
      {aid ? <Aid open={open} /> : <ol className="cases">{CASES.map(c => <li key={c.id} className={P.isDone('case-' + c.id) ? 'done' : ''}><a href={'#case-' + c.id}><blockquote>{c.symptom.replace(/[“”]/g, '')}</blockquote><p><b>{c.title}</b>{c.board === 'uno' ? 'UNO' : 'ESP32'}{P.isDone('case-' + c.id) && <span><Icon n="check" s={16} />修好了</span>}</p></a></li>)}</ol>}
    </main>
  )
}
/** 一步一步试，不好使再走下一步 */
function Aid({ open }: { open: string }) {
  const [id, setId] = useState(AID.some(a => a.id === open) ? open : AID[0].id), a = AID.find(x => x.id === id)!, film = VIDEOS.find(v => v.next === 'aid-' + id), [st, setSt] = useState<Record<string, number>>({}), n = st[id] ?? 0, fixed = n < 0, box = useRef<HTMLElement>(null)
  return (
    <div className="aid"><ul>{AID.map(x => <li key={x.id}><button aria-pressed={x.id === id} onClick={() => { setId(x.id); if (innerWidth <= 960) requestAnimationFrame(() => box.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })) }}>{x.q}</button></li>)}</ul>
      <section aria-live="polite" ref={box}><h2>{a.q}</h2><p className="note">{a.board}。按可能性从高到低排好了，从第一条试起。{film && <a href={'#video-' + film.id}>先看片子：{film.title}</a>}</p>
        <ol>{a.steps.map((s, i) => { const at = fixed ? -n - 1 : n; if (i > at) return null; return <li key={i} className={i < at ? 'past' : ''}><h3>{s.do}</h3><p>{s.why}</p>{i === at && !fixed && <div className="row"><button className="btn small hot" onClick={() => setSt({ ...st, [id]: -i - 1 })}>好了</button><button className="btn small" onClick={() => setSt({ ...st, [id]: i + 1 })}>没用，下一条</button></div>}</li> })}</ol>
        {fixed && <p className="keep">修好了。把原因记下来，下次十秒钟就能认出它。</p>}
        {!fixed && n >= a.steps.length && <p className="keep">都试过了还不行：换一块确认是好的板子，或者换一台电脑，只改一处，看问题跟着谁走。然后带上板子型号、接线表、完整代码和完整报错去提问。</p>}
        {(n !== 0) && <button className="ib" onClick={() => setSt({ ...st, [id]: 0 })}><Icon n="reset" s={16} />从头再来</button>}
      </section>
    </div>
  )
}
