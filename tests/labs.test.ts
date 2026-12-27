import { describe, expect, it } from 'vitest'
import { LABS, allLinks } from '../src/content/labs'
import { nextWire } from '../src/engine/autowire'
import type { Circuit } from '../src/engine/types'
import { autowire, clashes, matchCircuit, Player, targetOf } from './play'

const clone = (x: any) => JSON.parse(JSON.stringify(x))
const shard = Number((globalThis as any).process.env.SHARD ?? -1)
describe.each(LABS.filter((_, i) => shard < 0 || i % 4 === shard).map(l => [l.id, l] as const))('实验 %s', (_, lab) => {
  const links = allLinks(lab)
  it('参考接线成立、孔位不冲突、逐步提示能把线接完', () => {
    const c = autowire(clone(lab.parts), links)
    const m = matchCircuit(c, targetOf(lab.parts, links))
    expect(links.filter((_, i) => !m.ok[i])).toEqual([])
    expect(clashes(c)).toEqual([])
    // 用界面上“帮我接”同样的路径，从零一步步接
    let u: Circuit = { parts: clone(lab.parts), wires: [] }
    const t = targetOf(lab.parts, links)
    for (let k = 0; k < 60; k++) {
      const mm = matchCircuit(u, t), i = mm.ok.indexOf(false)
      if (i < 0) break
      const w = nextWire(u, t, links[i], mm)
      expect(w, '没有可用的下一根线：' + links[i].join(' – ')).toBeTruthy()
      u = { ...u, wires: [...u.wires, { id: 'h' + k, ...w!, color: '#fff' }] }
    }
    expect(matchCircuit(u, t).ok.every(Boolean)).toBe(true)
    expect(clashes(u)).toEqual([])
  })
  it('每一步都能完成', async () => {
    const p = new Player(autowire(clone(lab.parts), links), lab.code)
    for (const s of lab.steps) {
      if (s.t !== 'check') { if (s.t === 'ask') expect(s.options[s.a]).toBeTruthy(); continue }
      p.mem = {}
      let ok = false
      for (const a of s.auto ?? []) ok = (await p.act(a, s.answer, s.check)) || ok
      if (!ok) ok = await p.run(s.auto ? 400 : 5200, s.check)
      expect(ok, `步骤“${s.title}”没有通过；serial=${p.sim.serialOut.slice(-160)} alerts=${[...p.sim.alerts.values()].map(a => a.title)}`).toBe(true)
      const bad = [...p.sim.alerts.values()].filter(a => a.level === 'danger')
      expect(bad.map(a => a.title)).toEqual([])
    }
    if (lab.id !== 'esp-hello' && lab.id !== 'wifi') expect([...p.sim.alerts.values()].filter(a => a.level === 'warn').map(a => a.title + a.text)).toEqual([])
  })
})
