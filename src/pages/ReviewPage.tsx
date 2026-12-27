import { useMemo, useState } from 'react'
import { NODE, PATH } from '../brain/graph'
import { useProgress } from '../brain/progress'
import { LESSONS } from '../content/lessons'
import { QuizItem } from '../ui/Quiz'

export default function ReviewPage() {
  const P = useProgress(), [round, setRound] = useState(0), [i, setI] = useState(0), [ok, setOk] = useState(false), [sum, setSum] = useState({ first: 0, syn: 0 }), [io, setIo] = useState<'' | 'in' | 'out'>(''), [txt, setTxt] = useState(''), [msg, setMsg] = useState('')
  const deck = useMemo(() => {
    const due = P.due(), learned = Object.keys(P.s.nodes).filter(n => !due.includes(n)).sort(() => Math.random() - 0.5), pool = [...due, ...learned, ...(P.lit() ? [] : PATH.slice(0, 4))].slice(0, 6)
    return pool.map(id => ({ id, q: LESSONS[id].quiz[Math.floor(Math.random() * LESSONS[id].quiz.length)] }))
  }, [round]) // eslint-disable-line react-hooks/exhaustive-deps
  const cur = deck[i]
  return (
    <main className="page review">
      <h1>放电练习</h1>
      <p className="lead-in">记忆不用就会变淡。每次几道题，优先挑正在褪色的神经元。隔几天练一次，比一口气练十遍更牢。</p>
      {!deck.length ? <p>还没有学过的内容。<a href="#map">先点亮一颗神经元</a>。</p> : cur ? <section className="one" key={round + '-' + i}><p className="note">第 {i + 1} 题，共 {deck.length} 题。来自“{NODE.get(cur.id)!.name}”</p><QuizItem q={cur.q} onRight={f => { setOk(true); const g = P.fire([cur.id], f ? 3 : 1, '复习'); setSum(s => ({ first: s.first + (f ? 1 : 0), syn: s.syn + (g?.total ?? 0) })) }} />{ok && <button className="btn hot" onClick={() => { setI(i + 1); setOk(false) }}>{i + 1 < deck.length ? '下一题' : '看结果'}</button>}</section>
        : <section className="one"><p className="keep">{deck.length} 题里一次答对 {sum.first} 题，新长出 {sum.syn} 个突触。</p><div className="row"><button className="btn hot" onClick={() => { setRound(round + 1); setI(0); setSum({ first: 0, syn: 0 }) }}>再来一轮</button><a className="btn" href="#map">看看大脑</a></div></section>}
      <section className="data"><h2>你的学习记录</h2><p>只存在这个浏览器里，不会上传。换电脑时，可以把记录带走。</p>
        <div className="row"><button className="btn small" onClick={() => { setIo('out'); setTxt(P.export()); setMsg('') }}>导出记录</button><button className="btn small" onClick={() => { setIo('in'); setTxt(''); setMsg('') }}>导入记录</button><button className="btn small" onClick={() => { setIo(''); setMsg('reset') }}>清空</button></div>
        {io && <><textarea id="save" aria-label="学习记录" rows={5} value={txt} readOnly={io === 'out'} onChange={e => setTxt(e.target.value)} onFocus={e => io === 'out' && e.target.select()} placeholder="把导出的文字粘贴到这里" />{io === 'in' ? <button className="btn small hot" onClick={() => { if (P.import(txt)) { setMsg('已导入。'); setIo('') } else setMsg('这段文字不是有效的记录，请完整复制再试。') }}>确定导入</button> : <p className="note">全选并复制，存到任何地方。</p>}</>}
        {msg === 'reset' ? <p>所有神经元会退回铅笔稿，不能撤销。<button className="btn small" onClick={() => { P.reset(); setMsg('已清空。') }}>确定清空</button></p> : msg && <p role="status">{msg}</p>}
      </section>
    </main>
  )
}
