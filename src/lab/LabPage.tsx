import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { progress, useProgress } from '../brain/progress'
import { CASE_BY_ID } from '../content/clinic'
import { LAB_BY_ID } from '../content/labs'
import { autowire } from '../engine/autowire'
import type { Sim } from '../engine/sim'
import type { Circuit } from '../engine/types'
import { Icon } from '../ui/icons'
import { follow, stepsReady } from '../video/follow'
import { VIDEOS } from '../video/meta'
import { Bench } from './Bench'
import { CodeEditor } from './CodePane'
import { CaseGuide, Guide } from './Guide'
import { Inspector } from './Inspector'
import { Senses } from './Senses'
import { Meter, PhonePane, ScopePane, SerialPane, sound, SoundOut, WatchPane } from './Instruments'
import { FreeGuide, loadBench, saveBench } from './FreeGuide'
import { RealSheet } from './RealSheet'
import { lab as L, useLab } from './store'
import { Tray, type Placing } from './Tray'

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x))
type Tab = 'serial' | 'scope' | 'watch' | 'phone'
const TABS: [Tab, string][] = [['serial', '串口'], ['scope', '示波器'], ['watch', '变量'], ['phone', '手机']]

export default function LabPage({ labId, caseId }: { labId?: string; caseId?: string }) {
  const S = useLab()
  const lab = labId ? LAB_BY_ID.get(labId) : undefined, kase = caseId ? CASE_BY_ID.get(caseId) : undefined
  const [placing, setPlacing] = useState<Placing>(null)
  const [tab, setTab] = useState<Tab>('serial'), [pane, setPane] = useState<'guide' | 'parts' | 'code' | 'tools'>('guide')
  const [real, setReal] = useState(false), [snd, setSnd] = useState(sound.on), [tray, setTray] = useState(true)
  const booted = useRef(false)

  const reset = useCallback((keep: boolean) => {
    if (lab) {
      const hold = new Set(lab.steps.flatMap(s => (s.t === 'place' ? s.ids : [])))
      const done = keep && progress.stepsDone(lab.id).size > 0
      const saved = keep ? readBench('lab-' + lab.id) : null
      if (!keep) { progress.resetSteps(lab.id); progress.saveCode(lab.id, null) }
      L.load(done && saved ? saved : { parts: clone(lab.parts.filter(p => !hold.has(p.id))), wires: [] }, (keep && progress.s.code[lab.id]) || lab.code)
      if (done && !saved) progress.resetSteps(lab.id)
    } else if (kase) {
      const c = autowire(clone(kase.parts), kase.links)
      L.load(c, kase.code)
    } else { const b = loadBench(); L.load(b.circuit, b.code) }
    L.xray = false; L.meter = { ...L.meter, on: false }
  }, [lab, kase])
  if (!booted.current) { booted.current = true; reset(true) }
  useEffect(() => { L.emit(); return () => { L.onEdit = null; L.ghost = null; L.stop() } }, [])
  useEffect(() => { L.onEdit = () => { if (lab) writeBench('lab-' + lab.id, L.circuit); else if (!kase) saveBench(L.circuit, L.code) } }, [lab, kase])
  useEffect(() => { const s = lab?.steps[[...lab.steps.keys()].find(i => !progress.stepsDone(lab.id).has(i)) ?? 0]; const t = kase?.tab ?? (s?.t === 'check' ? s.tab : undefined); if (t) setTab(t as Tab) }, [lab, kase, progress.ver]) // eslint-disable-line react-hooks/exhaustive-deps

  const start = () => { L.toggle(); if (L.running && kase?.monitor && L.sim) L.sim.monitorBaud = kase.monitor; if (L.sim?.error) setPane('code') }
  const err = S.sim?.error, warn = useMemo(() => S.alerts.filter(a => a.line).map(a => a.line!), [S.alerts])
  const hasCode = S.code !== null && !!S.board()
  const want = useMemo(() => new Set(lab?.steps.flatMap(s => (s.t === 'place' ? s.ids.map(i => lab.parts.find(p => p.id === i)!.type) : [])) ?? []), [lab])
  const hasMcu = !!S.board()
  const line = S.sim && S.running && (S.paused || S.speed < 1) ? S.sim.vm?.line ?? 0 : 0

  return (
    <main className={'lab' + (hasCode ? '' : ' nocode')} data-pane={pane}>
      <aside className="left">{lab && <Along labId={lab.id} />}{lab ? <Guide lab={lab} onReal={() => setReal(true)} /> : kase ? <CaseGuide k={kase} /> : <FreeGuide />}
        <button className="btn toreal" onClick={() => setReal(true)}><Icon n="hammer" />搬到真实的桌面上</button>
        {(lab || kase) && <p className="foot"><a href={kase ? '#clinic' : '#labs'}>{kase ? '回到诊所' : '全部实验'}</a><button onClick={() => reset(false)}><Icon n="reset" s={16} />重新开始</button></p>}
      </aside>

      <section className="mid" aria-label="工作台">
        <div className="bar">
          <button className={'power' + (S.running ? ' on' : '')} onClick={start}><Icon n="power" />{S.running ? '断电' : '通电'}</button>
          {S.running && S.dirtyCode && <button className="btn small hot" onClick={() => L.start()}>重新运行</button>}
          <div className="seg2" role="group" aria-label="速度">{([[1, '1×', '实时'], [0.1, '1/10', '慢放 10 倍'], [0.01, '1/100', '慢放 100 倍']] as const).map(([v, t, ti]) => <button key={v} title={ti} aria-label={ti} aria-pressed={S.speed === v} onClick={() => { L.speed = v; L.emit() }}>{t}</button>)}</div>
          {hasCode && <button className="ib" onClick={() => (S.paused ? L.resume() : L.stepLine())} title={S.paused ? '继续运行' : '停下来，一行一行执行'}><Icon n={S.paused ? 'play' : 'pause'} />{S.paused ? '继续' : '单步'}</button>}
          {S.paused && <button className="ib" onClick={() => L.stepLine()}><Icon n="step" />下一行</button>}
          <span className="gap" />
          <button className="ib" aria-pressed={S.xray} onClick={() => { L.xray = !L.xray; L.emit() }}><Icon n="xray" />透视</button>
          <button className="ib" aria-pressed={S.meter.on} onClick={() => { L.meter = { ...L.meter, on: !L.meter.on }; L.emit() }}><Icon n="meter" />万用表</button>
          <button className="ib only" onClick={() => L.undo()} disabled={!S.undoS.length} aria-label="撤销"><Icon n="undo" /></button>
          <button className="ib only" onClick={() => L.redo()} disabled={!S.redoS.length} aria-label="重做"><Icon n="redo" /></button>
          <button className="ib only" aria-pressed={snd} onClick={() => { sound.on = !snd; setSnd(!snd) }} aria-label={snd ? '静音' : '打开声音'}><Icon n={snd ? 'sound' : 'mute'} /></button>
        </div>
        <div className="stage">
          <Bench placing={placing} onPlaced={() => {}} />
          {S.running && <div className="amps"><span className="num">{fmtA(hasMcu ? S.sim?.mA ?? 0 : batt(S.sim))}</span> {hasMcu ? '整板电流' : '电池电流'}{S.sim?.sleeping ? '，正在睡眠' : ''}</div>}
          <Meter />
          <div className="dock"><Inspector /><Doctor onCode={() => setPane('code')} />{S.toast && <div className="toast" role="status">{S.toast.text}</div>}</div>
        </div>
        <Tray onPlacing={setPlacing} want={want} open={tray} onToggle={() => setTray(!tray)} />
      </section>

      {hasCode && <aside className="right">
        <div className="codebox">
          <CodeEditor value={S.code!} onChange={s => { L.setCode(s); if (lab) progress.saveCode(lab.id, s); else if (!kase) saveBench(L.circuit, s) }} run={line} err={err?.line ?? 0} warn={warn} />
          {err && <div className="cerr" role="alert"><b>{err.line > 0 ? `第 ${err.line} 行：` : ''}{err.msg}</b>{err.tip && <p>{err.tip}</p>}</div>}
        </div>
        <div className="tools">
          <div className="tabs" role="tablist">{TABS.filter(t => t[0] !== 'phone' || S.board() === 'esp32').map(([k, n]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{n}</button>)}</div>
          <div className="pane">{tab === 'serial' ? <SerialPane /> : tab === 'scope' ? <ScopePane /> : tab === 'watch' ? <WatchPane /> : S.board() === 'esp32' ? <PhonePane /> : <SerialPane />}</div>
        </div>
      </aside>}

      <div className="mtabs" role="tablist" aria-label="面板">{([['guide', '步骤'], ['parts', '元件'], ...(hasCode ? [['code', '代码'], ['tools', '仪器']] : [])] as [typeof pane, string][]).map(([k, n]) => <button key={k} role="tab" aria-selected={pane === k} onClick={() => setPane(k)}>{n}</button>)}</div>
      <SoundOut /><Senses />
      {real && <RealSheet circuit={S.circuit} code={hasCode ? S.code : null} lab={lab} onClose={() => setReal(false)} />}
    </main>
  )
}
/** 有跟做片的实验：来自片子就给一条回去的路，不是就告诉你有这部片子 */
function Along({ labId }: { labId: string }) {
  const P = useProgress(), f = follow.get(), film = VIDEOS.find(v => v.lab === labId)
  if (!film) return null
  if (f?.lab !== labId) return <p className="along"><a href={'#video-' + film.id}><Icon n="play" s={16} />有一部片子，带你一章一章地做</a></p>
  const ok = stepsReady(P.stepsDone(labId), f.to)
  return <div className={'along on' + (ok ? ' ok' : '')} role="status"><p>{ok ? '这一章做好了。' : f.name + '，做完就回去接着看。'}</p><a className={'btn small' + (ok ? ' hot' : '')} href={'#video-' + f.film}><Icon n="play" s={16} />{ok ? '回去看下一章' : '先回片子'}</a></div>
}
const batt = (s: Sim | null) => (s ? s.partsOf('battery').reduce((a, b) => a + Math.abs(b.st.iAvg ?? b.st.i ?? 0), 0) * 1000 : 0)
const fmtA = (mA: number) => (mA >= 100 ? mA.toFixed(0) : mA >= 1 ? mA.toFixed(1) : mA.toFixed(3)) + ' mA'
function readBench(k: string): Circuit | null { try { return JSON.parse(localStorage.getItem('synapse-' + k) ?? 'null') } catch { return null } }
function writeBench(k: string, c: Circuit) { try { localStorage.setItem('synapse-' + k, JSON.stringify(c)) } catch { /* 存不下就算了 */ } }

/** 电路医生：一次只说最要紧的一条 */
function Doctor({ onCode }: { onCode: () => void }) {
  const S = useLab(), [all, setAll] = useState(false), list = S.alerts
  if (!S.running || !list.length) return null
  const show = all ? list : list.slice(0, 1)
  return (
    <div className="doctor" role="status">
      {show.map(a => <div key={a.id} className={'al ' + a.level}><b>{a.title}</b><p>{a.text}</p>{a.line ? <button onClick={onCode}>看第 {a.line} 行</button> : a.part ? <button onClick={() => L.select({ kind: 'part', id: a.part! })}>指给我看</button> : null}</div>)}
      {list.length > 1 && <button className="more" onClick={() => setAll(!all)}>{all ? '只看最要紧的' : `还有 ${list.length - 1} 条`}</button>}
    </div>
  )
}
