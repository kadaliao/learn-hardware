import { useSyncExternalStore } from 'react'
import { BASE_EDGES, edgeKey, NODES, PATH } from './graph'

type NodeP = { xp: number; last: number; reps: number }
type EdgeP = { s: number; last: number }
export type Save = { v: 1; nodes: Record<string, NodeP>; edges: Record<string, EdgeP>; done: Record<string, number>; days: string[]; steps: Record<string, number[]>; code: Record<string, string>; seen: boolean; review: Record<string, { due: number; iv: number }> }
const KEY = 'synapse-workshop-v1'
const fresh = (): Save => ({ v: 1, nodes: {}, edges: {}, done: {}, days: [], steps: {}, code: {}, seen: false, review: {} })
const DAY = 864e5
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

export type Growth = { nodes: string[]; edges: { key: string; add: number }[]; total: number; why: string; at: number }

class Progress {
  s: Save = fresh()
  ver = 0
  growth: Growth | null = null
  private subs = new Set<() => void>()
  constructor() { try { const t = localStorage.getItem(KEY); if (t) this.s = { ...fresh(), ...JSON.parse(t) } } catch { /* 浏览器禁用了存储，就只在本次有效 */ } }
  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f) } }
  snapshot = () => this.ver
  private t = 0
  save() { this.ver++; this.subs.forEach(f => f()); clearTimeout(this.t); this.t = setTimeout(() => this.flush(), 250) as unknown as number }
  flush() { try { localStorage.setItem(KEY, JSON.stringify(this.s)) } catch { /* 同上 */ } }

  /**
   * 一起放电的神经元会连在一起。
   * 同一次练习用到的概念，两两之间长出突触；原本没有联系的，也会长出新的连接。
   */
  fire(ids: string[], power: number, why: string) {
    ids = [...new Set(ids)].filter(i => NODES.some(n => n.id === i))
    const now = Date.now()
    for (const id of ids) { const n = this.s.nodes[id] ?? { xp: 0, last: 0, reps: 0 }; this.s.nodes[id] = { xp: n.xp + power, last: now, reps: n.reps + (now - n.last > DAY / 3 ? 1 : 0) } }
    const add: Growth['edges'] = []
    const bump = (a: string, b: string, k: number) => { const key = edgeKey(a, b), e = this.s.edges[key] ?? { s: 0, last: 0 }; const inc = Math.max(1, Math.round(k)); this.s.edges[key] = { s: e.s + inc, last: now }; add.push({ key, add: inc }) }
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) bump(ids[i], ids[j], power * 0.6)
    // 单独练一个概念，也会巩固它和已学邻居之间的联系
    if (ids.length === 1) for (const [a, b] of BASE_EDGES) { const o = a === ids[0] ? b : b === ids[0] ? a : null; if (o && this.s.nodes[o]) bump(ids[0], o, power * 0.35) }
    const d = today()
    if (!this.s.days.includes(d)) this.s.days.push(d)
    this.growth = { nodes: ids, edges: add, total: add.reduce((s, e) => s + e.add, 0), why, at: now }
    this.save()
    return this.growth
  }
  complete(id: string, nodes: string[], power: number, why: string): Growth | null {
    if (this.s.done[id]) { this.fire(nodes, Math.max(1, Math.round(power / 3)), why); return this.growth }
    this.s.done[id] = Date.now()
    return this.fire(nodes, power, why)
  }
  isDone(id: string) { return !!this.s.done[id] }

  /** 0–1 的掌握度，练得越多长得越满 */
  mastery(id: string) { const n = this.s.nodes[id]; return n ? 1 - Math.exp(-n.xp / 14) : 0 }
  /** 记忆强度：久不练习会变淡，练的次数越多淡得越慢 */
  fresh(id: string) { const n = this.s.nodes[id]; if (!n) return 0; const days = (Date.now() - n.last) / DAY; return Math.exp(-days / (2.5 * Math.pow(1.9, Math.min(8, n.reps)))) }
  edge(key: string) { return this.s.edges[key]?.s ?? 0 }
  synapses() { let t = 0; for (const e of Object.values(this.s.edges)) t += e.s; return t }
  lit() { return Object.keys(this.s.nodes).length }
  /** 该复习的：学过、但已经变淡的 */
  due() { return Object.keys(this.s.nodes).filter(id => this.fresh(id) < 0.62).sort((a, b) => this.fresh(a) - this.fresh(b)) }
  next() { return PATH.find(id => this.mastery(id) < 0.3) ?? PATH[0] }
  streak() { const set = new Set(this.s.days); let n = 0; const d = new Date(); const f = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; if (!set.has(f(d))) d.setDate(d.getDate() - 1); while (set.has(f(d))) { n++; d.setDate(d.getDate() - 1) } return n }

  stepsDone(lab: string) { return new Set(this.s.steps[lab] ?? []) }
  markStep(lab: string, i: number) { const s = this.stepsDone(lab); if (s.has(i)) return; s.add(i); this.s.steps[lab] = [...s]; this.save() }
  resetSteps(lab: string) { delete this.s.steps[lab]; this.save() }
  saveCode(lab: string, code: string | null) { if (code === null) delete this.s.code[lab]; else this.s.code[lab] = code; clearTimeout(this.t); this.t = setTimeout(() => this.flush(), 400) as unknown as number }

  export() { return JSON.stringify(this.s) }
  import(t: string): boolean { try { const o = JSON.parse(t); if (o?.v !== 1 || !o.nodes || typeof o.nodes !== 'object' || !o.edges || typeof o.edges !== 'object') return false; this.s = { ...fresh(), ...o }; this.save(); return true } catch { return false } }
  /** 收下别的标签页写入的记录，不再写回，免得两页来回触发 */
  adopt(t: string) { try { this.s = { ...fresh(), ...JSON.parse(t) }; this.ver++; this.subs.forEach(f => f()) } catch { /* 不认识的内容就忽略 */ } }
  reset() { this.s = { ...fresh(), seen: true }; this.save() }
}
export const progress = new Progress()
if (typeof addEventListener === 'function') addEventListener('pagehide', () => progress.flush())
// 同时开着两个标签页时，以最后写入的为准，另一页跟着更新
if (typeof addEventListener === 'function') addEventListener('storage', e => { if (e.key === KEY && e.newValue) progress.adopt(e.newValue) })
export function useProgress() { useSyncExternalStore(progress.subscribe, progress.snapshot); return progress }
