import { useMemo, useRef, useState } from 'react'
import { bandColors } from '../lab/partViews'
import { amp, C, dot, E12, glow, ln, Mat, ohm, Pick, Plot, rr, Slide, txt } from './kit'

const RECT = [90, 40, 550, 40, 550, 180, 90, 180]
/** 沿矩形回路取点 */
const onRect = (d: number) => { const W = 460, H = 140, P = 2 * (W + H); d = ((d % P) + P) % P; return d < W ? [90 + d, 40] : d < W + H ? [550, 40 + d - W] : d < 2 * W + H ? [550 - (d - W - H), 180] : [90, 180 - (d - 2 * W - H)] }
export function Flow() {
  const [u, setU] = useState(3), [r, setR] = useState(220), [on, setOn] = useState(true), off = useRef(0)
  const i = on ? u / r : 0
  return (
    <Mat controls={<><Slide label="电压（推力）" v={u} set={setU} min={0} max={9} step={0.5} show={u + ' V'} /><Slide label="电阻（窄口）" v={r} set={setR} min={100} max={1000} step={10} show={ohm(r)} /><button className="wbtn" onClick={() => setOn(!on)}>{on ? '断开一处' : '接回去'}</button></>}
      say={on ? <>现在的电流是 <b>{amp(i)}</b>。小点跑得越快，每秒流过的电越多。</> : '圈断开了，所有的点同时停下，不只是断口旁边的。'}>
      <Plot label="电流沿着回路流动" draw={(x, _t, dt) => {
        off.current += dt * i * 9000
        ln(x, [...RECT, 90, 40], C.line, 16)
        if (!on) { x.clearRect(300, 168, 44, 26) }
        for (let k = 0; k < 40; k++) { const [X, Y] = onRect(off.current + k * 30); if (!on && Y > 170 && X > 296 && X < 348) continue; dot(x, X, Y, 5, C.volt) }
        rr(x, 62, 76, 56, 68, 6, C.deep, C.text); txt(x, '+', 90, 98, C.red, 22, 'center', 700); txt(x, u + 'V', 90, 122, C.text, 17, 'center', 600); txt(x, '−', 90, 141, C.blue, 20, 'center', 700)
        const w = 34 - (r / 1000) * 24; rr(x, 500, 82, 100, 56, 8, C.deep); rr(x, 550 - w / 2, 82, w, 56, 3, C.orange); txt(x, ohm(r), 486, 116, C.text, 16, 'right')
      }} />
    </Mat>
  )
}
export function Ohm() {
  const [u, setU] = useState(5), [k, setK] = useState(2.34), r = Math.round(10 ** k / 10) * 10 || 10, i = u / r
  const s = (v: number) => 34 + v * 96
  return (
    <Mat controls={<><Slide label="电压 U" v={u} set={setU} min={1} max={12} step={0.5} show={u + ' V'} /><Slide label="电阻 R" v={k} set={setK} min={1.7} max={4} step={0.01} show={ohm(r)} /></>} say={<>{u} V ÷ {ohm(r)} = <b>{amp(i)}</b>。{i > 0.04 ? '普通 LED 已经烧了。' : i > 0.02 ? 'LED 会很亮，但寿命变短。' : i > 0.002 ? 'LED 正好舒服。' : 'LED 只有一丝微光。'}</>}>
      <div className="ohmf" aria-hidden="true"><span style={{ fontSize: s(Math.min(1, i / 0.05)), color: C.volt }}>I</span><i>=</i><span style={{ fontSize: s(u / 12), color: C.red }}>U</span><i>÷</i><span style={{ fontSize: s((k - 1.7) / 2.3), color: C.teal }}>R</span></div>
    </Mat>
  )
}
export function Bands() {
  const vals = useMemo(() => [1, 10, 100, 1000, 10000, 100000].flatMap(m => E12.map(e => (e * m) / (m === 1 ? 1 : 1))).filter(v => v >= 10 && v <= 1e6), [])
  const [i, setI] = useState(vals.indexOf(220)), v = vals[i], b = bandColors(v), N: Record<string, string> = { '#1b1b1b': '黑 0', '#7a4a21': '棕 1', '#d23a2e': '红 2', '#ef7d22': '橙 3', '#f2c521': '黄 4', '#3a9c4a': '绿 5', '#2c63c9': '蓝 6', '#7d49b8': '紫 7', '#8d8d8d': '灰 8', '#f3f0e8': '白 9' }
  let e = 0, q = v; while (q >= 100) { q /= 10; e++ }
  return (
    <Mat controls={<Slide label="换一个阻值" v={i} set={setI} min={0} max={vals.length - 1} show={ohm(v)} />} say={<>前两环是数字，第三环是后面跟几个 0：{Math.round(q)}，再加 {e} 个 0，就是 <b>{ohm(v)}</b>。金色环表示误差 5%。</>}>
      <svg viewBox="0 0 640 170" role="img" aria-label={ohm(v) + ' 的色环'}><path d="M20 78H620" stroke="#b9bcc8" strokeWidth="8" strokeLinecap="round" />
        <path d="M140 78c0-36 22-50 50-50 20 0 26 9 44 9h172c18 0 24-9 44-9 28 0 50 14 50 50s-22 50-50 50c-20 0-26-9-44-9H234c-18 0-24 9-44 9-28 0-50-14-50-50z" fill="#ecd6ad" />
        {b.map((c, k) => <g key={k}><rect x={[180, 250, 306, 440][k]} y={k === 0 || k === 3 ? 30 : 37} width="24" height={k === 0 || k === 3 ? 96 : 82} fill={c} /><text x={[192, 262, 318, 452][k]} y={158} textAnchor="middle" fill={C.text} fontSize="16">{k === 2 ? `${N[c]?.split(' ')[0] ?? '金'} ×10${'⁰¹²³⁴⁵'[e]}` : N[c] ?? '金 5%'}</text></g>)}
      </svg>
    </Mat>
  )
}
const LEDS: [string, string, number, string][] = [['red', '红', 1.9, '#ff3b2f'], ['yellow', '黄', 2, '#ffc21a'], ['green', '绿', 2.2, '#2fd06a'], ['blue', '蓝', 3, '#3d7bff'], ['white', '白', 3, '#fff6e0']]
export function LedRes() {
  const [u, setU] = useState(5), [c, setC] = useState('red'), [ma, setMa] = useState(10)
  const L = LEDS.find(l => l[0] === c)!, ideal = (u - L[2]) / (ma / 1000), all = [1, 10, 100, 1000].flatMap(m => E12.map(e => e * m)), R = all.find(v => v >= ideal * 0.98) ?? 10, i = Math.max(0, (u - L[2]) / R)
  return (
    <Mat controls={<><Pick label="电源" v={u} set={setU} opts={[[3.3, '3.3V'], [5, '5V'], [9, '9V'], [12, '12V']]} /><Pick label="颜色" v={c} set={setC} opts={LEDS.map(l => [l[0], l[1]])} /><Slide label="想要的电流" v={ma} set={setMa} min={1} max={20} show={ma + ' mA'} /></>} say={u - L[2] < 0.5 ? <>{u}V 点{L[1]}灯几乎没有余量，会偏暗。用 {ohm(R)}，或者换 5V。</> : <>电阻要承担 {(u - L[2]).toFixed(1)}V，算出来是 {ohm(ideal)}。买最接近又偏大一点的标准值：<b>{ohm(R)}</b>，实际电流 {amp(i)}。</>}>
      <Plot h={170} label="LED 亮度预览" draw={x => {
        ln(x, [40, 85, 600, 85], C.line, 10); txt(x, u + 'V', 40, 60, C.red, 18, 'left', 600); txt(x, 'GND', 600, 60, C.blue, 18, 'right', 600)
        rr(x, 170, 58, 130, 54, 14, '#ecd6ad'); bandColors(R).forEach((b, k) => { x.fillStyle = b; x.fillRect([188, 214, 236, 274][k], 58, 11, 54) }); txt(x, ohm(R), 235, 142, C.text, 17, 'center', 600)
        glow(x, 430, 85, 85, L[3], Math.pow(i / 0.02, 0.6)); x.globalAlpha = 0.45 + 0.55 * Math.min(1, i / 0.01); dot(x, 430, 85, 27, L[3]); x.globalAlpha = 1; dot(x, 421, 75, 7, 'rgba(255,255,255,.6)'); txt(x, L[2] + 'V', 430, 142, C.text, 17, 'center', 600)
      }} />
    </Mat>
  )
}
export function Divider() {
  const [u, setU] = useState(5), [a, setA] = useState(1000), [b, setB] = useState(2000), v = (u * b) / (a + b)
  return (
    <Mat controls={<><Pick label="输入" v={u} set={setU} opts={[[3.3, '3.3V'], [4.2, '4.2V'], [5, '5V'], [12, '12V']]} /><Slide label="上面的电阻" v={a} set={setA} min={100} max={10000} step={100} show={ohm(a)} /><Slide label="下面的电阻" v={b} set={setB} min={100} max={10000} step={100} show={ohm(b)} /></>}
      say={<>{u} × {ohm(b)} ÷ {ohm(a + b)} = <b>{v.toFixed(2)} V</b>。{v > 3.6 ? 'ESP32 受不了，会损坏。' : v > 3 ? '正好可以送进 ESP32。' : v > 2.4 ? 'ESP32 勉强认作高电平。' : 'ESP32 可能认不出这是高电平。'}</>}>
      <Plot h={230} label="分压示意" draw={x => {
        const y0 = 24, y1 = 206, m = y0 + ((y1 - y0) * a) / (a + b)
        ln(x, [230, y0, 230, y1], C.line, 6); txt(x, u + 'V', 210, y0 + 6, C.red, 18, 'right', 600); txt(x, 'GND', 210, y1 + 5, C.blue, 18, 'right', 600)
        rr(x, 212, y0 + 8, 36, Math.max(6, m - y0 - 16), 6, C.orange); rr(x, 212, m + 8, 36, Math.max(6, y1 - m - 16), 6, C.teal)
        ln(x, [230, m, 380, m], C.volt, 5); dot(x, 230, m, 8, C.volt); rr(x, 380, m - 21, 112, 42, 5, C.volt); txt(x, v.toFixed(2) + ' V', 436, m + 7, '#23244a', 20, 'center', 700)
        const L = y1 - (3.6 / Math.max(u, 3.7)) * (y1 - y0); if (u > 3.7) { ln(x, [250, L, 610, L], C.red, 2, [6, 7]); txt(x, 'ESP32 上限 3.6V', 610, L - 8, C.red, 14, 'right') }
      }} />
    </Mat>
  )
}
export function Rc() {
  const [r, setR] = useState(10000), [c, setC] = useState(100), [on, setOn] = useState(false), v = useRef(0), h = useRef<number[]>([]), tau = r * c * 1e-6, acc = useRef(0)
  return (
    <Mat controls={<><Pick label="电阻" v={r} set={setR} opts={[[1000, '1 kΩ'], [4700, '4.7 kΩ'], [10000, '10 kΩ']]} /><Pick label="电容" v={c} set={setC} opts={[[10, '10 µF'], [47, '47 µF'], [100, '100 µF'], [220, '220 µF']]} /><button className="wbtn" onClick={() => setOn(!on)}>{on ? '放电' : '充电'}</button></>} say={<>时间常数 = 电阻 × 电容 = <b>{tau.toFixed(2)} 秒</b>。{on ? '充电先快后慢，因为桶里水位越高，压差越小。' : '按“充电”，看看曲线。'}</>}>
      <Plot h={220} label="电容电压曲线" draw={(x, _t, dt) => {
        v.current += ((on ? 5 : 0) - v.current) * (1 - Math.exp(-dt / tau)); acc.current += dt; while (acc.current > 1 / 90) { acc.current -= 1 / 90; h.current.push(v.current); if (h.current.length > 460) h.current.shift() }
        const y = (q: number) => 200 - q * 34; for (let k = 0; k <= 5; k++) ln(x, [150, y(k), 620, y(k)], C.line, 1); ln(x, [150, y(3.16), 620, y(3.16)], C.volt, 1.5, [4, 6]); txt(x, '63%', 146, y(3.16) + 5, C.volt, 13, 'right')
        x.beginPath(); h.current.forEach((q, k) => { const X = 620 - (h.current.length - k); if (k) x.lineTo(X, y(q)); else x.moveTo(X, y(q)) }); x.strokeStyle = C.volt; x.lineWidth = 3.5; x.stroke()
        const w = 22 + Math.sqrt(c) * 3.4, X = 60 - w / 2; const lv = (v.current / 5) * 160; x.fillStyle = C.volt; x.fillRect(X + 3, 200 - lv, w - 6, lv); ln(x, [X, 36, X, 201, X + w, 201, X + w, 36], C.text, 4); txt(x, v.current.toFixed(1) + 'V', 60, 22, C.text, 16, 'center', 600)
      }} />
    </Mat>
  )
}
export function Adc() {
  const [v, setV] = useState(2), [bits, setBits] = useState(3), [ref, setRef] = useState(5), n = 2 ** bits, code = Math.min(n - 1, Math.floor((v / ref) * n))
  return (
    <Mat controls={<><Slide label="输入电压" v={v} set={setV} min={0} max={ref} step={0.01} show={v.toFixed(2) + ' V'} /><Pick label="精细度" v={bits} set={setBits} opts={[[3, '3 位'], [5, '5 位'], [10, '10 位 UNO'], [12, '12 位 ESP32']]} /><Pick label="满量程" v={ref} set={k => { setRef(k); setV(Math.min(v, k)) }} opts={[[5, '5V'], [3.3, '3.3V']]} /></>} say={<>读数 <b>{code}</b>，一共 {n} 格，每格 {((ref / n) * 1000).toFixed(bits > 8 ? 1 : 0)} 毫伏。{bits < 6 ? '格子太粗，拖动时读数一跳一跳的。' : '格子细到肉眼已经看不出台阶。'}</>}>
      <Plot h={230} label="把电压切成台阶" draw={x => {
        const X = (q: number) => 60 + (q / ref) * 540, Y = (q: number) => 206 - (q / ref) * 180; ln(x, [60, 20, 60, 206, 610, 206], C.line, 2); ln(x, [X(0), Y(0), X(ref), Y(ref)], C.line, 2, [5, 6])
        x.beginPath(); const N = Math.min(n, 256); for (let k = 0; k < N; k++) { const a = (k / N) * ref, b = ((k + 1) / N) * ref; x.lineTo(X(a), Y(a)); x.lineTo(X(b), Y(a)) } x.strokeStyle = C.teal; x.lineWidth = 3; x.stroke()
        const q = (code / n) * ref; ln(x, [X(v), 206, X(v), Y(q)], C.volt, 2); ln(x, [60, Y(q), X(v), Y(q)], C.volt, 2, [5, 5]); dot(x, X(v), Y(q), 8, C.volt); txt(x, String(code), 54, Y(q) + 6, C.volt, 17, 'right', 700)
      }} />
    </Mat>
  )
}
export function Pwm() {
  const [d, setD] = useState(25), [f, setF] = useState(2), ph = useRef(0), hz = [1, 4, 15, 490][f]
  return (
    <Mat controls={<><Slide label="开着的时间" v={d} set={setD} min={0} max={100} show={d + '%'} /><Pick label="每秒开关" v={f} set={setF} opts={[[0, '1 次'], [1, '4 次'], [2, '15 次'], [3, '490 次']]} /></>} say={<>{f < 3 ? '眼睛还跟得上，看到的是闪。换到 490 次试试。' : '快到看不出闪，只剩下平均亮度。'} 平均电压 <b>{((d / 100) * 5).toFixed(2)} V</b>，对应 analogWrite({Math.round(d * 2.55)})。</>}>
      <Plot h={190} label="PWM 波形和灯" draw={(x, _t, dt) => {
        ph.current += dt * hz; const on = f === 3 ? d / 100 : ph.current % 1 < d / 100 ? 1 : 0
        const T = [420, 210, 84, 42][f], o = f === 3 ? 0 : (ph.current % 1) * T; x.save(); x.beginPath(); x.rect(30, 0, 430, 190); x.clip(); x.beginPath(); for (let k = -1; k < 14; k++) { const X = 460 - o + (k - 10) * T + T * 0; const a = X, b = X + (T * d) / 100; x.lineTo(a, 150); if (d > 0) { x.lineTo(a, 44); x.lineTo(b, 44) } x.lineTo(b, d === 100 ? 44 : 150) } x.strokeStyle = C.volt; x.lineWidth = 3.5; x.stroke(); x.restore()
        ln(x, [30, 150 - 1.06 * d, 460, 150 - 1.06 * d], C.teal, 2, [6, 6]); txt(x, '平均', 466, 155 - 1.06 * d, C.teal, 14)
        glow(x, 550, 97, 88, '#ff5a45', Math.pow(on, 0.6)); x.globalAlpha = 0.3 + 0.7 * on; dot(x, 550, 97, 30, '#ff4a38'); x.globalAlpha = 1
      }} />
    </Mat>
  )
}
