import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { NODE } from '../brain/graph'
import { progress } from '../brain/progress'
import { Icon } from '../ui/icons'
import { FILMS } from '../video/films'
import { follow, stepsReady } from '../video/follow'
import { stateAt } from '../video/state'
import { VIDEO_META, VIDEOS } from '../video/meta'
import { captions, Clock, drawPoster, render, shown, timeline } from '../video/player'
import { tone } from '../video/tone'
import type { Film, Stop, V } from '../video/types'

const mm = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`
export default function VideoPage({ id }: { id: string }) { const f = FILMS[id]; return f ? <Player f={f} /> : <main className="page"><h1>没有这部片子</h1><p className="lead-in"><a href="#videos">回到放映室</a></p></main> }

function Player({ f }: { f: Film }) {
  const M = VIDEO_META[f.id], { at, end } = useMemo(() => timeline(f), [f]), caps = useMemo(() => captions(f), [f])
  const cv = useRef<HTMLCanvasElement>(null), stage = useRef<HTMLDivElement>(null), bar = useRef<HTMLDivElement>(null), fill = useRef<HTMLElement>(null), clockEl = useRef<HTMLSpanElement>(null)
  const R = useRef({ v: { ...f.v } as V, m: {} as Record<string, unknown>, T: 0, passed: new Set<number>(), okFor: 0, drag: false, held: false, last: 0 }), clk = useRef<Clock>(null)
  const [ui, setUi] = useState({ started: false, playing: false, i: 0, cap: '', wait: false, end: false, load: false }), [wrong, setWrong] = useState<number[]>([]), [good, setGood] = useState(false), [rate, setRate] = useState(1), [mute, setMute] = useState(false), [cc, setCc] = useState(true), [, bump] = useState(0), uiR = useRef(ui)
  const put = useCallback((p: Partial<typeof ui>) => { const n = { ...uiR.current, ...p }; if ((Object.keys(n) as (keyof typeof n)[]).some(k => n[k] !== uiR.current[k])) { uiR.current = n; setUi(n) } }, [])
  const beatAt = useCallback((t: number) => { let i = 0; while (i < at.length - 1 && t >= at[i + 1]) i++; return i }, [at])
  const play = useCallback(() => { const c = clk.current!; if (uiR.current.wait) return; if (uiR.current.end) return; c.play(); put({ started: true, playing: true }) }, [put])
  const pause = useCallback(() => { clk.current!.pause(); put({ playing: false }) }, [put])
  const seek = useCallback((t: number) => {
    const r = R.current, i = beatAt(t); r.v = stateAt(f, i); r.okFor = 0; r.held = false
    for (const k of [...r.passed]) if (k >= i) r.passed.delete(k)
    clk.current!.seek(t); setWrong([]); setGood(false); put({ started: true, wait: false, end: false, i })
  }, [beatAt, f, put])
  /** 互动做完了：继续放 */
  const pass = useCallback((i: number, jump: boolean) => { const r = R.current; if (r.passed.has(i)) return; r.passed.add(i); r.okFor = 0; setGood(true); setTimeout(() => { setGood(false); setWrong([]); if (uiR.current.i !== i) return; if (uiR.current.wait || jump) { clk.current!.seek((at[i + 1] ?? end) + 0.01); put({ wait: false }); clk.current!.play(); put({ playing: true }) } }, 850) }, [at, end, put])

  useEffect(() => {
    const c = cv.current!, k = (clk.current = new Clock(`./audio/${f.id}.mp3`, end)), r = R.current; let raf = 0
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (now - (r.last || now)) / 1000); r.last = now; const d = Math.min(2, devicePixelRatio), w = Math.round(c.clientWidth * d), h = Math.round((c.clientWidth * d * 9) / 16)
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h }
      const u = uiR.current
      if (!u.started) { r.T += dt; drawPoster(c, f, f.poster.t + r.T, r.m, dt); return }
      k.tick(); let t = k.now; const i = u.wait ? u.i : beatAt(t), st = f.beats[u.i].stop
      if (k.playing && st && !r.passed.has(u.i) && t >= (at[u.i + 1] ?? end) - 0.06) { k.pause(); k.seek((at[u.i + 1] ?? end) - 0.05); t = k.now; put({ wait: true, playing: false }) } else if (i !== u.i) { put({ i }); if (!uiR.current.wait) setWrong([]) }
      const live = k.playing || uiR.current.wait; if (live) r.T += dt
      if (st && !r.passed.has(u.i) && live) { if (st.kind === 'play') { r.okFor = st.until(r.v) && !r.drag ? r.okFor + dt : 0; if (r.okFor > 0.8) pass(u.i, false) } else if (st.kind === 'tap') { if (st.until(r.v)) pass(u.i, true) } else if (st.kind === 'hold') { if (r.v[st.key]) r.held = true; else if (r.held && (!st.until || st.until(r.v))) pass(u.i, true) } }
      // 第一秒仍是封面，再切进正片
      if (t < at[0] - 0.02) drawPoster(c, f, f.poster.t + r.T, r.m, live ? dt : 0); else { if (r.m.cover !== 1) r.m = { cover: 1 }; render(c.getContext('2d')!, f, t, r.T, live ? dt : 0, r.v, r.m, w, h) }
      let cap = ''; for (const q of caps) if (t >= q.t) cap = q.s; put({ cap: t < at[0] ? '' : cap, load: k.loading, playing: k.playing })
      if (fill.current) fill.current.style.width = (t / end) * 100 + '%'; if (clockEl.current) clockEl.current.textContent = mm(t)
      if (t >= end - 0.03 && !uiR.current.end) { k.pause(); put({ end: true, playing: false }); progress.complete('video-' + f.id, M.nodes, 4, '看完“' + M.title + '”') }
    }
    raf = requestAnimationFrame(loop)
    const back = follow.get()
    if (back?.film === f.id) { const b = f.beats[back.beat]?.stop; follow.set(null); if (b?.kind === 'bench') { const ok = stepsReady(progress.stepsDone(b.lab), b.to), i = ok ? back.beat + 1 : back.beat; seek(at[i] ?? 0); if (ok) { k.play(); put({ playing: true }) } } }
    const key = (e: KeyboardEvent) => { const el = e.target as HTMLElement; if (/INPUT|TEXTAREA|SELECT/.test(el.tagName) || e.metaKey || e.ctrlKey) return; if (e.key === ' ' && el.tagName !== 'BUTTON' && el.tagName !== 'A') { e.preventDefault(); k.playing ? pause() : play() } if (e.key === 'ArrowLeft') seek(at[Math.max(0, uiR.current.i - 1)]); if (e.key === 'ArrowRight' && uiR.current.i < at.length - 1) seek(at[uiR.current.i + 1]) }
    addEventListener('keydown', key); const hide = () => document.hidden && k.playing && pause(); document.addEventListener('visibilitychange', hide)
    return () => { cancelAnimationFrame(raf); removeEventListener('keydown', key); document.removeEventListener('visibilitychange', hide); k.dispose() }
  }, [f, at, end, caps, M, beatAt, pass, pause, play, put, seek])

  const r = R.current, st = ui.started && !ui.end && !r.passed.has(ui.i) ? f.beats[ui.i].stop : undefined, idx = VIDEOS.indexOf(M), nx = VIDEOS[idx + 1]
  const scrub = (e: React.PointerEvent) => { const b = bar.current!.getBoundingClientRect(); seek(cl01((e.clientX - b.left) / b.width) * end) }
  return (
    <main className="video" style={{ ['--bg' as string]: f.bg }}>
      <div className="vstage" ref={stage}>
        <div className="vwrap"><div className="vscreen" onClick={e => { if (e.target instanceof HTMLButtonElement) return; if (ui.started && !ui.end) ui.playing ? pause() : play() }}>
          <canvas ref={cv} role="img" aria-label={M.title + '。' + M.line} />
          {!ui.started && <button className="cover" onClick={play}><span className="ttl"><b>{M.title}</b><span>{M.line}</span></span><span className="go"><Icon n="play" s={34} /></span><span className="sr">播放</span></button>}
          {ui.started && !ui.end && cc && ui.cap && <p className="cap">{ui.cap}</p>}
          {st?.kind === 'tap' && st.targets.map((q, k) => <button key={k} className="tap" aria-label={q.name} style={{ left: q.x / 12.8 + '%', top: q.y / 7.2 + '%', width: q.r / 6.4 + '%' }} onClick={() => { if (r.passed.has(ui.i)) return; if (!uiR.current.playing && !uiR.current.wait) play(); if (q.ok && !q.ok(r.v)) { setWrong([k]); return } setWrong([]); q.set?.(r.v); bump(n => n + 1) }} />)}
          {ui.end && <div className="vfin"><p>{shown(f.beats[f.beats.length - 1].say).split('。').slice(-2)[0]}。</p><div className="row"><a className="btn hot" href={'#' + M.next}>{M.nextName}</a>{nx && <a className="btn" href={'#video-' + nx.id}>下一部：{nx.title}</a>}<button className="btn" onClick={() => { seek(0); clk.current!.play(); put({ playing: true }) }}>再看一遍</button></div></div>}
        </div>
        </div>
        <div className="deck" aria-live="polite">
          {good ? <p className="yes"><Icon n="check" />对了</p>
            : st?.kind === 'choice' ? <div className="opts">{st.o.map((o, k) => <button key={k} disabled={wrong.includes(k)} onClick={() => { if (k === st.a) pass(ui.i, true); else setWrong([...wrong, k]) }}>{o}</button>)}{wrong.length > 0 && <p>{st.no ?? '再想想。'}</p>}</div>
            : st?.kind === 'play' ? <div className="vknob"><label><span>{st.ctl.label}</span><input type="range" min={st.ctl.min} max={st.ctl.max} step={st.ctl.step} defaultValue={r.v[st.ctl.key]} key={ui.i} onPointerDown={() => { r.drag = true }} onPointerUp={() => { r.drag = false }} onPointerCancel={() => { r.drag = false }} onChange={e => { r.v[st.ctl.key] = +e.target.value; bump(n => n + 1) }} /><b className="num">{st.ctl.show(r.v[st.ctl.key])}</b></label><p>{st.hint}</p><Skip f={() => { Object.assign(r.v, stateAt(f, ui.i + 1)); pass(ui.i, true) }} /></div>
            : st?.kind === 'tap' ? <div className="vknob"><p>{wrong.length ? st.no ?? '不是这个，再看看。' : st.hint}{st.need ? `（${r.v.h ?? 0}/${st.need}）` : ''}</p><Skip f={() => { Object.assign(r.v, stateAt(f, ui.i + 1)); bump(n => n + 1) }} /></div>
            : st?.kind === 'bench' ? <Go film={f.id} beat={ui.i} st={st} ready={ui.wait} pass={() => pass(ui.i, true)} />
            : st?.kind === 'hold' ? <div className="vknob"><button className="press" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); r.v[st.key] = 1 }} onPointerUp={() => { r.v[st.key] = 0 }} onPointerCancel={() => { r.v[st.key] = 0 }} onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); r.v[st.key] = 1 } }} onKeyUp={() => { r.v[st.key] = 0 }}>{st.label}</button><p>{st.hint}</p>{st.until && <Skip f={() => { Object.assign(r.v, stateAt(f, ui.i + 1)); pass(ui.i, true) }} />}</div>
            : <p className="idle">{ui.load ? '声音正在加载，马上就好。' : ui.started ? '看到圆点的地方，片子会停下来等你动手。' : '有声音，也有字幕。中间会停下来，请你动手。'}</p>}
        </div>
        <div className="ctrl">
          <button className="ib" aria-label={ui.playing ? '暂停' : '播放'} disabled={ui.wait || ui.end} onClick={() => (ui.playing ? pause() : play())}><Icon n={ui.playing ? 'pause' : 'play'} /></button>
          <span className="num"><span ref={clockEl}>0:00</span> / {mm(end)}</span>
          <div className="line" ref={bar} role="slider" tabIndex={0} aria-label="进度" aria-valuemin={1} aria-valuemax={at.length} aria-valuenow={ui.i + 1} aria-valuetext={`第 ${ui.i + 1} 段，共 ${at.length} 段`} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); scrub(e) }} onPointerMove={e => e.buttons && scrub(e)}>
            <i ref={fill as never} />{f.beats.map((b, k) => (b.stop ? <u key={k} className={r.passed.has(k) ? 'ok' : ''} style={{ left: ((at[k + 1] ?? end) / end) * 100 + '%' }} /> : null))}
          </div>
          <button className="ib" onClick={() => { const n = { 1: 1.25, 1.25: 1.5, 1.5: 0.75, 0.75: 1 }[rate] ?? 1; setRate(n); clk.current!.setRate(n) }} aria-label="播放速度"><span className="num">{rate}×</span></button>
          <button className="ib" aria-pressed={cc} onClick={() => setCc(!cc)}>字幕</button>
          <button className="ib" aria-label={mute ? '打开声音' : '静音'} onClick={() => { setMute(!mute); tone.muted = !mute; clk.current!.setMuted(!mute) }}><Icon n={mute ? 'mute' : 'sound'} /></button>
          {document.fullscreenEnabled && <button className="ib" onClick={() => { document.fullscreenElement ? document.exitFullscreen() : stage.current!.requestFullscreen().catch(() => {}) }}>全屏</button>}
        </div>
      </div>
      <section className="about"><h1>{M.title}</h1><p>{M.line}</p>{f.chapters && <ol className="chap">{f.chapters.map((c, k) => <li key={k}><button aria-current={ui.started && ui.i >= c.i && ui.i < (f.chapters![k + 1]?.i ?? 1e9) ? 'step' : undefined} onClick={() => { seek(at[c.i]); clk.current!.play(); put({ playing: true }); stage.current!.scrollIntoView({ block: 'nearest' }) }}><span className="num">{mm(at[c.i])}</span>{c.name}</button></li>)}</ol>}<p className="rel">相关的课：{M.nodes.map(n => <a key={n} href={'#node-' + n}>{NODE.get(n)!.name}</a>)}</p></section>
    </main>
  )
}
/** 该去工作台了：记下位置再走，回来接着看 */
function Go({ film, beat, st, ready, pass }: { film: string; beat: number; st: Extract<Stop, { kind: 'bench' }>; ready: boolean; pass: () => void }) {
  const done = stepsReady(progress.stepsDone(st.lab), st.to)
  return <div className="vknob go2"><a className="press" href={'#lab-' + st.lab} onClick={() => follow.set({ film, beat, lab: st.lab, to: st.to, name: st.name })}>{done ? '再去看看工作台' : '去工作台'}</a><p>{done ? '这一步你已经做好了。' : `${st.name}。做完回来，片子会从这里接着放。`}</p>{done ? <button className="press ok" disabled={!ready} onClick={pass}>接着看</button> : <button className="skip" onClick={pass}>先不做，接着看</button>}</div>
}
const cl01 = (v: number) => Math.max(0, Math.min(1, v))
const Skip = ({ f }: { f: () => void }) => <button className="skip" onClick={f}>跳过</button>
