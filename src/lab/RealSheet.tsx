import { useEffect, useMemo, useRef, useState } from 'react'
import { Nets } from '../engine/netlist'
import { fmtFarad, fmtOhm, LED_COLORS, PARTS } from '../engine/parts'
import { matchCircuit, pinName } from '../engine/match'
import { autowire } from '../engine/autowire'
import { allLinks } from '../content/labs'
import { targetOf } from './Guide'
import type { Circuit, Inst } from '../engine/types'
import type { Lab } from '../content/types'
import { Icon } from '../ui/icons'

const spec = (p: Inst) => p.type === 'resistor' ? fmtOhm(p.props.ohms) : p.type === 'capacitor' ? fmtFarad(p.props.farads) : p.type === 'led' ? LED_COLORS[p.props.color]?.name + '色 5mm' : p.type === 'pot' ? '10 kΩ' : p.type === 'battery' ? ({ aa2: '2 节 5 号', aa4: '4 节 5 号', lipo: '锂电池 3.7V', '9v': '9V 方电池' } as any)[p.props.kind] : ''
const NAME: Record<string, string> = { uno: 'Arduino UNO R3 或兼容板', esp32: 'ESP32 DevKit 开发板（WROOM-32）', nmos: '逻辑电平 MOS 管 IRLZ44N', diode: '二极管 1N4007', motor: '直流小马达或水泵', stepper: '步进电机 28BYJ-48，连同 ULN2003 驱动板（通常成套卖）', mic: 'I²S 数字麦克风模块 INMP441', camera: '摄像头 OV2640（多数随板子一起卖）' }
function buildSheet(c: Circuit) {
  const bom = new Map<string, number>()
  const cam = c.parts.some(p => p.type === 'camera')
  for (const p of c.parts) { const k = [(cam && p.type === 'esp32' ? '带摄像头座和 PSRAM 的 ESP32（例如 ESP32-WROVER CAM）' : NAME[p.type]) ?? PARTS[p.type].name, spec(p)].filter(Boolean).join('，'); bom.set(k, (bom.get(k) ?? 0) + 1) }
  const nets = new Nets(c), groups = new Map<string, { p: Inst; pin: string }[]>()
  for (const p of c.parts) { const seen = new Set<string>(); for (const q of PARTS[p.type].pins) { const n = nets.net(p.id + '.' + q.id), nm = pinName(p.type, q.id); if (seen.has(n + nm)) continue; seen.add(n + nm); if (!groups.has(n)) groups.set(n, []); groups.get(n)!.push({ p, pin: nm }) } }
  const rank = (g: { p: Inst; pin: string }[]) => { const m = g.find(x => PARTS[x.p.type].kind === 'mcu'); return !m ? 3 : /GND/.test(m.pin) ? 1 : /V/.test(m.pin) ? 0 : 2 }
  return { bom: [...bom], rows: [...groups.values()].filter(g => g.length > 1 && g.some(x => x.p !== g[0].p)).sort((a, b) => rank(a) - rank(b)), jump: c.wires.length }
}
const label = (c: Circuit, p: Inst) => { const same = c.parts.filter(x => x.type === p.type); const s = p.type === 'led' ? (LED_COLORS[p.props.color]?.name ?? '') + '色 LED' : p.type === 'resistor' ? fmtOhm(p.props.ohms) + ' 电阻' : PARTS[p.type].name.replace(/ .*/, ''); return same.length > 1 && p.type === 'resistor' ? s + ' ' + (same.indexOf(p) + 1) : s }

/** 把模拟器里的电路变成一张可以带到真实桌面上的施工单 */
export function RealSheet({ circuit: mine, code, lab, onClose }: { circuit: Circuit; code: string | null; lab?: Lab; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), [ok, setOk] = useState<'' | 'ok' | 'no'>('')
  useEffect(() => { ref.current?.showModal() }, [])
  // 实验还没接完，就按参考接法列；接完了，按你自己的接法列
  const [circuit, own] = useMemo(() => { if (!lab) return [mine, true] as const; const L = allLinks(lab); return matchCircuit(mine, targetOf(lab.parts, L)).ok.every(Boolean) ? [mine, true] as const : [autowire(lab.parts, L), false] as const }, [lab, mine])
  const s = buildSheet(circuit), board = circuit.parts.find(p => PARTS[p.type].kind === 'mcu')?.type
  const sandbox = !!code && /synapse\.lab|Synapse-Lab/.test(code)
  const copy = async () => { try { await navigator.clipboard.writeText(code ?? ''); setOk('ok') } catch { setOk('no') } }
  return (
    <dialog ref={ref} className="sheet" onClose={onClose} onClick={e => { if (e.target === ref.current) ref.current?.close() }} aria-labelledby="sheet-t">
      <div className="paper">
        <header><h2 id="sheet-t">搬到真实的桌面上</h2><button className="x" onClick={() => ref.current?.close()} aria-label="关闭"><Icon n="close" /></button></header>
        <section><h3>要准备的东西</h3><ul className="bom">{s.bom.map(([k, n]) => <li key={k}><span>{k}</span><b className="num">{n}</b></li>)}{s.jump > 0 && <li><span>杜邦线或面包线</span><b className="num">{s.jump}</b></li>}<li><span>面包板</span><b className="num">1</b></li></ul></section>
        <section><h3>接线表</h3><p>同一行里的引脚全部连在一起。每接好一行，就在纸上划掉一行。{!own && '你在模拟器里还没接完，这里先列出参考接法。'}{s.rows.length === 0 && '台面上还没有接线。'}</p>
          <table><tbody>{s.rows.map((g, i) => <tr key={i}><td className="num">{i + 1}</td><td>{g.map((x, k) => <span key={k}>{label(circuit, x.p)}<b>{x.pin}</b></span>)}</td></tr>)}</tbody></table></section>
        {code && board && <section><h3>写进板子</h3>
          <ol><li>安装 Arduino IDE 2，用能传数据的 USB 线连接板子。</li>
            <li>{board === 'uno' ? '在“工具 → 开发板”里选 Arduino Uno。' : '打开“开发板管理器”，安装 esp32 by Espressif Systems（4.x，或仍在维护的 3.3），然后选 ESP32 Dev Module。'}</li>
            {lab?.libs && <li>在“库管理器”里安装：{lab.libs.join('、')}。</li>}
            {board === 'esp32' && /Servo/.test(code) && <li>ESP32 上请把 Servo.h 换成 ESP32Servo.h。</li>}
            <li>选中端口，粘贴代码，点向右的箭头上传。</li></ol>
          {sandbox && <p className="care">代码里的 Synapse-Lab 和 synapse.lab 只存在于沙盒。上真机前，换成你自己的 WiFi 和服务地址。</p>}
          <button className="btn" onClick={copy}><Icon n="copy" />{ok === 'ok' ? '已复制代码' : '复制代码'}</button>{ok === 'no' && <p className="care">浏览器不允许复制，请到代码栏里全选后手动复制。</p>}
        </section>}
        {lab && lab.real.length > 0 && <section><h3>真板子和模拟器不一样的地方</h3><ul className="plain">{lab.real.map(r => <li key={r}>{r}</li>)}</ul></section>}
        <section><h3>第一次通电之前</h3><ul className="plain"><li>先断电接线，接完再通电。</li><li>用万用表的通断档量一下电源正极和 GND：不响，才可以通电。</li><li>通电后用手背靠近芯片。发烫就立刻拔掉。</li><li>不要用这里的任何电路去碰 220V 市电。</li></ul></section>
      </div>
    </dialog>
  )
}
