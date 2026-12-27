import { PARTS } from '../engine/parts'
import { Icon } from '../ui/icons'
import { useLab, WIRE_COLORS } from './store'

export function Inspector() {
  const L = useLab(), s = L.sel
  if (!s) return null
  if (s.kind === 'wire') {
    const w = L.circuit.wires.find(x => x.id === s.id)
    if (!w) return null
    return (
      <div className="insp" role="group" aria-label="导线"><b>导线</b>
        <div className="swatches">{WIRE_COLORS.map(c => <button key={c} style={{ background: c }} aria-pressed={w.color === c} aria-label={'改颜色 ' + c} onClick={() => L.edit(k => { k.wires.find(x => x.id === w.id)!.color = c }, { merge: 'color' + w.id })} />)}</div>
        <button className="ib" onClick={() => L.remove(s)}><Icon n="trash" />拔掉</button>
      </div>
    )
  }
  const p = L.circuit.parts.find(x => x.id === s.id)
  if (!p) return null
  const d = PARTS[p.type]
  return (
    <div className="insp" role="group" aria-label={d.name}><b>{d.name}</b>
      {d.props?.map(q => q.kind === 'act'
        ? <button key={q.key} className="ib act" onClick={() => (L.running ? L.sim?.press(p.id, true) : L.say('先通电，它才有反应'))}>{q.label}</button>
        : q.kind === 'choice'
        ? q.options.length > 5
          ? <label key={q.key}>{q.label}<select id={'p-' + q.key} value={String(p.props[q.key])} onChange={e => { const o = q.options.find(x => String(x.v) === e.target.value)!; L.edit(k => { k.parts.find(x => x.id === p.id)!.props[q.key] = o.v }) }}>{q.options.map(o => <option key={String(o.v)} value={String(o.v)}>{o.label}</option>)}</select></label>
          : <div key={q.key} className="seg2" role="group" aria-label={q.label}>{q.options.map(o => <button key={String(o.v)} aria-pressed={p.props[q.key] === o.v} onClick={() => (q.live ? L.setProp(p.id, q.key, o.v) : L.edit(k => { k.parts.find(x => x.id === p.id)!.props[q.key] = o.v }))}>{o.label}</button>)}</div>
        : <label key={q.key} className="rng">{q.label}<input id={'p-' + q.key} type="range" min={q.min} max={q.max} step={q.step} value={p.props[q.key]} onChange={e => L.setProp(p.id, q.key, +e.target.value)} /><span className="num">{Math.round(p.props[q.key] * 10) / 10}{q.unit}</span></label>)}
      {p.ends && <button className="ib" onClick={() => L.flip(p.id)}><Icon n="flip" />翻转</button>}
      {d.kind !== 'mcu' && <button className="ib" onClick={() => L.remove(s)}><Icon n="trash" />移走</button>}
    </div>
  )
}
