import type { Film, Stop, V } from './types'

/** 这一处互动会用到哪些变量 */
function keysOf(f: Film, s: Stop): string[] {
  if (s.kind === 'choice' || s.kind === 'bench') return []
  const own = s.kind === 'play' ? [s.ctl.key] : s.kind === 'hold' ? [s.key] : [], full = { ...f.v, ...f.solved }
  // 把某个变量退回开头的样子，互动就不成立了，说明它归这一处管
  if (s.until?.(full)) for (const k of Object.keys(full)) if (full[k] !== f.v[k] && !s.until({ ...full, [k]: f.v[k] })) own.push(k)
  return [...own, ...((s.kind !== 'play' && s.own) || [])]
}

/** 直接跳到第 i 段时的状态：前面的互动都当作做好了，从这一段起的还留着给人做 */
export function stateAt(f: Film, i: number): V {
  const v = { ...f.v }
  if (!f.beats.some((b, k) => k < i && b.stop && b.stop.kind !== 'choice' && b.stop.kind !== 'bench')) return v
  const later = new Set(f.beats.slice(i).flatMap(b => (b.stop ? keysOf(f, b.stop) : [])))
  for (const [k, q] of Object.entries(f.solved ?? {})) if (!later.has(k)) v[k] = q
  return v
}
