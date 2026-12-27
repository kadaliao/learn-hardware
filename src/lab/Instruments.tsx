import type { Frame } from '../engine/sim'
import { useEffect, useRef, useState } from 'react'
import { ROUTER } from '../engine/net'
import { CodeEditor } from './CodePane'
import { useTick } from './partViews'
import { lab, termPos, useLab, type MeterMode } from './store'

/* ————— 串口监视器 ————— */
export function SerialPane() {
  const L = useLab()
  const ref = useRef<HTMLPreElement>(null), ver = useRef(-1), stick = useRef(true)
  const [txt, setTxt] = useState('')
  useTick(() => {
    const s = L.running ? L.sim : null, el = ref.current
    if (!el || !s || s.serialVer === ver.current) return
    ver.current = s.serialVer
    el.textContent = s.serialOut.replace(/\r/g, '')
    if (stick.current) el.scrollTop = el.scrollHeight
  }, [L.running])
  useEffect(() => { if (!L.running) ver.current = -1 }, [L.running])
  const s = L.sim
  return (
    <div className="serial">
      <pre ref={ref} tabIndex={0} aria-label="串口输出" onScroll={e => { const t = e.currentTarget; stick.current = t.scrollHeight - t.scrollTop - t.clientHeight < 24 }}>{L.running ? '' : '通电后，板子用 Serial.print 说的话会出现在这里。'}</pre>
      <form onSubmit={e => { e.preventDefault(); if (!txt) return; L.sim?.serialSend(txt + '\n'); setTxt('') }}>
        <input id="serial-in" value={txt} onChange={e => setTxt(e.target.value)} placeholder="给板子发一句话" disabled={!L.running} aria-label="发送到串口" /><button disabled={!L.running}>发送</button>
        <label>波特率<select id="serial-baud" value={s?.monitorBaud ?? 0} disabled={!s} onChange={e => { if (s) { s.monitorBaud = Number(e.target.value); s.alerts.delete('baud'); L.emit() } }}><option value={0}>自动</option>{[9600, 57600, 115200].map(b => <option key={b} value={b}>{b}</option>)}</select></label>
      </form>
    </div>
  )
}

/* ————— 变量 ————— */
export function WatchPane() {
  const L = useLab(), w = L.sim?.watch() ?? []
  if (!L.running) return <p className="empty">通电后，这里会实时显示全局变量的值。</p>
  if (!w.length) return <p className="empty">这段代码没有全局变量。把变量写在 setup() 外面，就能在这里看到它。</p>
  return <dl className="watch">{w.map(v => <div key={v.name}><dt>{v.name}</dt><dd>{v.value}</dd></div>)}</dl>
}

/* ————— 示波器 ————— */
export function ScopePane() {
  const L = useLab(), cv = useRef<HTMLCanvasElement>(null), info = useRef<HTMLDivElement>(null)
  useTick(() => {
    const c = cv.current
    if (!c) return
    const W = c.clientWidth, H = c.clientHeight, r = devicePixelRatio
    if (c.width !== W * r || c.height !== H * r) { c.width = W * r; c.height = H * r }
    const x = c.getContext('2d')!
    x.setTransform(r, 0, 0, r, 0, 0); x.fillStyle = '#101325'; x.fillRect(0, 0, W, H)
    x.strokeStyle = '#2b3056'; x.lineWidth = 1; x.beginPath()
    for (let i = 0; i <= 10; i++) { x.moveTo((i * W) / 10, 0); x.lineTo((i * W) / 10, H) }
    const y = (v: number) => H - 14 - (v / 5.5) * (H - 24)
    for (let v = 0; v <= 5; v++) { x.moveTo(0, y(v)); x.lineTo(W, y(v)) }
    x.stroke(); x.fillStyle = '#8c92c4'; x.font = '11px system-ui'; for (let v = 0; v <= 5; v++) x.fillText(v + 'V', 4, y(v) - 3)
    const s = L.running ? L.sim : null
    if (!s) return
    const n = Math.round((L.scope.msPerDiv * 10) / 0.1)
    // 触发：找最近一次上升沿，让波形站稳
    let start = Math.max(0, s.head - n)
    const p0 = s.probes[0]
    if (p0 && s.head > n * 1.3 && L.scope.msPerDiv <= 100) { let lo = 9, hi = -9; for (let k = 0; k < n; k++) { const v = p0.buf[(s.head - 1 - k) & 16383]; if (v < lo) lo = v; if (v > hi) hi = v } const mid = (lo + hi) / 2; if (hi - lo > 0.25) for (let k = s.head - n; k > Math.max(1, s.head - n * 2, s.head - 16000); k--) if (p0.buf[(k - 1) & 16383] < mid && p0.buf[k & 16383] >= mid) { start = k; break } }
    const used = L.scope.ch.filter(Boolean)
    let msg = ''
    used.forEach((_, i) => {
      const p = s.probes[i]
      if (!p) return
      const ch = L.scope.ch.indexOf(used[i])
      x.strokeStyle = ch ? '#7fd4ff' : '#ffd02e'; x.lineWidth = 2; x.lineJoin = 'round'; x.beginPath()
      const step = Math.max(1, Math.floor(n / W / 2)); let lo = 99, hi = -99, sum = 0, m = 0, cross = 0, first = -1, last = -1, pv = NaN
      for (let k = 0; k < n && start + k < s.head; k += step) { const v = p.buf[(start + k) & 16383]; if (Number.isNaN(v)) continue; const X = (k / n) * W; if (m === 0) x.moveTo(X, y(v)); else x.lineTo(X, y(v)); lo = Math.min(lo, v); hi = Math.max(hi, v); sum += v; m++ }
      x.stroke()
      const mid = (lo + hi) / 2
      if (hi - lo > 0.3) for (let k = 0; k < n && start + k < s.head; k++) { const v = p.buf[(start + k) & 16383]; if (pv < mid && v >= mid) { if (first < 0) first = k; else cross++; last = k } pv = v }
      const hz = cross > 0 ? cross / ((last - first) * 1e-4) : 0
      if (m) msg += `<span class="c${ch}">CH${ch + 1}　平均 ${(sum / m).toFixed(2)}V　${lo.toFixed(1)}–${hi.toFixed(1)}V${hz ? `　${hz < 10 ? hz.toFixed(1) : Math.round(hz)}Hz` : ''}</span>`
    })
    if (info.current && info.current.innerHTML !== msg) info.current.innerHTML = msg
  }, [L.running, L.scope])
  return (
    <div className="scope">
      <canvas ref={cv} aria-label="示波器波形" /><div className="readout" ref={info} />
      <div className="row">
        {[0, 1].map(i => <button key={i} className={'chip c' + i + (L.scope.picking === i ? ' on' : '')} onClick={() => { if (L.scope.ch[i]) { L.scope = { ...L.scope, ch: L.scope.ch.map((x, k) => (k === i ? null : x)) }; L.bindProbes() } else L.scope = { ...L.scope, picking: i }; L.emit() }}>{L.scope.picking === i ? '去台面上点一个孔' : L.scope.ch[i] ? `取下探头 ${i + 1}` : `夹上探头 ${i + 1}`}</button>)}
        <label>每格<select id="scope-div" value={L.scope.msPerDiv} onChange={e => { L.scope = { ...L.scope, msPerDiv: Number(e.target.value) }; L.emit() }}>{[0.5, 1, 2, 5, 20, 50, 100].map(v => <option key={v} value={v}>{v} ms</option>)}</select></label>
      </div>
    </div>
  )
}

/* ————— 万用表 ————— */
const SEG = ['1111110', '0110000', '1101101', '1111001', '0110011', '1011011', '1011111', '1110000', '1111111', '1111011']
const Digit = ({ ch }: { ch: string }) => {
  const on = ch === '-' ? '0000001' : ch === 'L' ? '0001110' : ch === 'O' ? SEG[0] : /\d/.test(ch) ? SEG[+ch] : '0000000'
  const P = ['M4 2h10', 'M15 3v10', 'M15 15v10', 'M4 26h10', 'M3 15v10', 'M3 3v10', 'M4 14h10']
  return <svg viewBox="0 0 18 28" className="seg">{P.map((d, i) => <path key={i} d={d} stroke="#1e2a1f" opacity={on[i] === '1' ? 1 : 0.06} strokeWidth={2.6} strokeLinecap="round" />)}</svg>
}
export function Meter() {
  const L = useLab(), m = L.meter
  if (!m.on) return null
  const v = m.value
  let t = '----', unit = { V: 'V', A: 'mA', ohm: 'Ω', beep: 'Ω' }[m.mode]
  if (m.red && m.black && !Number.isNaN(v)) {
    if (m.mode === 'V') t = v.toFixed(Math.abs(v) >= 10 ? 1 : 2)
    else if (m.mode === 'A') t = (v * 1000).toFixed(Math.abs(v) < 0.1 ? 1 : 0)
    else if (v === Infinity) t = 'OL'
    else if (v >= 1e6) { t = (v / 1e6).toFixed(2); unit = 'MΩ' } else if (v >= 1000) { t = (v / 1000).toFixed(2); unit = 'kΩ' } else t = v.toFixed(v < 10 ? 1 : 0)
  }
  const beep = m.mode === 'beep' && v < 30
  const hint = !m.red || !m.black ? '拖动红、黑表笔，把尖端放到要测的两个点' : m.mode === 'V' ? '电压：表笔并在元件两端，通电测量' : m.mode === 'A' ? '电流：断开一处，把表串进回路' : L.running ? '测电阻和通断要先断电' : v === Infinity ? 'OL 表示不通' : beep ? '嘀——两点是连通的' : ''
  return (
    <div className="meter" role="group" aria-label="万用表">
      <div className="lcd"><div>{[...t].map((ch, i) => (ch === '.' ? <i key={i} /> : <Digit key={i} ch={ch} />))}</div><span>{unit}{beep && ' 🔊'}</span></div>
      <div className="dial">{([['V', '电压'], ['A', '电流'], ['ohm', '电阻'], ['beep', '通断']] as [MeterMode, string][]).map(([k, l]) => <button key={k} aria-pressed={m.mode === k} onClick={() => { L.meter = { ...m, mode: k }; L.measure(); L.emit() }}>{l}</button>)}</div>
      <p>{hint}</p>
    </div>
  )
}

/* ————— 手机：网页、MQTT、天气 ————— */
function sanitize(html: string): string {
  const d = new DOMParser().parseFromString(html, 'text/html')
  d.querySelectorAll('script,iframe,object,embed,link,meta,base').forEach(n => n.remove())
  const css = [...d.querySelectorAll('style')].map(s => s.textContent).join('\n').replace(/\bbody\b|\bhtml\b/g, '.pg')
  d.querySelectorAll('style').forEach(n => n.remove())
  d.querySelectorAll('img').forEach(n => { n.setAttribute('data-src', n.getAttribute('src') ?? ''); n.removeAttribute('src'); n.removeAttribute('srcset') })
  d.querySelectorAll('*').forEach(n => { for (const a of [...n.attributes]) if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) n.removeAttribute(a.name) })
  return `<style>.pg{font:15px system-ui;padding:14px;color:#23244a;min-height:100%;box-sizing:border-box}${css}</style><div class="pg" style="${(d.body.getAttribute('style') ?? '').replace(/"/g, '')}">${d.body.innerHTML}</div>`
}
/** 板子送来的照片，变成手机能显示的图。点一下放大，再点一下还原 */
function show(img: HTMLImageElement, f: Frame | undefined) {
  if (!f || f.fmt !== 4 || f.torn) { img.alt = f?.torn ? '照片花了：检查引脚表' : '这不是一张能显示的照片'; img.classList.add('bad'); return }
  const c = document.createElement('canvas'); c.width = f.w; c.height = f.h
  c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(f.rgba()), f.w, f.h), 0, 0)
  img.src = c.toDataURL('image/jpeg', 0.9); img.alt = `板子拍的照片，${f.w}×${f.h}`; img.title = '点一下放大'
  img.addEventListener('click', () => img.classList.toggle('big'))
}
const PHOTO = '<style>img{max-width:100%;cursor:zoom-in}img.big{width:330%!important;max-width:none;cursor:zoom-out}img.bad{display:block;padding:26px 14px;background:#e6e7ef}</style>'
export function PhonePane() {
  const L = useLab()
  const [app, setApp] = useState<'web' | 'mqtt' | 'cloud'>('web')
  const [url, setUrl] = useState('192.168.4.23/')
  const [st, setSt] = useState<'idle' | 'wait' | 'slow' | 'ok' | 'err'>('idle')
  const [msg, setMsg] = useState('')
  const host = useRef<HTMLDivElement>(null)
  const [topic, setTopic] = useState('home/lamp'), [payload, setPayload] = useState('ON')
  const net = L.sim?.net
  const go = async (path: string, method = 'GET', body = '') => {
    const s = lab.sim
    if (!s) { setSt('err'); setMsg('板子还没通电'); return }
    const full = path.startsWith('http') ? path : 'http://192.168.4.23' + (path.startsWith('/') ? path : '/' + path)
    setUrl(full.replace('http://', ''))
    setSt('wait')
    const slow = setTimeout(() => setSt(x => (x === 'wait' ? 'slow' : x)), 2600)
    const r = await s.net.request(method, full, s.time * 1e6, body)
    clearTimeout(slow)
    if (r.type === 'error') { setSt('err'); setMsg(r.body); return }
    setSt('ok')
    const root = host.current!.shadowRoot ?? host.current!.attachShadow({ mode: 'open' })
    if (r.type.includes('html')) root.innerHTML = PHOTO + sanitize(r.body)
    else if (r.type.startsWith('image/')) { root.innerHTML = PHOTO + '<img width="100%">'; show(root.querySelector('img')!, r.img) }
    else { root.innerHTML = '<pre style="font:14px ui-monospace,monospace;padding:14px;white-space:pre-wrap;margin:0"></pre>'; root.querySelector('pre')!.textContent = r.body }
    for (const i of root.querySelectorAll<HTMLImageElement>('img[data-src]')) void s.net.request('GET', new URL(i.dataset.src!, full).href, s.time * 1e6).then(q => show(i, q.img))
    root.querySelectorAll('a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); go(a.getAttribute('href') ?? '/') }))
    root.querySelectorAll('form').forEach(f => f.addEventListener('submit', e => { e.preventDefault(); const q = new URLSearchParams(new FormData(f) as any).toString(), act = f.getAttribute('action') || '/'; if ((f.getAttribute('method') ?? 'get').toLowerCase() === 'post') go(act, 'POST', q); else go(act + (q ? '?' + q : '')) }))
    root.querySelectorAll('input[type=range]').forEach(i => i.addEventListener('change', () => (i as HTMLInputElement).form?.requestSubmit()))
  }
  useEffect(() => { if (!L.running) { setSt('idle'); host.current?.shadowRoot && (host.current.shadowRoot.innerHTML = '') } }, [L.running])
  return (
    <div className="phone">
      <div className="case">
        <div className="tabs">{([['web', '浏览器'], ['mqtt', 'MQTT'], ['cloud', '云接口']] as const).map(([k, l]) => <button key={k} aria-pressed={app === k} onClick={() => setApp(k)}>{l}</button>)}</div>
        <div className="screen">
          <div hidden={app !== 'web'} className="web">
            <form onSubmit={e => { e.preventDefault(); go('http://' + url.replace(/^https?:\/\//, '')) }}><input id="phone-url" value={url} onChange={e => setUrl(e.target.value)} aria-label="网址" /><button>打开</button></form>
            {st === 'idle' && <p className="empty">手机和板子连着同一个 WiFi。板子启动网页服务后，点“打开”。</p>}
            {(st === 'wait' || st === 'slow') && <p className="empty">{st === 'wait' ? '正在连接…' : '一直没有回应。loop() 里有没有调用 server.handleClient()？是不是被长 delay 卡住了？'}</p>}
            {st === 'err' && <p className="empty">打不开：{msg}</p>}
            <div ref={host} className="page" hidden={st !== 'ok'} />
          </div>
          {app === 'mqtt' && <div className="mq">
            <form onSubmit={e => { e.preventDefault(); if (net) net.mqttPub(topic, payload, 'phone'); L.emit() }}>
              <label>主题<input id="mq-topic" value={topic} onChange={e => setTopic(e.target.value)} /></label><label>内容<input id="mq-msg" value={payload} onChange={e => setPayload(e.target.value)} /></label><button disabled={!net}>发布</button>
            </form>
            <p className="note">服务器 broker.synapse.lab，端口 1883</p>
            <ul>{(net?.mqtt.log ?? []).slice(-14).reverse().map((m, i) => <li key={m.t + '' + i} className={m.from}><b>{m.topic}</b><span>{m.payload}</span></li>)}</ul>
          </div>}
          {app === 'cloud' && <div className="mq">
            <p className="note">练习接口：api.synapse.lab 的 /weather、/time、/chat</p>
            {net && <div className="wx"><label>天气<select id="wx-w" value={net.weather.weather} onChange={e => { net.weather = { ...net.weather, weather: e.target.value, rain: e.target.value === 'rain' }; L.emit() }}><option value="sunny">晴</option><option value="cloudy">多云</option><option value="rain">下雨</option></select></label><label>气温 {net.weather.temp}°C<input id="wx-t" type="range" min={-10} max={40} value={net.weather.temp} onChange={e => { net.weather = { ...net.weather, temp: +e.target.value }; L.emit() }} /></label></div>}
            <ul>{(net?.apiLog ?? []).map((m, i) => <li key={i}><b>{m.method} {m.url.replace('http://', '')}　{m.code}</b><span>{m.reply.slice(0, 140)}</span></li>)}</ul>
          </div>}
        </div>
      </div>
      <p className="note">路由器：{ROUTER.ssid}　密码：{ROUTER.pass}</p>
    </div>
  )
}

/* ————— 蜂鸣器发声 ————— */
let ac: AudioContext | null = null, osc: OscillatorNode | null = null, gain: GainNode | null = null
export const sound = { on: true }
export function SoundOut() {
  useTick(() => {
    const s = lab.running && !lab.paused ? lab.sim : null
    let hz = 0
    if (s && sound.on) for (const b of s.partsOf('buzzer')) hz = Math.max(hz, s.buzzHz(b.inst.id))
    if (!hz) { if (gain && ac) gain.gain.setTargetAtTime(0, ac.currentTime, 0.008); return }
    if (!ac) { try { ac = new AudioContext(); osc = ac.createOscillator(); osc.type = 'square'; gain = ac.createGain(); gain.gain.value = 0; osc.connect(gain).connect(ac.destination); osc.start() } catch { return } }
    osc!.frequency.setTargetAtTime(Math.min(hz, 8000), ac.currentTime, 0.002); gain!.gain.setTargetAtTime(0.035, ac.currentTime, 0.004)
  })
  useEffect(() => () => { if (gain && ac) gain.gain.setTargetAtTime(0, ac.currentTime, 0.01) }, [])
  return null
}
export { CodeEditor, termPos }
