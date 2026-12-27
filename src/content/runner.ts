import type { LabStore } from '../lab/store'
import type { Ctx } from './types'
import type { Sim } from '../engine/sim'
import type { Circuit } from '../engine/types'

export function makeCtx(sim: Sim, circuit: Circuit, code: string, placed: Record<string, string>, mem: Record<string, any>, meter: Ctx['meter'], scope: (string | null)[]): Ctx {
  const id = (r: string) => placed[r] ?? r
  return {
    sim, circuit, code, id, mem, meter, scope,
    st: r => sim.part(id(r))?.st ?? {},
    prop: (r, k) => sim.part(id(r))?.inst.props[k],
    period: r => { const f = sim.part(id(r))?.st.flips as number[] | undefined; if (!f || f.length < 4) return 0; const n = f.length; if (sim.time - f[n - 1] > 3) return 0; const a = f[n - 1] - f[n - 3], b = f[n - 2] - f[n - 4]; return Math.max(a, b) },
    get serial() { return sim.serialOut },
  }
}
export const ctxOf = (L: LabStore, placed: Record<string, string>, mem: Record<string, any>): Ctx | null => (L.sim ? makeCtx(L.sim, L.circuit, L.codeRun ?? '', placed, mem, L.meter, L.scope.ch) : null)
