import type { Solver } from './circuit'
import type { Sim } from './sim'

export type Inst = {
  id: string
  type: string
  x: number
  y: number
  /** 软脚元件（电阻、LED……）的两只脚：[ax, ay, bx, by] */
  ends?: [number, number, number, number]
  props: Record<string, any>
}
export type Wire = { id: string; a: string; b: string; color: string }
export type Circuit = { parts: Inst[]; wires: Wire[] }

export type PinDef = { id: string; label: string; x: number; y: number; hint?: string }

export type PartState = Record<string, any> & { burned?: boolean; i?: number; iAvg?: number }

export type BuildCtx = {
  s: Solver
  n: (pin: string) => number
  inst: Inst
  st: PartState
  sim: Sim
}

export type PropDef =
  | { key: string; label: string; kind: 'range'; min: number; max: number; step: number; unit: string; live?: boolean; log?: boolean }
  | { key: string; label: string; kind: 'choice'; options: { v: any; label: string }[]; live?: boolean }
  /** 点一下就发生一次的事，例如拍手 */
  | { key: string; label: string; kind: 'act' }

export type PartDef = {
  type: string
  name: string
  /** 一句话说明，元件盒里显示 */
  what: string
  kind: 'flex' | 'grid' | 'module' | 'mcu'
  pins: PinDef[]
  w: number
  h: number
  /** flex 元件从盒子里拿出来时两脚的默认跨度 */
  span?: [number, number]
  defaults: Record<string, any>
  props?: PropDef[]
  group: '基础' | '控制' | '传感' | '输出' | '供电' | '主板'
  build?: (c: BuildCtx) => void
  /** 有储能（电容/马达），求解结果不能缓存 */
  dynamic?: boolean
}
