import { LABS, allLinks } from '../content/labs'
import { autowire } from '../engine/autowire'
import { PARTS } from '../engine/parts'
import type { Circuit } from '../engine/types'
import { lab as L, useLab } from './store'

const KEY = 'synapse-bench-v1'
const EMPTY = { uno: `void setup() {\n  Serial.begin(9600);\n}\n\nvoid loop() {\n  Serial.println("hello");\n  delay(1000);\n}\n`, esp32: `void setup() {\n  Serial.begin(115200);\n}\n\nvoid loop() {\n  Serial.println("hello");\n  delay(1000);\n}\n` }
export function loadBench(): { circuit: Circuit; code: string | null } { try { const o = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (o?.circuit) return o } catch { /* 用空台面 */ } return { circuit: { parts: [L.addBoard('uno')], wires: [] }, code: EMPTY.uno } }
export function saveBench(circuit: Circuit, code: string | null) { try { localStorage.setItem(KEY, JSON.stringify({ circuit, code })) } catch { /* 存不下就算了 */ } }

export function FreeGuide() {
  const S = useLab(), b = S.board()
  const board = (t: 'uno' | 'esp32' | null) => {
    if (t === (b ?? null)) return
    L.stop()
    L.edit(c => { const old = c.parts.find(p => PARTS[p.type].kind === 'mcu'); if (old) { c.parts = c.parts.filter(p => p !== old); c.wires = c.wires.filter(w => !w.a.startsWith(old.id + '.') && !w.b.startsWith(old.id + '.')) } if (t) c.parts.push(L.addBoard(t)) })
    if (t) L.setCode(S.code && S.code !== EMPTY.uno && S.code !== EMPTY.esp32 ? S.code : EMPTY[t])
    saveBench(L.circuit, L.code)
  }
  const load = (id: string) => { const l = LABS.find(x => x.id === id)!; const c = autowire(JSON.parse(JSON.stringify(l.parts)), allLinks(l)); L.load(c, l.code ?? S.code); saveBench(c, l.code ?? S.code) }
  return (
    <div className="guide">
      <h1>自由台面</h1><p className="blurb">没有任务，想接什么就接什么。台面会自动保存在这个浏览器里。</p>
      <h2 className="sub">主板</h2>
      <div className="seg2 wide">{([['uno', 'UNO'], ['esp32', 'ESP32'], [null, '不用']] as const).map(([k, n]) => <button key={n} aria-pressed={(b ?? null) === k} onClick={() => board(k)}>{n}</button>)}</div>
      <p className="note">换主板会拔掉接在旧主板上的线。</p>
      <h2 className="sub">从一个做好的作品开始改</h2>
      <ul className="tpl">{LABS.filter(l => l.id !== 'first-light' && l.id !== 'ohm-lab').map(l => <li key={l.id}><button onClick={() => load(l.id)}>{l.title}<span>{l.board === 'uno' ? 'UNO' : 'ESP32'}</span></button></li>)}</ul>
      <button className="btn small" onClick={() => { L.stop(); L.edit(c => { c.parts = c.parts.filter(p => PARTS[p.type].kind === 'mcu'); c.wires = [] }); saveBench(L.circuit, L.code) }}>清空台面</button>
      <h2 className="sub">操作</h2>
      <dl className="keys"><dt>接线</dt><dd>从露出来的孔拖到另一个孔，或先点起点再点终点</dd><dt>挪元件</dt><dd>按住元件拖，或选中后按方向键。拖白色小圆点只动一只脚</dd><dt>改线</dt><dd>拖线头可以改插别的孔</dd><dt>移动视野</dt><dd>拖动空白处，双指或 Ctrl＋滚轮缩放</dd><dt>删除</dt><dd>选中后按 Delete</dd><dt>翻转元件</dt><dd>选中后按 F</dd><dt>撤销</dt><dd>Ctrl 或 ⌘ ＋ Z</dd></dl>
    </div>
  )
}
