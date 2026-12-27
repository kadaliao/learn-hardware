// @ts-ignore 测试跑在 Node 里，项目本身不需要 Node 的类型
import { existsSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BASE_EDGES, NODE, NODES, PATH, REGIONS } from '../src/brain/graph'
import { AID, CASES, CASE_BY_ID } from '../src/content/clinic'
import { LABS, LAB_BY_ID } from '../src/content/labs'
import { LESSONS } from '../src/content/lessons'
import { FILMS } from '../src/video/films'
import { stateAt } from '../src/video/state'
import { tone } from '../src/video/tone'
import { SHELVES, VIDEO_META, VIDEOS } from '../src/video/meta'
import timing from '../src/video/timing.json'

const T = timing as Record<string, { at: number[]; end: number }>

describe('图谱', () => {
  it('每颗神经元都有课，课里的题答案有效', () => {
    for (const n of NODES) {
      const L = LESSONS[n.id]
      expect(L, n.id).toBeTruthy()
      expect(L.body.length, n.id).toBeGreaterThan(1)
      expect(L.quiz.length, n.id).toBe(3)
      for (const q of L.quiz) {
        expect(q.o.length, q.q).toBeGreaterThan(1)
        expect(q.a, q.q).toBeLessThan(q.o.length)
        expect(new Set(q.o).size, q.q).toBe(q.o.length)
      }
    }
    expect(Object.keys(LESSONS).filter(k => !NODE.has(k))).toEqual([])
  })
  it('连接两端、实验、病例、影片都存在', () => {
    for (const [a, b] of BASE_EDGES) expect(NODE.has(a) && NODE.has(b), a + '-' + b).toBe(true)
    for (const n of NODES) {
      expect(REGIONS.some(r => r.id === n.region), n.id).toBe(true)
      for (const l of n.labs) expect(LAB_BY_ID.has(l), n.id + ' → ' + l).toBe(true)
      for (const c of n.cases ?? []) expect(CASE_BY_ID.has(c), n.id + ' → ' + c).toBe(true)
      expect(VIDEO_META[n.video!]?.nodes, n.id + ' → ' + n.video).toContain(n.id)
    }
    expect([...PATH].sort()).toEqual(NODES.map(n => n.id).sort())
  })
  it('没有孤立的神经元，也没有找不到入口的实验和病例', () => {
    const touched = new Set(BASE_EDGES.flat())
    expect(NODES.filter(n => !touched.has(n.id)).map(n => n.id)).toEqual([])
    for (const l of LABS) for (const n of l.nodes) expect(NODE.has(n), l.id + ' → ' + n).toBe(true)
    for (const c of CASES) for (const n of c.nodes) expect(NODE.has(n), c.id + ' → ' + n).toBe(true)
    for (const a of AID) expect(a.steps.length, a.id).toBeGreaterThan(1)
  })
})

describe('影片', () => {
  it('每一部都在且只在一个分区里，登记和画面一一对应', () => {
    expect(new Set(VIDEOS.map(v => v.id)).size).toBe(VIDEOS.length)
    expect(Object.keys(FILMS).sort()).toEqual(VIDEOS.map(v => v.id).sort())
    for (const v of VIDEOS) expect(v.shelf ? SHELVES.some(s => s.id === v.shelf) : REGIONS.some(r => r.id === v.region), v.id).toBe(true)
    for (const s of SHELVES) expect(VIDEOS.some(v => v.shelf === s.id), s.id).toBe(true)
  })
  it('跟着做：章节从头排到尾，每次去工作台要做的步骤都存在，而且一次比一次多', () => {
    const L = VIDEOS.filter(v => v.shelf === 'build')
    expect(L.length).toBeGreaterThan(0)
    for (const v of L) {
      const f = FILMS[v.id], lab = LAB_BY_ID.get(v.lab!)!
      expect(lab, v.id).toBeTruthy()
      expect(f.chapters![0].i).toBe(0)
      f.chapters!.forEach((c, k) => { expect(c.i).toBeLessThan(f.beats.length); if (k) expect(c.i).toBeGreaterThan(f.chapters![k - 1].i) })
      const to = f.beats.flatMap(b => (b.stop?.kind === 'bench' ? [b.stop] : []))
      expect(to.length, v.id).toBeGreaterThan(1)
      to.forEach((b, k) => { expect(b.lab).toBe(v.lab); expect(b.to).toBeGreaterThan(k ? to[k - 1].to : 0) })
      expect(to[to.length - 1].to, v.id).toBeLessThanOrEqual(lab.steps.length)
    }
  })
  it.each(VIDEOS.map(v => v.id))('%s：跳到任何一处互动，都还没做、做得完，也跳得过去', id => {
    tone.muted = true
    const f = FILMS[id]
    f.beats.forEach(({ say, stop }, i) => {
      if (!stop || stop.kind === 'choice' || stop.kind === 'bench' || !stop.until) return
      const v = stateAt(f, i)
      expect(stop.until(v), '跳到这里就已经过关：' + say).toBe(false)
      if (stop.kind === 'tap') {
        expect(stop.until(stateAt(f, i + 1)), '点“跳过”也过不去：' + say).toBe(true)
        let can = ['millis', 'interrupt', 'state'].includes(id) // 这三部要等画面里的时机，在真实页面里播着查
        for (let n = 0; n < 6; n++) for (const t of stop.targets) if (!t.ok || t.ok(v)) { t.set?.(v); if (stop.until('z' in v ? { ...v, z: 9 } : v)) can = true } // z：点完以后画面自己数的时间
        expect(can, '怎么点都不过关：' + say).toBe(true)
      }
      if (stop.kind === 'play') {
        const { key, min, max, step } = stop.ctl
        let can = false
        for (let q = min; q <= max + 1e-9; q += step) if (stop.until({ ...v, [key]: q })) can = true
        expect(can, '怎么拖都不过关：' + say).toBe(true)
      }
    })
  })
  it.each(VIDEOS.map(v => [v.id, v] as const))('%s：有画面、有配音、时间对得上', (id, v) => {
    const f = FILMS[id], t = T[id]
    expect(f).toBeTruthy()
    expect(t.at.length).toBe(f.beats.length)
    expect(t.at[0]).toBeCloseTo(1, 3) // 封面停一秒
    for (let i = 1; i < t.at.length; i++) expect(t.at[i] - t.at[i - 1]).toBeGreaterThan(1.5)
    expect(t.end).toBeGreaterThan(t.at[t.at.length - 1] + 1.5)
    const mp3 = new URL('../public/audio/' + id + '.mp3', import.meta.url)
    expect(existsSync(mp3)).toBe(true)
    expect(statSync(mp3).size / 8000).toBeCloseTo(t.end, 0) // 64 kbps
    expect(f.beats.filter(b => b.stop).length).toBeGreaterThan(0)
    expect(f.poster.t, '封面串到下一段了').toBeLessThan((t.at[f.poster.i + 1] ?? t.end) - t.at[f.poster.i])
    for (const b of f.beats) {
      if (b.stop?.kind === 'choice') expect(b.stop.a).toBeLessThan(b.stop.o.length)
      if (b.stop?.kind === 'play') {
        const { key, min, max, step } = b.stop.ctl
        let can = false
        for (let q = min; q <= max + 1e-9; q += step) if (b.stop.until({ ...f.v, [key]: q })) can = true
        expect(can, b.say).toBe(true)
        expect(b.stop.until({ ...f.v }), '一开始就过关：' + b.say).toBe(false)
      }
      if (b.stop?.kind === 'tap') {
        expect(b.stop.until({ ...f.v }), '一开始就过关：' + b.say).toBe(false)
        expect(b.stop.until({ ...f.v, ...f.solved }), '点“跳过”也过不去：' + b.say).toBe(true)
        // 有些题做对以后要停一小会儿（v.z 计时）才算过。手快多点了几下，不能把计时清掉
        if (b.stop.kind === 'tap' && /v\.z\s*>/.test(String(b.stop.until))) for (const g of b.stop.targets) { const v = { ...f.v, ...f.solved }; if (g.ok && !g.ok(v)) continue; g.set?.(v); expect(b.stop.until!(v), `做对以后再点“${g.name}”，又过不去了：` + b.say).toBe(true) }
      }
    }
    for (const n of v.nodes) expect(NODE.has(n), n).toBe(true)
    const [, kind, to] = v.next.match(/^(lab|node|case|aid|clinic)-?(.*)$/)!
    expect(kind === 'lab' ? LAB_BY_ID.has(to) : kind === 'node' ? NODE.has(to) : kind === 'case' ? CASE_BY_ID.has(to) : kind === 'aid' ? AID.some(a => a.id === to) : v.next === 'clinic', v.next).toBe(true)
  })
})
