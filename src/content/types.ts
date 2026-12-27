import type { Link } from '../engine/match'
import type { Sim } from '../engine/sim'
import type { Circuit, Inst, PartState } from '../engine/types'

export type Ctx = {
  sim: Sim; code: string; circuit: Circuit
  id: (role: string) => string
  st: (role: string) => PartState
  prop: (role: string, key: string) => any
  /** LED 最近的闪烁周期（秒），不闪返回 0 */
  period: (role: string) => number
  serial: string
  mem: Record<string, any>
  meter: { on: boolean; mode: string; red: string | null; black: string | null; value: number }
  scope: (string | null)[]
}
export type Act =
  | ['prop', string, string, any] | ['press', string, number] | ['wait', number] | ['code', string] | ['phone', string]
  | ['scope', string] | ['meter', string, string, string] | ['mqtt', string, string] | ['flip', string] | ['send', string] | ['sub', string, string]
export type Step = { title: string; text: string } & (
  | { t: 'place'; ids: string[] }
  | { t: 'wire'; links: Link[] }
  | { t: 'check'; check: (x: Ctx) => boolean; auto?: Act[]; tab?: string; answer?: string }
  | { t: 'ask'; options: string[]; a: number; why: string }
)
export type Lab = {
  id: string; title: string; blurb: string; nodes: string[]; board: 'uno' | 'esp32' | null; min: number
  parts: Inst[]; code: string | null; steps: Step[]
  /** 搬到现实时要注意的事 */
  real: string[]
  libs?: string[]
  world?: { soil?: boolean }
}
export type Case = {
  id: string; title: string; symptom: string; nodes: string[]; board: 'uno' | 'esp32' | null
  parts: Inst[]; links: Link[]; extra?: { a: string; b: string }[]; code: string | null
  fixed: (x: Ctx) => boolean; hold: number
  clues: string[]; answer: string; lesson: string
  fix: { links?: Link[]; parts?: Inst[]; code?: string; monitor?: number }
  monitor?: number; tab?: string; auto?: Act[]
}
