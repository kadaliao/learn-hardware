import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { progress, useProgress } from '../brain/progress'
import { CASES } from '../content/clinic'
import { allLinks, LABS } from '../content/labs'
import { ctxOf, makeCtx } from '../content/runner'
import type { Case, Lab, Step } from '../content/types'
import { nextWire } from '../engine/autowire'
import { matchCircuit, pinName, type Link, type Target } from '../engine/match'
import { fmtFarad, fmtOhm, LED_COLORS, PARTS } from '../engine/parts'
import { Sim } from '../engine/sim'
import type { Inst } from '../engine/types'
import { Icon } from '../ui/icons'
import { VIDEOS } from '../video/meta'
import { canPlace } from './aim'
import { autoPlace } from './Bench'
import { useTick } from './partViews'
import { lab as L, newId, useLab, wireColor } from './store'

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x))
export const targetOf = (parts: Inst[], links: Link[]): Target => ({ roles: Object.fromEntries(parts.map(p => [p.id, { type: p.type }])), links })
const nameOf = (parts: Inst[], id: string) => {
  const p = parts.find(x => x.id === id)!
  if (p.type === 'uno') return 'UNO'
  if (p.type === 'esp32') return 'ESP32'
  if (p.type === 'led') return LED_COLORS[p.props.color].name + '灯'
  if (p.type === 'resistor') return parts.filter(x => x.type === 'resistor').length > 1 ? ({ rg: '栅极电阻', rp: '上拉电阻' } as any)[id] ?? '电阻 ' + (parts.filter(x => x.type === 'resistor').indexOf(p) + 1) : '电阻'
  if (p.type === 'motor') return p.props.skin === 'pump' ? '水泵' : '风扇'
  return PARTS[p.type].name.replace(/ .*/, '')
}
const pinLabel = (parts: Inst[], t: string) => { const i = t.indexOf('.'), id = t.slice(0, i), pin = t.slice(i + 1), p = parts.find(x => x.id === id)!; return { who: nameOf(parts, id), pin: p.type === 'resistor' ? '一端' : pinName(p.type, pin) } }

/** 把正文里的 `code` 变成代码样式 */
export const Rich = ({ t }: { t: string }): ReactNode => t.split(/(`[^`]+`)/).map((s, i) => (s.startsWith('`') ? <code key={i}>{s.slice(1, -1)}</code> : s))

function applyWire(t: Target, link: Link) { const w = nextWire(L.circuit, t, link); if (w) L.addWire(w.a, w.b, wireColor(w.a, w.b, L.circuit.wires.length)); else L.say('没有空位了，先挪开挡路的线'); return !!w }

export function Guide({ lab, onReal }: { lab: Lab; onReal: () => void }) {
  const S = useLab(), P = useProgress()
  const links = useMemo(() => allLinks(lab), [lab]), target = useMemo(() => targetOf(lab.parts, links), [lab, links])
  const done = P.stepsDone(lab.id), cur = lab.steps.findIndex((_, i) => !done.has(i)), finished = cur < 0
  const m = useMemo(() => matchCircuit(S.circuit, target), [S.circuit, target])
  const mem = useRef<{ k: string; sim: Sim | null; v: Record<string, any> }>({ k: '', sim: null, v: {} })
  const stat = useRef<{ c: unknown; s: Sim } | null>(null)
  const [pick, setPick] = useState<number | null>(null)
  const step = cur >= 0 ? lab.steps[cur] : null
  const lastT = useRef(0)
  const mark = (i: number) => { L.ghost = null; setPick(null); P.markStep(lab.id, i); if (lab.steps.every((_, k) => k === i || P.stepsDone(lab.id).has(k))) P.complete('lab-' + lab.id, lab.nodes, 8, '完成实验“' + lab.title + '”') }

  // 摆放和接线：电路一变就核对
  useEffect(() => {
    if (!step) return
    if (step.t === 'place') { const need: Record<string, number> = {}; for (const p of lab.parts) need[p.type] = (need[p.type] ?? 0) + 1; const ids = step.ids.map(i => lab.parts.find(p => p.id === i)!.type); if (ids.every(t => S.circuit.parts.filter(p => p.type === t).length >= need[t])) mark(cur) }
    if (step.t === 'wire') { const off = links.indexOf(step.links[0]); if (step.links.every((_, i) => m.ok[off + i])) mark(cur) }
  }, [S.circuit, cur, m]) // eslint-disable-line react-hooks/exhaustive-deps

  // 现象类步骤：运行时每 40 毫秒看一眼
  useTick(() => {
    if (step?.t !== 'check') return
    const now = performance.now()
    if (now - lastT.current < 40) return
    lastT.current = now
    const k = lab.id + cur
    if (mem.current.k !== k || mem.current.sim !== S.sim) mem.current = { k, sim: S.sim, v: {} }
    let x = ctxOf(S, m.placed, mem.current.v)
    if (!x && S.meter.on) { if (stat.current?.c !== S.circuit) stat.current = { c: S.circuit, s: new Sim(S.circuit, null) }; x = makeCtx(stat.current.s, S.circuit, '', m.placed, mem.current.v, S.meter, S.scope.ch) }
    try { if (x && step.check(x)) mark(cur) } catch { /* 元件被拿走时读不到状态，等下一次 */ }
  }, [cur, S.ver, m])

  const placeAll = (ids: string[]) => { for (const id of ids) { const r = lab.parts.find(p => p.id === id)!; if (S.circuit.parts.some(p => p.id === id)) continue; const i = canPlace(L.circuit, r) ? clone(r) : autoPlace(L.circuit, r.type); if (i) L.edit(c => { c.parts.push({ ...i, id: c.parts.some(p => p.id === r.id) ? newId(r.type) : r.id, props: { ...r.props } }) }) } }
  const nxt = LABS[LABS.indexOf(lab) + 1]
  return (
    <div className="guide">
      <h1>{lab.title}</h1><p className="blurb">{lab.blurb}</p>
      <ol className="steps">{lab.steps.map((s, i) => {
        const ok = done.has(i), on = i === cur
        return (
          <li key={i} className={ok ? 'ok' : on ? 'on' : ''} aria-current={on ? 'step' : undefined}>
            <span className="node" aria-hidden="true">{ok && <Icon n="check" s={13} />}</span>
            <h2>{s.title}</h2>
            {on && <StepBody lab={lab} s={s} ok={k => m.ok[links.indexOf(k)]} pick={pick} setPick={v => setPick(v)} mark={() => mark(i)} place={placeAll} target={target} />}
            {ok && s.t === 'ask' && <p className="why">{s.why}</p>}
          </li>
        )
      })}</ol>
      {finished && <div className="fin"><h2>做成了</h2><p>代码和接线都留在台面上，随便改，改坏了可以重来。</p><div className="row"><button className="btn" onClick={onReal}><Icon n="hammer" />搬到现实</button>{nxt && <a className="btn hot" href={'#lab-' + nxt.id}>下一个：{nxt.title}</a>}</div></div>}
    </div>
  )
}

function StepBody({ lab, s, ok, pick, setPick, mark, place, target }: { lab: Lab; s: Step; ok: (l: Link) => boolean; pick: number | null; setPick: (n: number) => void; mark: () => void; place: (ids: string[]) => void; target: Target }) {
  const S = useLab()
  const showGhost = () => { if (s.t !== 'wire') return; const l = s.links.find(x => !ok(x)); if (!l) return; const w = nextWire(S.circuit, target, l); if (!w) return L.say('先把需要的元件放到台面上'); L.ghost = { parts: [], wires: [{ id: 'g', a: w.a, b: w.b, color: '#fff' }] }; L.emit() }
  useEffect(() => { if (L.ghost) { L.ghost = null; L.emit() } }, [S.circuit])
  return (
    <div className="body">
      <p><Rich t={s.text} /></p>
      {s.t === 'place' && <><ul className="need">{s.ids.map(id => { const p = lab.parts.find(x => x.id === id)!; const v = p.type === 'resistor' ? fmtOhm(p.props.ohms) : p.type === 'capacitor' ? fmtFarad(p.props.farads) : ''; return <li key={id}>{nameOf(lab.parts, id)} {v}</li> })}</ul><button className="btn small" onClick={() => place(s.ids)}>帮我放好</button></>}
      {s.t === 'wire' && <>
        <ul className="wl">{s.links.map((l, i) => { const a = pinLabel(lab.parts, l[0]), b = pinLabel(lab.parts, l[1]); return <li key={i} className={ok(l) ? 'ok' : ''}><i>{ok(l) && <Icon n="check" s={12} />}</i><span>{a.who}<b>{a.pin}</b></span><em /><span>{b.who}<b>{b.pin}</b></span></li> })}</ul>
        <div className="row"><button className="btn small" onClick={showGhost}>指给我看</button><button className="btn small" onClick={() => { const l = s.links.find(x => !ok(x)); if (l) applyWire(target, l) }}>帮我接一根</button></div>
      </>}
      {s.t === 'check' && s.answer && <button className="btn small" onClick={() => { L.setCode(s.answer!); if (L.running) L.start(); L.say('参考代码已放进编辑器。想改回去，在编辑器里按撤销') }}>看参考代码</button>}
      {s.t === 'ask' && <div className="ask">{s.options.map((o, i) => <button key={i} className={pick === i ? (i === s.a ? 'yes' : 'no') : ''} onClick={() => setPick(i)}>{o}</button>)}{pick !== null && (pick === s.a ? <><p className="why">{s.why}</p><button className="btn small hot" onClick={mark}>继续</button></> : <p className="why">不是这个。再想想，或者回到台面上试一试。</p>)}</div>}
    </div>
  )
}

export function CaseGuide({ k }: { k: Case }) {
  const S = useLab(), P = useProgress()
  const [open, setOpen] = useState(0), [ans, setAns] = useState(false), [won, setWon] = useState(false)
  const target = useMemo(() => targetOf(k.fix.parts ?? k.parts, k.fix.links ?? k.links), [k])
  const m = useMemo(() => matchCircuit(S.circuit, target), [S.circuit, target])
  const mem = useRef<{ sim: Sim | null; v: Record<string, any>; since: number }>({ sim: null, v: {}, since: -1 })
  useTick(() => {
    if (won || !S.sim || S.sim.error) return
    const c = mem.current
    if (c.sim !== S.sim) mem.current = { sim: S.sim, v: {}, since: -1 }
    const x = ctxOf(S, m.placed, mem.current.v)
    let ok = false
    try { ok = !!x && k.fixed(x) } catch { ok = false }
    if (!ok) { mem.current.since = -1; return }
    if (mem.current.since < 0) mem.current.since = S.sim.time
    if (S.sim.time - mem.current.since >= k.hold) { setWon(true); P.complete('case-' + k.id, [...k.nodes, 'debug'], ans ? 3 : 9, '修好了“' + k.title + '”') }
  }, [won, S.ver, m, ans])
  const nxt = CASES[CASES.indexOf(k) + 1], film = VIDEOS.find(v => v.next === 'case-' + k.id)
  return (
    <div className="guide case">
      <h1>{k.title}</h1>
      <blockquote>{k.symptom}</blockquote>
      {won ? <div className="fin"><h2>修好了</h2><p>{k.answer}</p><p><b>带走这一条：</b>{k.lesson}</p><div className="row"><a className="btn" href="#clinic">回到诊所</a>{film && <a className="btn" href={'#video-' + film.id}>看这个案子的片子</a>}{nxt && <a className="btn hot" href={'#case-' + nxt.id}>下一位：{nxt.title}</a>}</div></div> : <>
        <p>先通电看现象，再动手。修好以后，这里会自动认出来。</p>
        <h2 className="sub">线索</h2>
        <ol className="clues">{k.clues.slice(0, open).map(c => <li key={c}>{c}</li>)}</ol>
        <div className="row">{open < k.clues.length && <button className="btn small" onClick={() => setOpen(open + 1)}>{open ? '再给一条线索' : '给我一条线索'}</button>}{open >= k.clues.length && !ans && <button className="btn small" onClick={() => setAns(true)}>直接看答案</button>}</div>
        {ans && <p className="why"><b>答案：</b>{k.answer}</p>}
      </>}
    </div>
  )
}
export { progress }
