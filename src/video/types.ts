export type Ctl = { key: string; label: string; min: number; max: number; step: number; show: (v: number) => string }
export type Stop =
  | { kind: 'choice'; o: string[]; a: number; no?: string }
  | { kind: 'play'; ctl: Ctl; until: (v: V) => boolean; hint: string }
  | { kind: 'tap'; targets: { x: number; y: number; r: number; name: string; set?: (v: V) => void; ok?: (v: V) => boolean }[]; until: (v: V) => boolean; hint: string; no?: string; need?: number }
  | { kind: 'hold'; key: string; label: string; hint: string; until?: (v: V) => boolean }
export type Beat = { say: string; stop?: Stop }
/** v：观众能改的变量；m：画面自己的记忆 */
export type V = Record<string, number>
export type S = {
  i: number; t: number; d: number; T: number; dt: number; v: V; m: Record<string, any>; poster: boolean
  /** 第 i 段开始后，经过 delay 秒，用 dur 秒从 0 变到 1 */
  on: (i: number, delay?: number, dur?: number) => number
  /** 只在第 a 到 b 段之间为 1 */
  during: (a: number, b: number) => number
}
/** solved：跳过互动时，画面该处于的“做完了”的状态 */
export type Film = { id: string; bg: string; v: V; solved?: V; beats: Beat[]; poster: { i: number; t: number; v?: V }; draw: (x: CanvasRenderingContext2D, s: S) => void }
