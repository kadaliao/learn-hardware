import { describe, expect, it } from 'vitest'
import { CASES } from '../src/content/clinic'
import { autowire, clashes, matchCircuit, Player, targetOf } from './play'
const clone = (x: any) => JSON.parse(JSON.stringify(x))
const shard = Number((globalThis as any).process.env.SHARD ?? -1)
describe.each(CASES.filter((_, i) => shard < 0 || i % 3 === shard).map(c => [c.id, c] as const))('病例 %s', (_, k) => {
  const play = async (fix: boolean) => {
    const parts = clone(fix && k.fix.parts ? k.fix.parts : k.parts), links = (fix && k.fix.links) || k.links
    const c = autowire(parts, links)
    expect(clashes(c)).toEqual([])
    expect(matchCircuit(c, targetOf(parts, links)).ok.every(Boolean)).toBe(true)
    const p = new Player(c, (fix && k.fix.code) || k.code)
    p.sim.monitorBaud = (fix ? k.fix.monitor : undefined) ?? k.monitor ?? 0
    let ok = false
    for (const a of k.auto ?? []) ok = (await p.act(a, undefined, k.fixed)) || ok
    if (!ok) ok = await p.run(k.auto ? 100 : 5000, k.fixed)
    return { ok, p }
  }
  it('一开始确实是坏的', async () => { const { ok } = await play(false); expect(ok).toBe(false) })
  it('按答案修好以后就好了', async () => { const { ok, p } = await play(true); expect(ok, p.sim.serialOut.slice(-200) + [...p.sim.alerts.values()].map(a => a.title)).toBe(true); expect([...p.sim.alerts.values()].filter(a => a.level === 'danger').map(a => a.title)).toEqual([]) })
})
