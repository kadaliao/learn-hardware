import { useState } from 'react'
import type { Quiz } from '../content/lessons'
import { Icon } from './icons'
import { Rich } from './Rich'

/** 答错可以重选；onRight 只在第一次答对时触发，first 表示是否一次就对 */
export function QuizItem({ q, onRight, n }: { q: Quiz; onRight: (first: boolean) => void; n?: string }) {
  const [tried, setTried] = useState<number[]>([]), right = tried.includes(q.a)
  return (
    <fieldset className="quiz"><legend>{n}{q.q}</legend>
      {q.o.map((o, i) => { const t = tried.includes(i); return <button key={i} disabled={right && i !== q.a || (t && i !== q.a)} className={t ? (i === q.a ? 'yes' : 'no') : ''} onClick={() => { if (right) return; setTried([...tried, i]); if (i === q.a) onRight(tried.length === 0) }}>{t && <Icon n={i === q.a ? 'check' : 'close'} s={17} />}{o}</button> })}
      <div aria-live="polite">{right ? <p className="why"><Rich t={q.why} /></p> : tried.length > 0 && <p className="why">再想想。</p>}</div>
    </fieldset>
  )
}
