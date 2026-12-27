/** 跟着片子做：记住是从哪部片子的哪一段去的工作台，做完好接着看 */
export type Follow = { film: string; beat: number; lab: string; to: number; name: string }
const KEY = 'synapse-follow'
let cur: Follow | null = null
try { cur = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') } catch { /* 存不了就只在本页有效 */ }

export const follow = {
  get: () => cur,
  set(f: Follow | null) {
    cur = f
    try { if (f) sessionStorage.setItem(KEY, JSON.stringify(f)); else sessionStorage.removeItem(KEY) } catch { /* 同上 */ }
  },
}
/** 这一章要做的前 to 步都做完了没有 */
export const stepsReady = (done: Set<number>, to: number) => { for (let i = 0; i < to; i++) if (!done.has(i)) return false; return true }
