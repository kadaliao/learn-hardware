import { CAM_PINS, type Alert, type Sim } from './sim'
import { PARTS } from './parts'

/** 电路医生：不等烧坏，先看出毛病。只看结构和当前读数，规则宁缺毋滥。 */
export function diagnose(sim: Sim): Alert[] {
  const out: Alert[] = [...sim.alerts.values()]
  const add = (id: string, level: Alert['level'], title: string, text: string, part?: string) => out.push({ id, level, title, text, part })
  const { nets, circuit: c } = sim
  const mcu = sim.mcu
  const net = (t: string) => nets.net(t)
  const degree = new Map<string, number>()
  for (const p of c.parts) for (const pin of PARTS[p.type].pins) { if (PARTS[p.type].kind === 'mcu') continue; const n = net(p.id + '.' + pin.id); degree.set(n, (degree.get(n) ?? 0) + 1) }
  const hasMcu = (n: string) => !!mcu && PARTS[mcu.inst.type].pins.some(p => net(mcu.inst.id + '.' + p.id) === n)
  const hasWire = (t: string) => c.wires.some(w => w.a === t || w.b === t)
  const dangling = (t: string) => { const n = net(t); return (degree.get(n) ?? 0) < 2 && !hasMcu(n) }

  for (const p of sim.parts.values()) {
    const { inst, st } = p
    if (inst.type === 'led' && !st.burned) {
      if (st.v < -1.5) add('rev-' + inst.id, 'warn', '这颗 LED 接反了', '电压是从短脚加进来的，它不会亮。把两只脚对调，或者右键翻转一下。', inst.id)
      else if ((st.iAvg ?? 0) > 0.026) add('hot-' + inst.id, 'warn', `LED 电流 ${((st.iAvg ?? 0) * 1000).toFixed(0)} mA，偏大了`, '它会很亮，但寿命会缩短。把限流电阻换大一点，220 Ω 到 1 kΩ 都合适。', inst.id)
      if (net(inst.id + '.a') === net(inst.id + '.k')) add('short-' + inst.id, 'warn', 'LED 的两只脚插在了同一列', '同一列的五个孔是连通的，电流会直接绕过 LED。把它的两只脚插到不同的列。', inst.id)
    }
    if (inst.type === 'resistor' && net(inst.id + '.a') === net(inst.id + '.b')) add('short-' + inst.id, 'warn', '电阻的两只脚插在了同一列', '同一列是连通的，等于这个电阻不存在。让它跨过几列。', inst.id)
    if (['led', 'resistor', 'capacitor', 'diode', 'ldr', 'ntc'].includes(inst.type)) {
      const pins = PARTS[inst.type].pins
      const open = pins.filter(x => dangling(inst.id + '.' + x.id))
      if (open.length === 1 && c.wires.length > 1) add('open-' + inst.id, 'info', `${p.def.name}有一只脚悬空`, `它的“${open[0].label}”没有连到任何东西，电流需要一个完整的圈才能流动。`, inst.id)
    }
    if (inst.type === 'servo' && st.vcc === undefined && mcu && net(inst.id + '.vcc') === net(mcu.inst.id + '.3V3')) add('servo33', 'warn', '3.3V 带不动舵机', 'SG90 需要 5V，启动时要几百毫安。接到 5V（ESP32 上是 VIN）或者独立电源。', inst.id)
    if (inst.type === 'stepper') {
      if (mcu && net(inst.id + '.vcc') === net(mcu.inst.id + '.3V3')) add('step33', 'warn', '3.3V 带不动步进电机', '28BYJ-48 要 5V，两组线圈同时通电时约 240 mA。接到 5V（ESP32 上是 VIN）或者独立电源。', inst.id)
      if (st.powered && st.idle > 2.5 && (st.iAvg ?? 0) > 0.08) add('step-hold', 'info', '它停着不动，也在吃电', `线圈还通着 ${((st.iAvg ?? 0) * 1000).toFixed(0)} mA，时间长了会发烫。不用它使劲的时候，把四个引脚都写成 LOW。`, inst.id)
    }
    if (inst.type === 'mic' && st.powered && dangling(inst.id + '.lr')) add('mic-lr', 'warn', '麦克风的 L/R 悬空了', '它要靠这只脚决定在左声道还是右声道说话。悬空的话，有时听得见，有时全是 0。接到 GND，就固定在左边。', inst.id)
    if (inst.type === 'camera' && mcu) {
      if (sim.board === 'uno') add('cam-uno', 'warn', 'UNO 带不动摄像头', '一张 160×120 的黑白小图就要 19200 字节，UNO 的内存一共才 2048 字节。换成带摄像头座的 ESP32。', inst.id)
      else { const taken = [...Object.values(CAM_PINS), 16, 17].filter(n => n >= 0 && hasWire(mcu.inst.id + '.' + n)); if (taken.length) add('cam-taken', 'warn', `GPIO ${taken.join('、')} 已经被摄像头占了`, '摄像头座在板子里占用了 14 个引脚，外挂内存又占了 16 和 17。把线换到 13、32 或 33。', inst.id) }
    }
    if (inst.type === 'motor' && mcu) {
      for (const q of sim.pins.values()) if (q.net && (q.net === net(inst.id + '.p') || q.net === net(inst.id + '.n'))) add('motor-pin', 'warn', '不要用引脚直接带马达', '马达要几百毫安，引脚只能给 20 毫安。中间加一个 MOS 管，由引脚去控制它。', inst.id)
      const nm = sim.partsOf('nmos')[0]
      if (nm && !sim.partsOf('diode').some(d => { const a = net(d.inst.id + '.a'), k = net(d.inst.id + '.k'); const mp = net(inst.id + '.p'), mn = net(inst.id + '.n'); return (a === mn && k === mp) || (a === mp && k === mn) }) && (net(nm.inst.id + '.d') === net(inst.id + '.n') || net(nm.inst.id + '.d') === net(inst.id + '.p'))) add('flyback', 'info', '马达旁边少了一个续流二极管', '马达断电瞬间会产生反向高压。在它两端并联一个二极管，银环朝向电源正极。', inst.id)
    }
    if (inst.type === 'button' && mcu) {
      for (const q of sim.pins.values()) if (q.net && q.mode === 0 && (q.net === net(inst.id + '.a1') || q.net === net(inst.id + '.b1'))) {
        const pulled = sim.partsOf('resistor').some(r => net(r.inst.id + '.a') === q.net || net(r.inst.id + '.b') === q.net)
        if (!pulled) add('float-' + q.num, 'warn', `${q.num} 号引脚悬空了`, '按键没按下时，这个引脚哪儿都没连着，读数会随环境乱跳。把 pinMode 改成 INPUT_PULLUP，按键另一头接 GND。', inst.id)
      }
    }
  }
  // 独立电源没有共地
  const b = sim.partsOf('battery')[0]
  if (b && mcu && sim.partsOf('nmos').length + sim.partsOf('npn').length + sim.partsOf('servo').length + sim.partsOf('stepper').length > 0 && net(b.inst.id + '.n') !== net(mcu.inst.id + '.GND.1')) add('gnd', 'warn', '电池和板子没有共地', '两个电源的 GND 要连在一起，控制信号才有共同的“零点”。加一根线，把电池负极接到板子的 GND。', b.inst.id)
  // 代码和接线的引脚对不上
  if (sim.mod && mcu) for (const [pin, line] of sim.mod.pinsUsed) {
    const q = sim.pins.get(pin)
    if (q && !q.net && q.mode !== 0 && !(pin === (sim.board === 'uno' ? 13 : 2)) && c.wires.length > 0) out.push({ id: 'unused-' + pin, level: 'info', title: `代码用了 ${pin} 号引脚，但没有接线`, text: '检查代码里的引脚号，和实际插线的位置是不是同一个。', line })
  }
  const rank = { danger: 0, warn: 1, info: 2 }
  const seen = new Set<string>()
  return out.filter(a => !seen.has(a.id) && seen.add(a.id)).sort((x, y) => rank[x.level] - rank[y.level])
}
