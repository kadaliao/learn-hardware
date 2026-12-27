import { useMemo, useRef, useState } from 'react'
import { ESP_HINT } from '../engine/parts'
import { C, dot, glow, ln, Mat, Pick, Plot, rr, Slide, txt } from './kit'

type PinK = 'good' | 'in' | 'care' | 'no'
const PINS: [number, PinK, string, string][] = [
  [4, 'good', 'AT', ''], [13, 'good', 'AT', ''], [14, 'care', 'AT', '开机时会输出一小段脉冲'], [16, 'good', '', '带 PSRAM 的模组上被占用'], [17, 'good', '', '带 PSRAM 的模组上被占用'], [18, 'good', 'S', '默认 SPI 时钟'], [19, 'good', 'S', '默认 SPI MISO'], [21, 'good', 'I', '默认 I²C SDA'], [22, 'good', 'I', '默认 I²C SCL'], [23, 'good', 'S', '默认 SPI MOSI'], [25, 'good', 'AD', '也能输出真正的模拟电压'], [26, 'good', 'AD', '也能输出真正的模拟电压'], [27, 'good', 'AT', ''], [32, 'good', '1T', 'WiFi 开着也能读模拟量'], [33, 'good', '1T', 'WiFi 开着也能读模拟量'],
  [34, 'in', '1', '只能输入，没有内部上拉'], [35, 'in', '1', '只能输入，没有内部上拉'], [36, 'in', '1', '只能输入，板上标着 VP'], [39, 'in', '1', '只能输入，板上标着 VN'],
  [0, 'care', 'AT', '开机时被拉低会进入下载模式，连着 BOOT 键'], [2, 'care', 'AT', '连着板载蓝灯，开机时不能被拉高'], [5, 'care', 'S', '开机时会输出一小段信号'], [12, 'care', 'AT', '开机时被拉高就无法启动'], [15, 'care', 'AT', '开机时会输出一小段信号'],
  [1, 'no', '', '串口 TX，占用后影响上传'], [3, 'no', '', '串口 RX，占用后影响上传'], [6, 'no', '', '连着闪存，碰了就死机'], [7, 'no', '', '连着闪存'], [8, 'no', '', '连着闪存'], [9, 'no', '', '连着闪存'], [10, 'no', '', '连着闪存'], [11, 'no', '', '连着闪存'],
]
export function Pins() {
  const [need, setNeed] = useState('out'), [p, setP] = useState<number | null>(25)
  const ok = (k: PinK, f: string) => need === 'out' ? (k === 'good' ? 2 : k === 'care' ? 1 : 0) : need === 'in' ? (k === 'good' ? 2 : k === 'in' || k === 'care' ? 1 : 0) : need === 'adc' ? (f.includes('1') ? 2 : 0) : need === 'i2c' ? (f.includes('I') ? 2 : k === 'good' ? 1 : 0) : f.includes('T') ? (k === 'good' ? 2 : 1) : 0
  const cur = PINS.find(q => q[0] === p)
  return (
    <Mat controls={<Pick label="我要接" v={need} set={setNeed} opts={[['out', '灯、蜂鸣器、MOS 管'], ['in', '按键'], ['adc', '模拟传感器'], ['i2c', '屏幕'], ['touch', '触摸']]} />} say={cur ? <><b>GPIO {cur[0]}</b>：{cur[3] || ESP_HINT[cur[0]] || '没有任何陷阱，放心用'}。</> : '点一个引脚看说明。'}>
      <div className="pins">{PINS.map(([n, k, f]) => { const s = ok(k, f); return <button key={n} className={'k-' + k + (s === 2 ? ' best' : s === 1 ? ' okay' : ' off')} aria-pressed={p === n} onClick={() => setP(n)}>{n}</button> })}</div>
      <p className="pinkey"><span className="best">首选</span><span className="okay">能用，先看说明</span><span className="off">不适合</span></p>
    </Mat>
  )
}
const CHIPS: [string, string, string[]][] = [
  ['ESP32', '经典款，教程最多，有经典蓝牙。学习首选', ['learn', 'audio', 'two']], ['ESP32-S3', '有 AI 加速指令、大内存、原生 USB。摄像头、语音、彩屏', ['ai', 'cam', 'usb', 'two']], ['ESP32-C3', '最便宜最省地方，替代老的 ESP8266', ['cheap', 'batt', 'usb']], ['ESP32-C6', 'WiFi 6（2.4 GHz）加 Zigbee、Thread。做 Matter 设备', ['matter', 'batt', 'usb']], ['ESP32-C5', '支持 5 GHz WiFi，也有 Zigbee、Thread', ['5g', 'matter', 'usb']], ['ESP32-H2', '没有 WiFi，只有蓝牙和 Zigbee、Thread。电池传感器', ['matter', 'batt']], ['ESP32-P4', '性能最强，能带大屏和摄像头，但自己没有无线', ['cam', 'ui', 'two', 'usb']],
]
export function Chips() {
  const N: [string, string][] = [['learn', '跟教程学习'], ['cheap', '越便宜越好'], ['ai', '语音、唤醒词'], ['cam', '摄像头'], ['matter', '智能家居 Matter'], ['5g', '5 GHz WiFi'], ['batt', '电池供电'], ['ui', '大彩屏'], ['usb', '一根线直连 USB']]
  const [w, setW] = useState<string[]>(['learn'])
  const s = CHIPS.map(c => ({ c, n: w.filter(k => c[2].includes(k)).length })), top = Math.max(...s.map(q => q.n))
  return <Mat controls={<div className="pick wrap"><span>我想要</span>{N.map(([k, n]) => <button key={k} aria-pressed={w.includes(k)} onClick={() => setW(w.includes(k) ? w.filter(q => q !== k) : [...w, k])}>{n}</button>)}</div>} say="还有一颗 2026 年新出的 ESP32-S31，性能更强，但资料还少，先观望。"><ul className="chips">{s.map(({ c, n }) => <li key={c[0]} className={n === top && top > 0 ? 'on' : ''}><b>{c[0]}</b><span>{c[1]}</span></li>)}</ul></Mat>
}
export function Mqtt() {
  const P = [['温度计', 'home/bed/temp', '26'], ['手机', 'home/lamp', 'ON'], ['厨房温度计', 'home/kitchen/temp', '31']], S = [['台灯', 'home/lamp'], ['显示屏', 'home/+/temp'], ['记录本', 'home/#']]
  const [last, setLast] = useState(-1), t = useRef(9), q = useRef(0), [n, setN] = useState(0)
  const hit = (sub: string, top: string) => { const a = sub.split('/'), b = top.split('/'); for (let i = 0; i < a.length; i++) { if (a[i] === '#') return true; if (a[i] !== '+' && a[i] !== b[i]) return false } return a.length === b.length }
  return (
    <Mat controls={<div className="pick"><span>让谁发布</span>{P.map((p, i) => <button key={i} onClick={() => { setLast(i); setN(n + 1) }}>{p[0]}</button>)}</div>} say={last < 0 ? '点一个设备，让它往公告栏贴一条消息。' : <><b>{P[last][1]}</b> 贴出了“{P[last][2]}”，{S.filter(s => hit(s[1], P[last][1])).map(s => s[0]).join('、')}收到了。发布的人不知道谁在看，也不需要知道。</>}>
      <Plot h={240} label="MQTT 发布订阅" draw={(x, _t, dt) => {
        if (q.current !== n) { q.current = n; t.current = 0 } t.current += dt * 1.1
        rr(x, 262, 30, 116, 180, 8, C.volt); txt(x, 'Broker', 320, 64, '#23244a', 18, 'center', 700); txt(x, '公告栏', 320, 88, '#23244a', 15, 'center')
        P.forEach((p, i) => { const y = 20 + i * 74; ln(x, [150, y + 26, 262, 120], C.line, 2); rr(x, 14, y, 146, 52, 6, C.deep, i === last ? C.volt : C.line); txt(x, p[0], 87, y + 22, C.text, 16, 'center', 600); txt(x, p[1], 87, y + 42, C.teal, 13, 'center') })
        S.forEach((s, i) => { const y = 20 + i * 74, on = last >= 0 && hit(s[1], P[last][1]) && t.current > 1.9; ln(x, [378, 120, 490, y + 26], C.line, 2); rr(x, 480, y, 146, 52, 6, on ? C.green : C.deep, on ? C.green : C.line); txt(x, s[0], 553, y + 22, on ? '#23244a' : C.text, 16, 'center', 600); txt(x, s[1], 553, y + 42, on ? '#23244a' : C.teal, 13, 'center') })
        if (last >= 0) { const a = Math.min(1, t.current), y = 46 + last * 74; if (t.current < 1) dot(x, 160 + 102 * a, y + (120 - y) * a, 9, C.white); else if (t.current < 2) S.forEach((s, i) => { if (hit(s[1], P[last][1])) { const b = t.current - 1, y2 = 46 + i * 74; dot(x, 378 + 102 * b, 120 + (y2 - 120) * b, 9, C.white) } }) }
      }} />
    </Mat>
  )
}
export function Tasks() {
  const [m, setM] = useState<'one' | 'two'>('one'), t = useRef(0)
  return (
    <Mat controls={<Pick v={m} set={k => { setM(k); t.current = 0 }} opts={[['one', '全写在 loop 里'], ['two', '分成两个任务']]} />} say={m === 'one' ? '上传数据的那 1.5 秒里，动画只能干等。' : '慢活儿在一个核心，动画在另一个核心，谁也不耽误谁。'}>
      <Plot h={180} label="任务时间线" draw={(x, _t, dt) => {
        t.current += dt; const now = t.current, one = m === 'one'
        const seg = (y: number, f: (t: number) => string | null) => { for (let k = 0; k < 440; k += 2) { const s = now - (440 - k) / 100; if (s < 0) continue; const c = f(s); if (c) { x.fillStyle = c; x.fillRect(90 + k, y, 2.4, 40) } } ln(x, [90, y + 42, 530, y + 42], C.line, 2) }
        const ani = (s: number) => (Math.floor(s / 0.12) % 2 ? C.green : '#2b8a52')
        if (one) { txt(x, '核心 1', 16, 58, C.text, 15); seg(32, s => (s % 2.1 < 0.6 ? ani(s) : C.orange)); txt(x, '核心 0', 16, 132, C.text, 15); seg(106, () => null) } else { txt(x, '核心 1', 16, 58, C.text, 15); seg(32, s => (s % 1.7 < 1.5 ? C.orange : '#7a4a2c')); txt(x, '核心 0', 16, 132, C.text, 15); seg(106, ani) }
        const go = !one || now % 2.1 < 0.6, a = go ? now * 5 : Math.floor(now / 2.1) * 2.1 * 5 + 3; x.save(); x.translate(585, 88); x.rotate(a); for (let i = 0; i < 3; i++) { x.rotate(2.094); x.beginPath(); x.ellipse(17, 0, 17, 8, 0, 0, 7); x.fillStyle = go ? C.green : C.red; x.fill() } x.restore()
      }} />
      <p className="lgd"><i style={{ background: C.green }} />屏幕动画<i style={{ background: C.orange }} />上传数据</p>
    </Mat>
  )
}
export function Battery() {
  const [cap, setCap] = useState(2000), [on, setOn] = useState(100), [sec, setSec] = useState(4), [iv, setIv] = useState(10), [sl, setSl] = useState(0.05)
  const T = iv * 60, avg = (on * Math.min(sec, T) + sl * Math.max(0, T - sec)) / T, h = (cap * 0.85) / avg, d = h / 24
  return (
    <Mat controls={<><Pick label="电池" v={cap} set={setCap} opts={[[1000, '1000 mAh'], [2000, '2000 mAh'], [3000, '18650 3000 mAh']]} /><Slide label="每次醒多久" v={sec} set={setSec} min={1} max={60} show={sec + ' 秒'} /><Slide label="隔多久醒一次" v={iv} set={setIv} min={1} max={120} show={iv + ' 分钟'} /><Pick label="睡着时耗电" v={sl} set={setSl} opts={[[0.02, '低功耗板 20 µA'], [0.05, '带传感器 50 µA'], [10, '普通开发板 10 mA'], [100, '从不睡觉']]} /><Slide label="醒着时耗电" v={on} set={setOn} min={30} max={250} step={10} show={on + ' mA'} /></>}
      say={<>平均 {avg < 1 ? (avg * 1000).toFixed(0) + ' µA' : avg.toFixed(1) + ' mA'}，大约能用 <b>{d < 2 ? h.toFixed(0) + ' 小时' : d < 90 ? d.toFixed(0) + ' 天' : (d / 30.4).toFixed(0) + ' 个月'}</b>（按电池 85% 可用估算）。{sl >= 10 ? '睡眠电流把一切努力都吃掉了。' : d > 730 ? '已经超过电池自放电的极限，按两年算吧。' : ''}</>}>
      <Plot h={110} label="电池可用时间" draw={x => { const f = Math.min(1, Math.log10(1 + d) / Math.log10(731)); rr(x, 30, 26, 560, 58, 8, C.deep, C.text, 3); rr(x, 592, 42, 14, 26, 3, C.text); rr(x, 36, 32, Math.max(8, 548 * f), 46, 5, f > 0.6 ? C.green : f > 0.3 ? C.volt : C.red); [[1, '1 天'], [7, '1 周'], [30, '1 月'], [180, '半年']].forEach(([v, n]) => { const X = 36 + 548 * (Math.log10(1 + +v) / Math.log10(731)); ln(x, [X, 32, X, 78], C.mat, 2); txt(x, String(n), X, 102, C.text, 13, 'center') }) }} />
    </Mat>
  )
}
export function Budget() {
  const L: [string, number][] = [['ESP32 连 WiFi', 240], ['OLED 屏幕', 20], ['小舵机（启动时）', 650], ['小风扇', 220], ['灯带 10 颗全白', 600], ['继电器', 75]], [n, setN] = useState([1, 1, 0, 0, 0, 0]), [src, setSrc] = useState(500), sum = L.reduce((a, l, i) => a + l[1] * n[i], 0), over = sum > src * 0.8
  return (
    <Mat controls={<Pick label="电源" v={src} set={setSrc} opts={[[300, '板子的 3.3V 脚'], [500, '电脑 USB 口'], [2000, '5V 2A 充电头'], [5000, '5V 5A 电源']]} />} say={<>一共要 <b>{sum} mA</b>，电源能给 {src} mA。{sum > src ? '带不动，电压会被拉垮，芯片反复重启。' : over ? '太勉强了。留出 20% 余量才可靠。' : '没问题。'}</>}>
      <ul className="loads">{L.map((l, i) => <li key={l[0]}><span>{l[0]}</span><span className="num">{l[1]} mA</span><button aria-label={'减少' + l[0]} disabled={!n[i]} onClick={() => setN(n.map((v, k) => (k === i ? v - 1 : v)))}>−</button><b className="num">{n[i]}</b><button aria-label={'增加' + l[0]} disabled={n[i] > 5} onClick={() => setN(n.map((v, k) => (k === i ? v + 1 : v)))}>+</button></li>)}</ul>
      <div className="gauge"><i style={{ width: Math.min(100, (sum / src) * 100) + '%', background: sum > src ? C.red : over ? C.orange : C.green }} /></div>
    </Mat>
  )
}
export function Bisect() {
  const N = 8, [bad, setBad] = useState(() => 1 + Math.floor(Math.random() * 7)), [m, setM] = useState<number[]>([]), [g, setG] = useState<number | null>(null)
  const names = ['电源 5V', '面包板轨', '开关', '电阻', '跳线甲', '传感器', '跳线乙', 'LED']
  const reset = () => { setBad(1 + Math.floor(Math.random() * 7)); setM([]); setG(null) }
  const lo = Math.max(0, ...m.filter(i => i < bad)), hi = Math.min(N, ...m.filter(i => i >= bad))
  return (
    <Mat controls={<button className="wbtn" onClick={reset}>换一处故障</button>} say={g !== null ? (g === bad ? <>找到了，断在<b>{names[bad]}</b>之前。你量了 {m.length} 次。{m.length <= 3 ? '每次都切掉一半，8 站最多量 3 次。' : '试试每次都从剩下的正中间量。'}</> : '不是这里。再量几站。') : m.length ? (hi - lo === 1 ? `范围只剩一处了：点“${names[hi] ?? 'LED'}”前面的线。` : `有电到第 ${lo + 1} 站，断在它后面。`) : '灯不亮，中间某根线断了。点一站量电压，再点你认为断掉的那根线。量得越少越好。'}>
      <svg viewBox="0 0 640 150" role="group" aria-label="找出断点">{names.map((n, i) => { const X = 42 + i * 79, t = m.includes(i), v = i < bad; return <g key={n}>{i > 0 && <g role="button" tabIndex={0} aria-label={`断在${n}之前`} onClick={() => setG(i)} onKeyDown={e => e.key === 'Enter' && setG(i)} style={{ cursor: 'pointer' }}><rect x={X - 58} y="45" width="36" height="40" fill="transparent" /><path d={`M${X - 57} 65H${X - 22}`} stroke={g === i ? (g === bad ? C.green : C.red) : C.text} strokeWidth="6" strokeDasharray={g === bad && i === bad ? '9 10' : undefined} /></g>}
        <g role="button" tabIndex={0} aria-label={'量 ' + n} onClick={() => !t && setM([...m, i])} onKeyDown={e => e.key === 'Enter' && !t && setM([...m, i])} style={{ cursor: 'pointer' }}><circle cx={X} cy="65" r="22" fill={t ? (v ? C.volt : C.deep) : '#4a4d88'} stroke={C.text} strokeWidth="2" /><text x={X} y="70" textAnchor="middle" fontSize="14" fontWeight="600" fill={t && v ? '#23244a' : C.text}>{t ? (v ? '5V' : '0V') : '?'}</text><text x={X} y={i % 2 ? 24 : 116} textAnchor="middle" fontSize="14" fill={C.text}>{n}</text></g></g> })}</svg>
    </Mat>
  )
}
export function Loop() {
  const [on, setOn] = useState(27), [off, setOff] = useState(26.8), s = useRef({ T: 25, fan: false, h: [] as [number, boolean][], n: 0, a: 0, t: 0 }), [n, setN] = useState(0)
  return (
    <Mat controls={<><Slide label="高于多少就开" v={on} set={v => { setOn(v); setOff(Math.min(off, v)) }} min={25} max={30} step={0.1} show={on.toFixed(1) + '°'} /><Slide label="低于多少才关" v={off} set={v => setOff(Math.min(v, on))} min={22} max={30} step={0.1} show={off.toFixed(1) + '°'} /></>} say={<>最近一屏里，风扇开关了 <b>{n}</b> 次。{on - off < 0.8 ? '两个门槛太近，读数一抖就来回切换，继电器很快就坏。' : '留出余地后，风扇安稳多了。'}</>}>
      <Plot h={220} label="温度曲线与风扇开关" draw={(x, t, dt) => {
        const q = s.current; q.t += dt; q.a += dt; q.T += dt * (q.fan ? -1.5 : 0.95); const read = q.T + Math.sin(t * 31) * 0.14 + Math.sin(t * 17.3) * 0.12
        while (q.a > 1 / 40) { q.a -= 1 / 40; if (!q.fan && read > on) q.fan = true; else if (q.fan && read < off) q.fan = false; q.h.push([read, q.fan]); if (q.h.length > 500) q.h.shift() }
        let c = 0; q.h.forEach((v, i) => { if (i && v[1] !== q.h[i - 1][1]) c++ }); if (c !== n && Math.floor(t * 3) !== Math.floor((t - dt) * 3)) setN(c)
        const Y = (v: number) => 172 - (v - 22) * 18.5; ln(x, [20, Y(on), 520, Y(on)], C.red, 2, [6, 6]); ln(x, [20, Y(off), 520, Y(off)], C.blue, 2, [6, 6]); q.h.forEach((v, i) => { if (v[1]) { x.fillStyle = 'rgba(91,214,138,.55)'; x.fillRect(520 - q.h.length + i, 190, 1.4, 20) } }); x.beginPath(); q.h.forEach((v, i) => x.lineTo(520 - q.h.length + i, Y(v[0]))); x.strokeStyle = C.volt; x.lineWidth = 2.5; x.stroke(); txt(x, read.toFixed(1) + '°', 530, Math.max(20, Y(read) + 6), C.volt, 18, 'left', 700)
        x.save(); x.translate(585, 196); x.rotate(q.fan ? t * 14 : 0); for (let i = 0; i < 3; i++) { x.rotate(2.094); x.beginPath(); x.ellipse(13, 0, 13, 6, 0, 0, 7); x.fillStyle = q.fan ? C.green : C.line; x.fill() } x.restore()
      }} />
    </Mat>
  )
}
export function Solder() {
  const [s, setS] = useState(0.4)
  const k = s < 0.9 ? 0 : s < 2.6 ? 1 : 2
  return (
    <Mat controls={<Slide label="先加热多久再送锡" v={s} set={setS} min={0} max={5} step={0.1} show={s.toFixed(1) + ' 秒'} />} say={['焊盘还是凉的，锡缩成一颗球，看着焊上了，一碰就掉。这叫虚焊。', '焊盘和引脚都热透了，锡自己流开，边缘贴着焊盘。这是好焊点。', '烤得太久，助焊剂烧焦，焊盘会从板子上翘起来。'][k]}>
      <Plot h={180} label="焊点剖面" draw={x => {
        rr(x, 60, 118, 520, 26, 3, '#2e9e5b'); rr(x, 250, 110, 140, 9, 2, k === 2 ? '#8a5a2a' : '#c98a3a'); x.fillStyle = C.mat; x.fillRect(308, 108, 24, 40); rr(x, 312, 20, 16, 142, 3, '#c8ccd8')
        x.beginPath(); if (k === 0) x.arc(320, 84, 32, 0, 7); else { x.moveTo(254, 110); x.quadraticCurveTo(302, 100, 310, 38); x.lineTo(330, 38); x.quadraticCurveTo(338, 100, 386, 110) } x.closePath(); x.fillStyle = k === 2 ? '#85807c' : '#dfe3ec'; x.fill(); rr(x, 316, 20, 8, 24, 2, '#c8ccd8'); if (k === 2) { txt(x, '焦', 404, 98, C.red, 18) } if (k === 1) glow(x, 300, 74, 26, '#ffffff', 0.5)
        x.save(); x.translate(238, 100); x.rotate(-0.6); rr(x, -110, -9, 110, 18, 4, '#7d8190'); x.beginPath(); x.moveTo(0, -9); x.lineTo(24, 0); x.lineTo(0, 9); x.fillStyle = s > 0.2 ? '#ff9a5c' : '#b9bcc8'; x.fill(); x.restore()
      }} />
    </Mat>
  )
}
export function AiChain() {
  const S = [['说话', '“我有点冷”'], ['ESP32', '录音，发给服务器'], ['语音转文字', 'I feel cold'], ['大模型', '想一想'], ['返回 JSON', '{"heat": 9999}'], ['你的代码', 'min(heat, 600)'], ['加热器', '工作 600 秒']], [i, setI] = useState(0), [safe, setSafe] = useState(true)
  return <Mat controls={<><button className="wbtn hot" onClick={() => setI((i + 1) % S.length)}>{i === S.length - 1 ? '重来' : '下一步'}</button><Pick v={safe ? 1 : 0} set={v => setSafe(!!v)} opts={[[1, '代码有上限'], [0, '没有上限']]} /></>} say={i < 4 ? '前半段是“听懂”，都在云端完成，板子只负责采集。' : safe ? '模型说了个离谱的数字，但代码只认 600 以内。安全由你守住。' : i < 5 ? '注意这个数字。' : '没有上限，加热器会一直开 2 小时 46 分。这就是为什么不能照单全收。'}>
    <ol className="chain">{S.map((s, k) => <li key={s[0]} className={k === i ? 'on' : k < i ? 'was' : ''}><b>{s[0]}</b><span>{!safe && k === 5 ? '照单全收' : !safe && k === 6 ? '工作 9999 秒！' : s[1]}</span></li>)}</ol></Mat>
}
export { useMemo }
