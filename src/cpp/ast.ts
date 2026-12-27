export type T =
  | { k: 'int'; bits: 8 | 16 | 32 | 64; s: boolean; ch?: boolean }
  | { k: 'bool' } | { k: 'float' } | { k: 'double' } | { k: 'void' }
  | { k: 'str' } | { k: 'cstr' }
  | { k: 'arr'; of: T; n: number }
  | { k: 'ptr'; of: T }
  | { k: 'struct'; name: string }
  | { k: 'obj'; cls: string }
  | { k: 'fn' } | { k: 'any' } | { k: 'auto' } | { k: 'init' }

export type E =
  | { t: 'num'; v: number; ty: T; line: number }
  | { t: 'str'; v: string; line: number }
  | { t: 'id'; n: string; line: number }
  | { t: 'bin'; op: string; l: E; r: E; line: number }
  | { t: 'un'; op: string; e: E; line: number }
  | { t: 'post'; op: string; e: E; line: number }
  | { t: 'asg'; op: string; l: E; r: E; line: number }
  | { t: 'cond'; c: E; a: E; b: E; line: number }
  | { t: 'call'; f: E; args: E[]; line: number }
  | { t: 'mem'; o: E; n: string; arrow: boolean; targ?: T; line: number }
  | { t: 'idx'; o: E; i: E; line: number }
  | { t: 'cast'; ty: T; e: E; line: number }
  | { t: 'ctor'; ty: T; args: E[]; line: number }
  | { t: 'init'; items: E[]; line: number }
  | { t: 'lam'; params: Param[]; body: S; line: number }
  | { t: 'sizeof'; ty?: T; e?: E; line: number }

export type Param = { name: string; ty: T; ref: boolean; def?: E }
export type VarDecl = { name: string; ty: T; dims: (E | null)[]; ref: boolean; init?: E; ctor?: E[]; line: number; isStatic: boolean; isConst: boolean; rtc: boolean }

export type S =
  | { t: 'expr'; e: E; line: number }
  | { t: 'decl'; vars: VarDecl[]; line: number }
  | { t: 'block'; body: S[]; line: number; end: number }
  | { t: 'if'; c: E; a: S; b?: S; line: number }
  | { t: 'while'; c: E; body: S; line: number }
  | { t: 'do'; c: E; body: S; line: number }
  | { t: 'for'; init?: S; c?: E; step?: E; body: S; line: number }
  | { t: 'forin'; v: VarDecl; e: E; body: S; line: number }
  | { t: 'switch'; e: E; cases: { v: E | null; body: S[]; line: number }[]; line: number }
  | { t: 'break' | 'continue' | 'empty'; line: number }
  | { t: 'return'; e?: E; line: number }

export type FnDecl = { name: string; ret: T; params: Param[]; body: S | null; line: number; inits?: { f: string; e: E }[]; self?: string }
export type StructDecl = { name: string; fields: VarDecl[]; methods: FnDecl[]; ctors: FnDecl[]; line: number }
export type Program = {
  fns: FnDecl[]; vars: VarDecl[]; structs: StructDecl[]; consts: Map<string, number>
  includes: { name: string; line: number }[]
}
export const INT = (bits: 8 | 16 | 32 | 64, s: boolean, ch = false): T => ({ k: 'int', bits, s, ch })
