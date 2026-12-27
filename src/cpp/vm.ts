import type { T } from './ast'

/* —— 指令 —— */
export const OP = {
  CONST: 0, LDL: 1, STL: 2, LDG: 3, STG: 4, LDX: 5, STX: 6, STXK: 7, LDF: 8, STF: 9, STFK: 10,
  PTRL: 11, PTRG: 12, PTRX: 13, PTRF: 14, LDP: 15, STP: 16, STPK: 17, DUP: 18, DUP2: 19, POP: 20,
  ADD: 21, SUB: 22, MUL: 23, IMUL: 24, DIV: 25, IDIV: 26, IMOD: 27, NEG: 28, NOT: 29, BNOT: 30,
  AND: 31, OR: 32, XOR: 33, SHL: 34, SHR: 35, LT: 36, LE: 37, GT: 38, GE: 39, EQ: 40, NE: 41,
  WRAP: 42, WRAP2: 43, ANY: 44, TOSTR: 45, TOSTR2: 46, JMP: 47, JZ: 48, JNZ: 49, CALL: 50, CALLV: 51, RET: 52,
  HOST: 53, METH: 54, COPY: 55, LINE: 56, INC: 57, JIDX: 58, LEN: 59, LAM: 60, LDO: 61, STO: 62, PTRO: 63, PADD: 64, NEWARR: 65, LOOPEND: 66, TOARR: 67,
  BOOL: 68, NEWCOPY: 69,
} as const

/* —— 类型码 —— */
export const TC = { any: 0, bool: 1, i8: 2, u8: 3, i16: 4, u16: 5, i32: 6, u32: 7, i64: 8, u64: 9, f32: 10, f64: 11, str: 12, char: 13, obj: 14, ptr: 15 } as const
export function tcOf(t: T): number {
  switch (t.k) {
    case 'bool': return TC.bool
    case 'int': return t.ch ? TC.char : t.bits === 8 ? (t.s ? TC.i8 : TC.u8) : t.bits === 16 ? (t.s ? TC.i16 : TC.u16) : t.bits === 32 ? (t.s ? TC.i32 : TC.u32) : t.s ? TC.i64 : TC.u64
    case 'float': return TC.f32
    case 'double': return TC.f64
    case 'str': case 'cstr': return TC.str
    case 'arr': case 'ptr': return (t.of.k === 'int' && t.of.ch) ? TC.str : TC.ptr
    case 'obj': return TC.obj
    default: return TC.any
  }
}

export function wrap(v: number, c: number): number {
  if (typeof v !== 'number') v = typeof v === 'boolean' ? +v : v == null ? 0 : (v as any) instanceof JsonRef ? Number((v as any).get()) || 0 : typeof v === 'object' ? 1 : Number(v) || 0
  switch (c) {
    case 1: return v ? 1 : 0
    case 2: case 13: return (Math.trunc(v) << 24) >> 24
    case 3: return Math.trunc(v) & 255
    case 4: return (Math.trunc(v) << 16) >> 16
    case 5: return Math.trunc(v) & 65535
    case 6: return Math.trunc(v) | 0
    case 7: return Math.trunc(v) >>> 0
    case 8: return Math.trunc(v)
    case 9: return v < 0 ? Math.trunc(v) + 18446744073709551616 : Math.trunc(v)
    case 10: return Math.fround(v)
    default: return v
  }
}

export class Ptr { constructor(public a: any[], public i: number) {} }
export class JsonRef {
  constructor(public o: any, public key: string | number | null) {}
  get(): any { const b = this.o instanceof JsonRef ? this.o.get() : this.o.json ?? this.o; return this.key === null ? b : b?.[this.key] }
  set(v: any) {
    if (v instanceof JsonRef) v = v.get()
    if (this.o instanceof JsonRef) { let b = this.o.get(); if (b == null || typeof b !== 'object') { b = typeof this.key === 'number' ? [] : {}; this.o.set(b) } b[this.key!] = v }
    else { const h = 'json' in this.o ? this.o : null; if (h) { if (h.json == null || typeof h.json !== 'object') h.json = typeof this.key === 'number' ? [] : {}; h.json[this.key!] = v } else this.o[this.key!] = v }
  }
  toString() { const v = this.get(); return v === undefined || v === null ? 'null' : typeof v === 'object' ? JSON.stringify(v) : String(v) }
}
export type FnRef = { fn: number; outer?: any[] }

export function cstr(v: any): string {
  if (typeof v === 'string') return v
  if (v == null || v === 0) return ''
  if (Array.isArray(v)) { let s = ''; for (const c of v) { if (!c) break; s += String.fromCharCode(c < 0 ? c + 256 : c) } return s }
  if (v instanceof Ptr) { let s = ''; for (let i = v.i; i < v.a.length; i++) { const c = v.a[i]; if (!c) break; s += String.fromCharCode(c < 0 ? c + 256 : c) } return s }
  return String(v)
}
export function toStr(v: any, c: number, digits = 2): string {
  if (v instanceof JsonRef) { const x = v.get(); return typeof x === 'number' ? (Number.isInteger(x) ? String(x) : String(+x.toFixed(6))) : v.toString() }
  switch (c) {
    case 1: return v ? '1' : '0'
    case 13: return String.fromCharCode(v < 0 ? v + 256 : v)
    case 10: case 11: return Number.isNaN(v) ? 'nan' : !Number.isFinite(v) ? (v < 0 ? '-inf' : 'inf') : Number(v).toFixed(digits)
    case 12: return cstr(v)
    default: return v == null ? '' : typeof v === 'number' ? (Number.isInteger(v) ? String(v) : v.toFixed(2)) : cstr(v)
  }
}

export type HostFn = (vm: VM, a: any[], ty: number[]) => any
export type MethFn = (vm: VM, self: any, a: any[], ty: number[]) => any
export type Fn = { name: string; code: number[]; np: number; line: number; nl: number }
export type GlobalVar = { name: string; ty: T; slot: number; rtc: boolean; isConst: boolean; line: number }
export type Module = { fns: Fn[]; K: any[]; globals: GlobalVar[]; init: number; setup: number; loop: number; warnings: { line: number; title: string; text: string }[]; includes: string[]; pinsUsed: Map<number, number> }

type Frame = { fn: Fn; code: number[]; pc: number; L: any[]; outer: any[] | null; discard: boolean; isrWake?: number }
export type Thread = { name: string; t: number; wake: number; S: any[]; sp: number; frames: Frame[]; core: number; done: boolean; line: number; suspended: boolean }

export const deepCopy = (v: any): any => (Array.isArray(v) ? v.map(deepCopy) : v)
const RETRY = Symbol('retry')

export class RuntimeStop extends Error {}

export class VM {
  G: any[] = []
  threads: Thread[] = []
  th!: Thread
  /** 虚拟时间，微秒 */
  boot = 0
  opCost: number
  halted: string | null = null
  breakOnLine = false
  broke = false
  loops = 0
  private stopSlice = false
  private lastLine = -1
  hints = new Map<string, { line: number; title: string; text: string }>()
  ops = 0

  constructor(public mod: Module, public hal: any, public bits: 16 | 32, startT: number) {
    this.opCost = bits === 16 ? 0.35 : 0.2
    this.boot = startT
    this.G = new Array(mod.globals.length).fill(0)
    const main = this.spawn('main', mod.setup, [], 1, startT)
    // 先跑全局初始化，再 setup()，然后无限 loop()
    main.frames[0].pc = 0
    this.pushFrame(main, { fn: mod.init }, [], true)
  }

  get now() { return this.th ? this.th.t : this.boot }
  get line() { return this.threads[0]?.line ?? 0 }

  spawn(name: string, fn: number, args: any[], core: number, t: number): Thread {
    const th: Thread = { name, t, wake: 0, S: [], sp: 0, frames: [], core, done: false, line: 0, suspended: false }
    this.threads.push(th)
    this.pushFrame(th, { fn }, args, true)
    return th
  }

  pushFrame(th: Thread, f: FnRef, args: any[], discard = false, isr = false) {
    const fn = this.mod.fns[f.fn]
    if (th.frames.length > (this.bits === 16 ? 90 : 400)) {
      this.stop('内存耗尽：函数一层套一层地调用，停不下来', '检查有没有函数在里面又调用了自己（递归），或者互相调用。')
      return
    }
    const L = new Array(fn.nl).fill(0)
    for (let i = 0; i < args.length && i < fn.np; i++) L[i] = args[i]
    const fr: Frame = { fn, code: fn.code, pc: 0, L, outer: f.outer ?? null, discard }
    if (isr) { fr.isrWake = th.wake; th.wake = 0 }
    th.frames.push(fr)
  }

  /** 中断：插队执行，结束后恢复原来的等待 */
  interrupt(f: FnRef, t: number) {
    const th = this.threads[0]
    if (!th || th.done || th.frames.filter(x => x.isrWake !== undefined).length > 2) return
    if (th.t < t) th.t = t
    this.pushFrame(th, f, [], true, true)
  }

  sleep(us: number) { this.th.wake = Math.max(this.th.wake, this.th.t) + Math.max(us, 0); this.stopSlice = true }
  charge(us: number) { this.th.t += us }
  /** 条件未满足：过 us 微秒后重新执行同一条指令 */
  retry(us: number) { this.sleep(us); return RETRY }
  invoke(f: FnRef, args: any[]) { if (f && typeof f === 'object') this.pushFrame(this.th, f, args, true) }

  hint(key: string, title: string, text: string, line = this.th?.line ?? 0) {
    if (!this.hints.has(key)) this.hints.set(key, { line, title, text })
  }
  stop(title: string, text: string) {
    this.halted = title
    this.stopSlice = true
    this.hint('halt', title, text)
  }

  run(until: number) {
    if (this.halted || this.broke) return
    for (let i = 0; i < this.threads.length; i++) {
      const th = this.threads[i]
      if (th.done || th.suspended) { if (th.t < until) th.t = until; continue }
      this.th = th
      while (th.t < until && !th.done && !this.halted && !th.suspended) {
        if (th.wake > th.t) {
          if (th.wake >= until) { th.t = until; break }
          th.t = th.wake
        }
        this.exec(th, until)
        if (this.broke) return
      }
    }
    for (let i = this.threads.length - 1; i > 0; i--) if (this.threads[i].done) this.threads.splice(i, 1)
  }

  private exec(th: Thread, until: number) {
    const K = this.mod.K, G = this.G, S = th.S, cost = this.opCost
    let fr = th.frames[th.frames.length - 1]
    if (!fr) { th.done = true; return }
    let code = fr.code, pc = fr.pc, L = fr.L, sp = th.sp, n = 0
    this.stopSlice = false
    const budget = until - th.t
    let a: any, b: any, c: any
    try {
      while (true) {
        n++
        if (n * cost > budget) break
        const at = pc
        switch (code[pc++]) {
          case 0: S[sp++] = K[code[pc++]]; break
          case 1: S[sp++] = L[code[pc++]]; break
          case 2: L[code[pc++]] = S[--sp]; break
          case 3: S[sp++] = G[code[pc++]]; break
          case 4: G[code[pc++]] = S[--sp]; break
          case 5: b = S[--sp]; a = S[--sp]; S[sp++] = this.index(a, b); break
          case 6: c = S[--sp]; b = S[--sp]; a = S[--sp]; this.setIndex(a, b, c); break
          case 7: c = S[--sp]; b = S[--sp]; a = S[--sp]; this.setIndex(a, b, c); S[sp++] = c; break
          case 8: a = S[--sp]; S[sp++] = this.obj(a)[code[pc++]]; break
          case 9: c = S[--sp]; a = S[--sp]; this.obj(a)[code[pc++]] = c; break
          case 10: c = S[--sp]; a = S[--sp]; this.obj(a)[code[pc++]] = c; S[sp++] = c; break
          case 11: S[sp++] = new Ptr(L, code[pc++]); break
          case 12: S[sp++] = new Ptr(G, code[pc++]); break
          case 13: b = S[--sp]; a = S[--sp]; S[sp++] = a instanceof Ptr ? new Ptr(a.a, a.i + b) : a instanceof JsonRef ? new JsonRef(a, b) : new Ptr(a, b); break
          case 14: a = S[--sp]; S[sp++] = new Ptr(this.obj(a), code[pc++]); break
          case 15: a = S[--sp]; S[sp++] = a instanceof Ptr ? a.a[a.i] : a instanceof JsonRef ? a : Array.isArray(a) ? a[0] : typeof a === 'string' ? a.charCodeAt(0) || 0 : this.nullptr(); break
          case 16: c = S[--sp]; a = S[--sp]; this.setPtr(a, c); break
          case 17: c = S[--sp]; a = S[--sp]; this.setPtr(a, c); S[sp++] = c; break
          case 18: S[sp] = S[sp - 1]; sp++; break
          case 19: S[sp] = S[sp - 2]; S[sp + 1] = S[sp - 1]; sp += 2; break
          case 20: sp--; break
          case 21: b = S[--sp]; S[sp - 1] += b; break
          case 22: b = S[--sp]; S[sp - 1] -= b; break
          case 23: b = S[--sp]; S[sp - 1] *= b; break
          case 24: b = S[--sp]; S[sp - 1] = Math.imul(S[sp - 1], b); break
          case 25: b = S[--sp]; S[sp - 1] /= b; break
          case 26: case 27:
            b = S[--sp]
            if (b === 0) { this.hint('div0', '除以了 0', '整数除以 0 在单片机上会得到乱码，ESP32 会直接重启。除之前先判断分母是不是 0。'); S[sp - 1] = -1 }
            else S[sp - 1] = code[at] === 26 ? Math.trunc(S[sp - 1] / b) : S[sp - 1] % b
            break
          case 28: S[sp - 1] = -S[sp - 1]; break
          case 29: a = S[sp - 1]; S[sp - 1] = (a instanceof JsonRef ? a.get() : a) ? 0 : 1; break
          case 30: S[sp - 1] = ~S[sp - 1]; break
          case 31: b = S[--sp]; S[sp - 1] &= b; break
          case 32: b = S[--sp]; S[sp - 1] |= b; break
          case 33: b = S[--sp]; S[sp - 1] ^= b; break
          case 34: b = S[--sp]; S[sp - 1] = S[sp - 1] * Math.pow(2, b); break
          case 35: b = S[--sp]; S[sp - 1] = Math.floor(S[sp - 1] / Math.pow(2, b)); break
          case 36: b = S[--sp]; S[sp - 1] = S[sp - 1] < b ? 1 : 0; break
          case 37: b = S[--sp]; S[sp - 1] = S[sp - 1] <= b ? 1 : 0; break
          case 38: b = S[--sp]; S[sp - 1] = S[sp - 1] > b ? 1 : 0; break
          case 39: b = S[--sp]; S[sp - 1] = S[sp - 1] >= b ? 1 : 0; break
          case 40: b = S[--sp]; S[sp - 1] = this.eq(S[sp - 1], b) ? 1 : 0; break
          case 41: b = S[--sp]; S[sp - 1] = this.eq(S[sp - 1], b) ? 0 : 1; break
          case 42: case 43: {
            const tc = code[pc++], k = code[at] === 42 ? sp - 1 : sp - 2
            a = S[k]
            c = wrap(a, tc)
            if (c !== a && tc === 4 && typeof a === 'number' && Math.abs(a) > 32768 && Number.isInteger(a)) this.hint('ovf' + th.line, '整数装不下了', `在 UNO 上 int 只能装 -32768 到 32767，算出来的 ${a} 溢出后变成了 ${c}。改用 long 或 unsigned long。`)
            S[k] = c
            break
          }
          case 44: { const tc = code[pc++]; a = S[sp - 1]; if (a instanceof JsonRef) a = a.get(); S[sp - 1] = tc === 12 ? (a == null ? '' : typeof a === 'object' && !Array.isArray(a) && !(a instanceof Ptr) ? JSON.stringify(a) : typeof a === 'number' ? String(a) : cstr(a)) : tc === 0 || tc >= 14 ? a : wrap(Number(a) || 0, tc); break }
          case 45: S[sp - 1] = toStr(S[sp - 1], code[pc++]); break
          case 46: S[sp - 2] = toStr(S[sp - 2], code[pc++]); break
          case 47: pc = code[pc]; break
          case 48: a = S[--sp]; if (a) pc++; else pc = code[pc]; break
          case 49: a = S[--sp]; if (a) pc = code[pc]; else pc++; break
          case 50: case 51: {
            let f: FnRef
            const k = code[pc++], argc = code[at] === 50 ? code[pc++] : k
            const args = S.slice(sp - argc, sp)
            sp -= argc
            if (code[at] === 51) f = S[--sp]; else f = { fn: k }
            if (!f || typeof f !== 'object') { this.stop('调用了一个空的函数指针', '这个函数变量还没有被赋值。'); break }
            fr.pc = pc; th.sp = sp
            this.pushFrame(th, f, args)
            if (this.halted) break
            fr = th.frames[th.frames.length - 1]; code = fr.code; pc = 0; L = fr.L
            break
          }
          case 52: {
            const v = S[--sp]
            th.frames.pop()
            if (fr.isrWake !== undefined) th.wake = fr.isrWake
            if (!fr.discard) S[sp++] = v
            const nf = th.frames[th.frames.length - 1]
            if (!nf) { th.done = true; th.sp = sp; th.t += n * cost; this.ops += n; return }
            const wasIsr = fr.isrWake !== undefined
            fr = nf; code = fr.code; pc = fr.pc; L = fr.L
            if (wasIsr) { fr.pc = pc; th.sp = sp; th.t += n * cost; this.ops += n; return }
            break
          }
          case 53: case 54: {
            const f = K[code[pc++]], argc = code[pc++], ty = K[code[pc++]]
            const args = S.slice(sp - argc, sp)
            const sp0 = sp
            sp -= argc
            const self = code[at] === 54 ? S[--sp] : null
            fr.pc = pc; th.sp = sp + 1
            th.t += n * cost; this.ops += n; n = 0
            const depth = th.frames.length
            const r = code[at] === 54 ? f(this, self, args, ty) : f(this, args, ty)
            if (r === RETRY) { fr.pc = at; th.sp = sp0; return }
            S[sp++] = r
            if (th.frames.length !== depth) { th.sp = sp; fr = th.frames[th.frames.length - 1]; if (!fr) { th.done = true; return } code = fr.code; pc = fr.pc; L = fr.L }
            if (this.stopSlice || th.t >= until) { fr.pc = pc; th.sp = sp; return }
            break
          }
          case 55: S[sp - 1] = deepCopy(S[sp - 1]); break
          case 56: {
            const ln = code[pc++]
            if (this.breakOnLine && th === this.threads[0] && ln !== this.lastLine) {
              this.lastLine = ln; th.line = ln; this.broke = true
              fr.pc = pc; th.sp = sp; th.t += n * cost
              return
            }
            th.line = ln
            break
          }
          case 57: { // 自增自减：INC 目标种类 操作数 增量 类型 是否后缀
            const kind = code[pc++], slot = code[pc++], d = code[pc++], tc = code[pc++], post = code[pc++]
            let old: any
            if (kind === 0) { old = L[slot]; c = tc === 15 ? new Ptr(old.a ?? old, (old.i ?? 0) + d) : wrap(old + d, tc); L[slot] = c }
            else if (kind === 1) { old = G[slot]; c = tc === 15 ? new Ptr(old.a ?? old, (old.i ?? 0) + d) : wrap(old + d, tc); G[slot] = c }
            else if (kind === 2) { b = S[--sp]; a = S[--sp]; old = this.index(a, b); c = wrap(old + d, tc); this.setIndex(a, b, c) }
            else if (kind === 3) { a = this.obj(S[--sp]); old = a[slot]; c = wrap(old + d, tc); a[slot] = c }
            else if (kind === 4) { a = S[--sp]; old = a instanceof Ptr ? a.a[a.i] : 0; c = wrap(old + d, tc); this.setPtr(a, c) }
            else { const O = fr.outer!; old = O[slot]; c = wrap(old + d, tc); O[slot] = c }
            if (tc === 4 && Math.abs(old + d) > 32768) this.hint('ovf' + th.line, '整数装不下了', `在 UNO 上 int 最大只有 32767，再加就会变成负数。改用 long 或 unsigned long。`)
            S[sp++] = post ? old : c
            break
          }
          case 58: b = S[--sp]; a = S[--sp]; S[sp++] = new JsonRef(a, typeof b === 'number' ? b : cstr(b)); break
          case 59: a = S[sp - 1]; if (a instanceof JsonRef) a = a.get(); S[sp - 1] = a?.json?.length ?? a?.length ?? 0; break
          case 60: S[sp++] = { fn: code[pc++], outer: L }; break
          case 61: S[sp++] = fr.outer![code[pc++]]; break
          case 62: fr.outer![code[pc++]] = S[--sp]; break
          case 63: S[sp++] = new Ptr(fr.outer!, code[pc++]); break
          case 64: { const d = code[pc++]; b = S[--sp]; a = S[--sp]; S[sp++] = a instanceof Ptr ? new Ptr(a.a, a.i + d * b) : typeof a === 'string' ? a.slice(b) : new Ptr(a, d * b); break }
          case 65: { const m = code[pc++]; const v = new Array(m); for (let k = m - 1; k >= 0; k--) v[k] = S[--sp]; S[sp++] = v; break }
          case 66: this.loops++; th.t += this.bits === 16 ? 4 : 1; break
          case 67: { const size = code[pc++]; const s = cstr(S[sp - 1]); const v = new Array(Math.max(size, s.length + 1)).fill(0); for (let k = 0; k < s.length; k++) v[k] = s.charCodeAt(k); S[sp - 1] = v; break }
          case 68: a = S[sp - 1]; if (a instanceof JsonRef) a = a.get(); S[sp - 1] = a ? 1 : 0; break
          case 69: S[sp++] = deepCopy(K[code[pc++]]); break
          default: throw new Error('坏指令 ' + code[at] + ' @' + at + ' in ' + fr.fn.name)
        }
        if (this.stopSlice) break
      }
    } catch (e) {
      if (e instanceof RuntimeStop) { /* 已处理 */ } else {
        this.stop('程序崩溃了', '运行到这一行时出了意外：' + (e as Error).message)
      }
    }
    fr.pc = pc
    th.sp = sp
    th.t += n * cost
    this.ops += n
  }

  private nullptr(): any { this.stop('访问了空指针', '这个指针没有指向任何东西。ESP32 遇到这种情况会报 Guru Meditation Error 然后重启。'); throw new RuntimeStop() }
  private obj(a: any): any[] { if (a instanceof Ptr) a = a.a[a.i]; if (a == null || typeof a !== 'object') this.nullptr(); return a }
  private eq(a: any, b: any) { if (a instanceof JsonRef) a = a.get(); if (b instanceof JsonRef) b = b.get(); if (typeof a === 'string' || typeof b === 'string') return cstr(a) === cstr(b); if (a == null) a = 0; if (b == null) b = 0; return a === b }
  private setPtr(p: any, v: any) { if (p instanceof Ptr) p.a[p.i] = v; else if (p instanceof JsonRef) p.set(v); else if (Array.isArray(p)) p[0] = v; else this.nullptr() }
  private index(a: any, i: any): any {
    if (a instanceof JsonRef || (a && a.json !== undefined)) return new JsonRef(a, i)
    if (a instanceof Ptr) { i += a.i; a = a.a }
    if (typeof a === 'string') return i < a.length ? a.charCodeAt(i) : 0
    if (!Array.isArray(a) && !ArrayBuffer.isView(a)) this.nullptr()
    if (i < 0 || i >= a.length) { this.oob(i, a.length); return typeof a[0] === 'number' ? 0 : a[0] }
    return a[i]
  }
  private setIndex(a: any, i: any, v: any) {
    if (a instanceof JsonRef || (a && a.json !== undefined)) return new JsonRef(a, i).set(v)
    if (a instanceof Ptr) { i += a.i; a = a.a }
    if (!Array.isArray(a) && !ArrayBuffer.isView(a)) this.nullptr()
    if (i < 0 || i >= a.length) return this.oob(i, a.length)
    a[i] = v
  }
  private oob(i: number, n: number) {
    this.hint('oob' + this.th.line, '数组越界了', `这个数组有 ${n} 个元素，下标从 0 到 ${n - 1}，但代码访问了第 ${i} 个。真机上会读到乱码，甚至莫名其妙重启。`)
  }
}
