import { useRef, useState } from 'react'
import { beep, C, dot, glow, ln, Mat, Pick, Plot, rr, Slide, txt } from './kit'

export function Board() {
  const [back, setBack] = useState(false), [h, setH] = useState<[number, number] | null>([6, 2])
  const N = 16, X = (c: number) => 40 + c * 37, rows = [22, 44, 82, 104, 126, 148, 170, 208, 230, 252, 274, 296]
  const same = (c: number, r: number) => !!h && (h[1] < 2 ? r === h[1] : r >= 2 && c === h[0] && (r < 7) === (h[1] < 7))
  return (
    <Mat controls={<button className="wbtn" onClick={() => setBack(!back)}>{back ? '翻回正面' : '翻到背面看看'}</button>} say={!h ? '点一个孔。' : h[1] < 2 ? '电源轨：整条横向相通。' : `第 ${h[0] + 1} 列${h[1] < 7 ? '上' : '下'}半边的 5 个孔相通，和旁边的列不通，也过不了中间的沟。`}>
      <svg viewBox="0 0 640 318" role="img" aria-label="面包板内部连接"><rect x="14" y="4" width="612" height="310" rx="8" fill={back ? '#d9c9a8' : '#fbf8f3'} />{!back && <rect x="14" y="183" width="612" height="12" fill="#e4ddd2" />}
        {back && <>{[0, 1].map(r => <rect key={r} x="26" y={rows[r] - 8} width="588" height="16" rx="4" fill="#c98a3a" />)}{Array.from({ length: N }, (_, c) => [2, 7].map(r => <rect key={c + '-' + r} x={X(c) - 9} y={rows[r] - 9} width="18" height="106" rx="4" fill="#c98a3a" />))}</>}
        {!back && <><path d="M26 10H614" stroke="#e23d36" strokeWidth="3" /><path d="M26 57H614" stroke="#2f6fe0" strokeWidth="3" /></>}
        {rows.flatMap((y, r) => Array.from({ length: N }, (_, c) => <g key={r + '-' + c} onPointerEnter={() => setH([c, r])} onClick={() => setH([c, r])} style={{ cursor: 'pointer' }}><rect x={X(c) - 15} y={y - 11} width="30" height="22" fill="transparent" />{same(c, r) && <circle cx={X(c)} cy={y} r="10" fill="#ffd02e" />}<rect x={X(c) - 4.5} y={y - 4.5} width="9" height="9" fill="#34333f" /></g>))}
      </svg>
    </Mat>
  )
}
export function Bounce() {
  const [ms, setMs] = useState(0), ev = useRef<{ t: number; e: number[] }[]>([]), down = useRef(false), raw = useRef<{ t: number; v: number }[]>([{ t: -99, v: 1 }]), [n, setN] = useState({ raw: 0, ok: 0, press: 0 }), clock = useRef(0), z = 40
  const press = (d: boolean) => {
    if (down.current === d) return
    down.current = d; let t = clock.current, v = d ? 0 : 1; const k = d ? 2 + Math.floor(Math.random() * 3) : Math.floor(Math.random() * 2), add: { t: number; v: number }[] = [{ t, v }]
    for (let i = 0; i < k; i++) { t += (0.6 + Math.random() * 2.2) / 1000 * z; add.push({ t, v: 1 - v }); t += (0.6 + Math.random() * 1.6) / 1000 * z; add.push({ t, v }) }
    raw.current.push(...add); raw.current = raw.current.slice(-80)
    if (d) setN(q => ({ press: q.press + 1, raw: q.raw + 1 + k, ok: q.ok + (ms >= 10 ? 1 : 1 + Math.max(0, k - Math.floor(ms / 3))) }))
    void ev
  }
  return (
    <Mat controls={<><button className="wkey" onPointerDown={() => press(true)} onPointerUp={() => press(false)} onPointerLeave={() => press(false)} onKeyDown={e => e.key === ' ' && press(true)} onKeyUp={e => e.key === ' ' && press(false)}>按我</button><Slide label="等它站稳" v={ms} set={setMs} min={0} max={20} show={ms + ' ms'} /><button className="wbtn" onClick={() => setN({ raw: 0, ok: 0, press: 0 })}>清零</button></>}
      say={<>你按了 <b>{n.press}</b> 次，程序数成 <b>{n.ok}</b> 次。{n.press ? (n.ok > n.press ? '把等待时间调到 10 毫秒以上再试。' : '现在数对了。') : '多按几下。'}</>}>
      <Plot h={150} label="触点抖动波形，放慢 40 倍" draw={(x, _t, dt) => {
        clock.current += dt; const now = clock.current, X = (t: number) => 620 - (now - t) * 150
        ln(x, [20, 38, 620, 38], C.line, 1); ln(x, [20, 112, 620, 112], C.line, 1); txt(x, 'HIGH', 20, 30, C.text, 13); txt(x, 'LOW', 20, 132, C.text, 13)
        x.beginPath(); let v = 1, first = true; for (const e of raw.current) { if (e.t > now) break; const q = Math.max(20, X(e.t)); if (first) { x.moveTo(20, e.v ? 38 : 112); first = false } else { x.lineTo(q, v ? 38 : 112); x.lineTo(q, e.v ? 38 : 112) } v = e.v } x.lineTo(620, v ? 38 : 112); x.strokeStyle = C.volt; x.lineWidth = 3; x.stroke(); txt(x, '抖动处放慢 40 倍', 620, 142, C.text, 13, 'right')
      }} />
    </Mat>
  )
}
function uart(s: string, tx: number, rx: number) {
  const bits: number[] = []; for (const ch of s) { const b = ch.charCodeAt(0); bits.push(1, 1, 0); for (let i = 0; i < 8; i++) bits.push((b >> i) & 1); bits.push(1) } bits.push(1, 1, 1, 1)
  const at = (t: number) => bits[Math.floor(t * tx)] ?? 1, end = bits.length / tx; let t = 0, out = ''
  while (t < end && out.length < 60) { while (t < end && at(t)) t += 0.05 / Math.max(tx, rx); if (t >= end) break; let b = 0; for (let i = 0; i < 8; i++) b |= at(t + (1.5 + i) / rx) << i; t += 9.5 / rx; out += b >= 32 && b < 127 ? String.fromCharCode(b) : '⍰' }
  return out
}
export function Baud() {
  const [a, setA] = useState(115200), [b, setB] = useState(9600), s = 'Hello! temp=26', R: [number, string][] = [[9600, '9600'], [57600, '57600'], [115200, '115200']]
  return <Mat controls={<><Pick label="板子说话的速度" v={a} set={setA} opts={R} /><Pick label="电脑听的速度" v={b} set={setB} opts={R} /></>} say={a === b ? '语速一致，一字不差。' : '每个字都收到了，但拆错了位置。这就是乱码的来历。'}><div className="term" aria-live="polite"><p><span>板子发出</span>{s}</p><p><span>电脑看到</span><b style={{ color: a === b ? C.green : C.red }}>{uart(s, a, b)}</b></p></div></Mat>
}
export function Timeline() {
  const [m, setM] = useState<'delay' | 'millis'>('delay'), t0 = useRef(0)
  return (
    <Mat controls={<Pick v={m} set={k => { setM(k); t0.current = 0 }} opts={[['delay', '用 delay 写'], ['millis', '用 millis 写']]} />} say={m === 'delay' ? '红灯想每 0.5 秒翻转，蓝灯想每 0.2 秒翻转。可是一盏灯在等的时候，另一盏也被迫一起等。' : '各记各的账，谁到点谁翻转。两盏灯都踩在自己的节奏上。'}>
      <Plot h={180} label="两盏灯的时间线" draw={(x, _t, dt) => {
        t0.current += dt; const now = t0.current, st = (t: number, w: 0 | 1) => { if (t < 0) return 0; if (m === 'millis') return Math.floor(t / (w ? 0.2 : 0.5)) % 2; const p = t % 1.4; return w ? +(p >= 1 && p < 1.2) : +(p < 0.5) }
        ;(['#ff5a45', '#5b93ff'] as const).forEach((c, i) => { const y = 34 + i * 76; for (let k = 0; k < 470; k += 2) { const t = now - (470 - k) / 110; if (t > 0 && st(t, i as 0 | 1)) { x.fillStyle = c; x.fillRect(20 + k, y, 2.4, 36) } } ln(x, [20, y + 38, 490, y + 38], C.line, 2); const on = st(now, i as 0 | 1); glow(x, 560, y + 18, 56, c, on); x.globalAlpha = on ? 1 : 0.25; dot(x, 560, y + 18, 20, c); x.globalAlpha = 1 })
      }} />
    </Mat>
  )
}
export function Fsm() {
  const [s, setS] = useState(0), S = [['关着门', 120, 110], ['正在开', 300, 48], ['开着', 520, 110], ['正在关', 300, 172]] as const
  const go: Record<number, [string, number][]> = { 0: [['有人走近', 1]], 1: [['开到底了', 2]], 2: [['5 秒没人', 3]], 3: [['关严了', 0], ['夹到东西', 1]] }
  const E = [[0, 1], [1, 2], [2, 3], [3, 0], [3, 1]]
  return (
    <Mat controls={<div className="pick"><span>发生了什么</span>{['有人走近', '开到底了', '5 秒没人', '关严了', '夹到东西'].map(n => { const g = go[s].find(q => q[0] === n); return <button key={n} disabled={!g} onClick={() => g && setS(g[1])}>{n}</button> })}</div>} say={<>自动门现在的状态是 <b>{S[s][0]}</b>。灰掉的事件，在这个状态下不用理会，代码因此简单了。</>}>
      <svg viewBox="0 0 640 224" role="img" aria-label="自动门状态图"><defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill={C.text} /></marker></defs>
        {E.map(([a, b]) => { const [, x0, y0] = S[a], [, x1, y1] = S[b], d = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / d, uy = (y1 - y0) / d, on = s === a, r = a === 3 && b === 1 ? 34 : 56; return <path key={a + '' + b} d={`M${x0 + ux * r} ${y0 + uy * r}L${x1 - ux * (r + 4)} ${y1 - uy * (r + 4)}`} stroke={on ? C.volt : C.line} strokeWidth={on ? 4 : 2.5} markerEnd="url(#ar)" /> })}
        {S.map(([n, X, Y], i) => <g key={n}><rect x={X - 52} y={Y - 27} width="104" height="54" rx="27" fill={s === i ? C.volt : C.deep} stroke={s === i ? C.volt : C.text} strokeWidth="2.5" /><text x={X} y={Y + 6} textAnchor="middle" fontSize="18" fontWeight="600" fill={s === i ? '#23244a' : C.text}>{n}</text></g>)}
      </svg>
    </Mat>
  )
}
export function Echo() {
  const [d, setD] = useState(60), us = (d * 2) / 0.0343, p = useRef(0)
  return (
    <Mat controls={<Slide label="障碍物距离" v={d} set={setD} min={5} max={200} show={d + ' cm'} />} say={<>回声用了 <b>{Math.round(us)} 微秒</b>。{Math.round(us)} × 0.0343 ÷ 2 = {d} 厘米。</>}>
      <Plot h={170} label="超声波往返" draw={(x, _t, dt) => {
        p.current += dt * 200; const X1 = 110 + (d / 200) * 480, L = X1 - 100, cyc = L * 2 + 90; const q = p.current % cyc
        rr(x, 20, 40, 66, 90, 6, '#2f6fe0'); dot(x, 86, 62, 17, '#c8ccd8'); dot(x, 86, 108, 17, '#c8ccd8'); rr(x, X1, 24, 16, 122, 3, C.pink)
        const w = q < L ? 100 + q : X1 - (q - L), back = q >= L; if (q < L * 2) for (let k = 0; k < 4; k++) { const X = w - (back ? -1 : 1) * k * 11; if (X < 96 || X > X1) continue; x.beginPath(); x.arc(back ? X + 24 : X - 24, back ? 108 : 62, 26, back ? Math.PI - 0.6 : -0.6, back ? Math.PI + 0.6 : 0.6); x.strokeStyle = back ? C.teal : C.volt; x.globalAlpha = 1 - k * 0.22; x.lineWidth = 3.5; x.stroke(); x.globalAlpha = 1 }
        txt(x, '喊', 22, 30, C.volt, 15); txt(x, '听', 22, 152, C.teal, 15)
      }} />
    </Mat>
  )
}
export function Piano() {
  const K: [string, number, boolean][] = [['C', 262, false], ['', 277, true], ['D', 294, false], ['', 311, true], ['E', 330, false], ['F', 349, false], ['', 370, true], ['G', 392, false], ['', 415, true], ['A', 440, false], ['', 466, true], ['B', 494, false], ['C', 523, false]]
  const [hz, setHz] = useState(0), play = (h: number) => { setHz(h); beep(h) }
  let w = -1
  return (
    <Mat controls={<><button className="wbtn" onClick={() => [523, 784].forEach((h, i) => setTimeout(() => play(h), i * 120))}>成功提示音</button><button className="wbtn" onClick={() => { setHz(196); beep(196, 420) }}>失败提示音</button><button className="wbtn" onClick={() => [330, 330, 349, 392, 392, 349, 330, 294].forEach((h, i) => setTimeout(() => play(h), i * 230))}>来一段</button></>} say={hz ? <>这个音写成 <code>tone(5, {hz})</code></> : '点琴键，听听不同的频率。'}>
      <svg viewBox="0 0 640 170" role="group" aria-label="钢琴键">{K.filter(k => !k[2]).map(([n, h]) => { w++; const x = 20 + w * 75; return <g key={h} role="button" tabIndex={0} aria-label={n + ' ' + h + 'Hz'} onPointerDown={() => play(h)} onKeyDown={e => e.key === 'Enter' && play(h)} style={{ cursor: 'pointer' }}><rect x={x} y="8" width="71" height="152" rx="5" fill={hz === h ? C.volt : C.white} /><text x={x + 35} y="146" textAnchor="middle" fontSize="17" fill="#23244a">{n}</text></g> })}
        {[[1, 277], [2, 311], [4, 370], [5, 415], [6, 466]].map(([p, h]) => <rect key={h} x={20 + p * 75 - 24} y="8" width="44" height="92" rx="4" fill={hz === h ? C.volt : '#17182b'} onPointerDown={() => play(h)} style={{ cursor: 'pointer' }} />)}</svg>
    </Mat>
  )
}
export function ServoW() {
  const [a, setA] = useState(90), cur = useRef(90), us = Math.round(500 + (a / 180) * 2000)
  return (
    <Mat controls={<Slide label="目标角度" v={a} set={setA} min={0} max={180} show={a + '°'} />} say={<>脉冲宽度 <b>{us} 微秒</b>。注意舵机是转过去的，不是瞬间跳过去，代码要给它留时间。</>}>
      <Plot h={190} label="舵机与脉冲" draw={(x, t, dt) => {
        cur.current += Math.sign(a - cur.current) * Math.min(Math.abs(a - cur.current), dt * 400)
        rr(x, 60, 70, 150, 80, 6, '#2f6fe0'); rr(x, 40, 96, 20, 24, 3, '#2559b8'); rr(x, 210, 96, 20, 24, 3, '#2559b8'); x.save(); x.translate(165, 76); x.rotate(((cur.current - 180) * Math.PI) / 180); rr(x, -8, -9, 84, 18, 9, C.white, '#23244a'); x.restore(); dot(x, 165, 76, 7, '#23244a')
        ln(x, [300, 150, 620, 150], C.line, 2); const o = (t * 60) % 150; x.save(); x.beginPath(); x.rect(300, 0, 320, 190); x.clip(); x.beginPath(); for (let k = -1; k < 4; k++) { const X = 300 + k * 150 + 150 - o, w = (us / 2500) * 62; x.lineTo(X, 150); x.lineTo(X, 60); x.lineTo(X + w, 60); x.lineTo(X + w, 150) } x.strokeStyle = C.volt; x.lineWidth = 3.5; x.stroke(); x.restore(); txt(x, '每 20 毫秒一个脉冲', 460, 178, C.text, 14, 'center')
      }} />
    </Mat>
  )
}
export function I2cW() {
  const D = [['OLED 屏幕', 0x3c], ['气压计', 0x76], ['时钟', 0x68], ['光照', 0x23]] as const, [ad, setAd] = useState(0x3c), [n, setN] = useState(1), hit = D.findIndex(d => d[1] === ad), bits = ad.toString(2).padStart(7, '0'), t0 = useRef(0), k0 = useRef(1)
  return (
    <Mat controls={<div className="pick"><span>主机喊</span>{[0x3c, 0x76, 0x68, 0x23, 0x3d].map(a => <button key={a} aria-pressed={ad === a} onClick={() => { setAd(a); setN(n + 1) }}>0x{a.toString(16).toUpperCase()}</button>)}</div>} say={hit >= 0 ? <>地址 {bits} 一喊出去，只有<b>{D[hit][0]}</b>回答“到”。</> : <>0x{ad.toString(16).toUpperCase()} 没有人应答。扫描器就是把 1 到 126 全喊一遍，看谁会答。</>}>
      <Plot h={220} label="I2C 点名" draw={(x, _t, dt) => {
        if (k0.current !== n) { k0.current = n; t0.current = 0 } t0.current += dt; const q = t0.current / 0.22, done = q > 8
        ln(x, [120, 70, 610, 70], C.teal, 5); ln(x, [120, 104, 610, 104], C.violet, 5); txt(x, 'SDA', 126, 60, C.teal, 14); txt(x, 'SCL', 126, 126, C.violet, 14); rr(x, 20, 52, 100, 70, 6, '#0a8d95'); txt(x, '主机', 70, 94, '#fff', 18, 'center', 600)
        D.forEach(([nm], i) => { const X = 190 + i * 118; const on = done && i === hit; ln(x, [X + 30, 70, X + 30, 150], C.teal, 3); ln(x, [X + 58, 104, X + 58, 150], C.violet, 3); rr(x, X - 4, 150, 100, 44, 6, on ? C.volt : C.deep, on ? C.volt : C.line); txt(x, nm, X + 46, 178, on ? '#23244a' : C.text, 15, 'center', 600) })
        ;(bits + '0').split('').forEach((b, i) => { if (i < q) { const X = 130 + i * 40 + Math.min(1, q - i) * 60; rr(x, X, 14, 30, 30, 4, i === 7 ? C.deep : C.volt); txt(x, i === 7 ? '写' : b, X + 15, 35, i === 7 ? C.text : '#23244a', 16, 'center', 700) } }); if (done) txt(x, hit >= 0 ? '到！' : '……', 566, 36, hit >= 0 ? C.green : C.red, 20, 'left', 700)
      }} />
    </Mat>
  )
}
export function Pixels() {
  const W = 20, H = 9, [buf, setBuf] = useState<Set<number>>(() => new Set([24, 25, 26, 44, 46, 64, 65, 66, 84, 86, 104, 106])), [scr, setScr] = useState<Set<number>>(new Set()), pen = useRef<boolean | null>(null)
  const put = (i: number) => setBuf(b => { const s = new Set(b); if (pen.current) s.add(i); else s.delete(i); return s })
  const grid = (s: Set<number>, ed: boolean, x0: number) => Array.from({ length: W * H }, (_, i) => <rect key={i} data-i={ed ? i : undefined} x={x0 + (i % W) * 15} y={34 + Math.floor(i / W) * 15} width="14" height="14" fill={s.has(i) ? (ed ? C.volt : '#bfe9ff') : ed ? '#3a3d70' : '#05070f'} />)
  const at = (e: React.PointerEvent) => { const i = (document.elementFromPoint(e.clientX, e.clientY) as SVGElement | null)?.dataset?.i; return i === undefined ? -1 : +i }
  const synced = buf.size === scr.size && [...buf].every(i => scr.has(i))
  return (
    <Mat controls={<><button className="wbtn" onClick={() => setBuf(new Set())}>clearDisplay()</button><button className="wbtn hot" onClick={() => setScr(new Set(buf))}>display()</button></>} say={synced ? '内存和屏幕一致。继续在左边画。' : '左边是内存，右边是屏幕。在左边随便画，屏幕不会动，直到你调用 display()。'}>
      <svg viewBox="0 0 640 180" style={{ touchAction: 'none' }} onPointerDown={e => { const i = at(e); if (i >= 0) { pen.current = !buf.has(i); put(i) } }} onPointerMove={e => { if (pen.current === null) return; const i = at(e); if (i >= 0) put(i) }} onPointerUp={() => { pen.current = null }} onPointerLeave={() => { pen.current = null }} role="img" aria-label="像素画板"><text x="10" y="22" fill={C.text} fontSize="15">内存</text><text x="330" y="22" fill={C.text} fontSize="15">屏幕</text>{grid(buf, true, 10)}{grid(scr, false, 330)}</svg>
    </Mat>
  )
}
export function PixelStrip() {
  const [h, setH] = useState(10), [run, setRun] = useState(0), t0 = useRef(9), k = useRef(0), col = (i: number) => `hsl(${(h + i * 42) % 360} 95% 60%)`
  return (
    <Mat controls={<><Slide label="起始色相" v={h} set={setH} min={0} max={359} show={h + '°'} /><button className="wbtn hot" onClick={() => setRun(run + 1)}>show()</button></>} say="每颗灯珠截下属于自己的那一包颜色，把剩下的传给下一颗。按 show() 慢动作看一遍。">
      <Plot h={150} label="数据沿灯带传递" draw={(x, _t, dt) => {
        if (k.current !== run) { k.current = run; t0.current = 0 } t0.current += dt * 5
        for (let i = 0; i < 7; i++) { const X = 90 + i * 80; ln(x, [X - 60, 88, X - 26, 88], C.line, 4); const got = t0.current > i * 2 + 1.4; rr(x, X - 26, 62, 52, 52, 6, '#fffdfb'); if (got) glow(x, X, 88, 58, col(i), 0.9); dot(x, X, 88, 17, got ? col(i) : '#d9d4e0') }
        for (let i = 0; i < 7; i++) { const p = t0.current - i; if (p < 0 || p > i + 1.4) continue; rr(x, 90 + (p - 1) * 80 - 14, 22, 28, 20, 4, col(i)) } txt(x, 'DIN', 10, 74, C.text, 14)
      }} />
    </Mat>
  )
}
