import { INT, type E, type FnDecl, type Param, type S, type StructDecl, type T, type VarDecl } from './ast'
import { CompileError } from './lexer'
import { parse } from './parser'
import { OP, TC, tcOf, type Fn, type GlobalVar, type HostFn, type MethFn, type Module } from './vm'

export type FnSpec = { ret: T | ((a: T[]) => T); fn: HostFn; min?: number; max?: number; boards?: string; header?: string; refs?: number[]; tip?: string }
export type MethSpec = { ret: T | ((a: T[]) => T); fn: MethFn; boards?: string; refs?: number[]; tip?: string }
export type ClassSpec = { header?: string; boards?: string; make: MethFn | HostFn; methods: Record<string, MethSpec>; json?: boolean }
export type Lib = {
  fns: Record<string, FnSpec>
  classes: Record<string, ClassSpec>
  instances: Record<string, { cls: string; make: () => any; header?: string; boards?: string }>
  consts: Record<string, { v: any; ty: T }>
  headers: Record<string, string>
  defines: Record<string, string>
  /** 引入某个头文件时，一并带进来的类型定义。必须写在一行里，行号才不会错位 */
  prelude?: Record<string, string>
}

type Sym = { kind: 'l' | 'g' | 'o'; slot: number; ty: T; ref: boolean; isConst?: boolean; name: string }
type LV = { k: 'l' | 'g' | 'o' | 'x' | 'p' | 'f'; slot: number; ty: T; isConst?: boolean; name?: string }

const isInt = (t: T): t is Extract<T, { k: 'int' }> => t.k === 'int'
const isNum = (t: T) => t.k === 'int' || t.k === 'bool' || t.k === 'float' || t.k === 'double'
const isFlt = (t: T) => t.k === 'float' || t.k === 'double'
const isJson = (t: T) => t.k === 'any' || (t.k === 'obj' && t.cls.startsWith('Json'))
const isStrish = (t: T) => t.k === 'str' || t.k === 'cstr' || ((t.k === 'arr' || t.k === 'ptr') && t.of.k === 'int' && !!t.of.ch)

export function nearest(name: string, pool: Iterable<string>): string | undefined {
  let best: string | undefined, bd = 99
  const a = name.toLowerCase()
  for (const c of pool) {
    const b = c.toLowerCase()
    if (Math.abs(a.length - b.length) > 3) continue
    const d: number[] = Array.from({ length: b.length + 1 }, (_, i) => i)
    for (let i = 1; i <= a.length; i++) {
      let prev = d[0]; d[0] = i
      for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t }
    }
    if (d[b.length] < bd) { bd = d[b.length]; best = c }
  }
  return bd <= Math.max(1, Math.floor(name.length / 3)) ? best : undefined
}

export function compile(src: string, board: 'uno' | 'esp32', lib: Lib): Module {
  const IB: 16 | 32 = board === 'uno' ? 16 : 32
  const INTT = INT(IB, true)
  const boardName = board === 'uno' ? 'Arduino UNO' : 'ESP32'
  for (const [h, text] of Object.entries(lib.prelude ?? {})) if (new RegExp('^[ \\t]*#[ \\t]*include[ \\t]*[<"]' + h.replace('.', '\\.') + '[>"]', 'm').test(src)) src = text + ' ' + src
  const prog = parse(src, { intBits: IB, classes: new Set(Object.keys(lib.classes)), defines: lib.defines })

  for (const inc of prog.includes) {
    const h = lib.headers[inc.name]
    if (h === undefined) {
      const s = nearest(inc.name, Object.keys(lib.headers))
      throw new CompileError(inc.line, `找不到库 ${inc.name}`, s ? `是不是想写 ${s}？` : '这个模拟器里没有装这个库，支持的库在“代码”面板的说明里。')
    }
    if (h && h !== board) throw new CompileError(inc.line, `${boardName} 用不了 ${inc.name}`, h === 'esp32' ? 'UNO 没有 WiFi 和蓝牙，这个库是给 ESP32 用的。换成 ESP32 开发板再试。' : `在 ESP32 上请改用 ESP32Servo.h 这类专门的版本。`)
  }
  const included = new Set(prog.includes.map(i => i.name))

  const K: any[] = []
  const kmap = new Map<any, number>()
  const k = (v: any) => { const key = typeof v === 'object' ? v : typeof v + ':' + (Object.is(v, -0) ? '-0' : v); let i = kmap.get(key); if (i === undefined) { i = K.length; K.push(v); kmap.set(key, i) } return i }
  const fns: Fn[] = []
  const globals: GlobalVar[] = []
  const gsym = new Map<string, Sym>()
  const warnings: Module['warnings'] = []
  const warn = (line: number, title: string, text: string) => { if (!warnings.some(w => w.line === line && w.title === title)) warnings.push({ line, title, text }) }
  const pinsUsed = new Map<number, number>()
  const structs = new Map<string, StructDecl>(prog.structs.map(s => [s.name, s]))
  const fidx = new Map<string, { i: number; d: FnDecl }[]>()
  const midx = new Map<string, { i: number; d: FnDecl }>()

  const reserve = (name: string, line: number, np: number) => { fns.push({ name, code: [], np, line, nl: np }); return fns.length - 1 }
  for (const f of prog.fns) { const i = reserve(f.name, f.line, f.params.length); fidx.set(f.name, [...(fidx.get(f.name) ?? []), { i, d: f }]) }
  for (const s of prog.structs) {
    for (const m of s.methods) midx.set(s.name + '.' + m.name, { i: reserve(s.name + '::' + m.name, m.line, m.params.length + 1), d: m })
    s.ctors.forEach((c, j) => midx.set(s.name + '.#' + j, { i: reserve(s.name + ' 构造函数', c.line, c.params.length + 1), d: c }))
  }

  for (const need of ['setup', 'loop']) if (!fidx.has(need)) {
    const s = nearest(need, fidx.keys())
    throw new CompileError(s ? fidx.get(s)![0].d.line : 1, `缺少 ${need}() 函数`, s ? `“${s}”是不是拼错了？注意大小写，应该是 ${need}` : `每个 Arduino 程序都要有 void setup() { } 和 void loop() { }`)
  }

  /* —— 默认值 —— */
  function zero(t: T, dims: number[] = []): any {
    if (dims.length) return Array.from({ length: dims[0] }, () => zero(t, dims.slice(1)))
    if (t.k === 'arr') return Array.from({ length: t.n }, () => zero(t.of))
    if (t.k === 'str') return ''
    if (t.k === 'struct') return structs.get(t.name)!.fields.map(f => zero(f.ty, f.dims.map(d => (d ? constInt(d) : 0))))
    return 0
  }
  function constInt(e: E): number {
    if (e.t === 'num') return e.v
    if (e.t === 'id') { if (prog.consts.has(e.n)) return prog.consts.get(e.n)!; const g = prog.vars.find(v => v.name === e.n && v.isConst && v.init); if (g) return constInt(g.init!); if (lib.consts[e.n]) return lib.consts[e.n].v; const lc = localConst.get(e.n); if (lc !== undefined) return lc }
    if (e.t === 'bin') { const a = constInt(e.l), b = constInt(e.r); switch (e.op) { case '+': return a + b; case '-': return a - b; case '*': return a * b; case '/': return Math.trunc(a / b); case '<<': return a << b } }
    if (e.t === 'sizeof' || e.t === 'call') return 64
    throw new CompileError(e.line, '数组大小必须是固定的数字', '用 const int N = 10; 或者直接写数字')
  }
  const localConst = new Map<string, number>()

  /* —— 单个函数的编译 —— */
  function genFn(target: Fn, params: Param[], body: S | null, ret: T, self?: StructDecl, inits?: FnDecl['inits'], outerScope?: Map<string, Sym>[]) {
    const code = target.code
    const scopes: Map<string, Sym>[] = [new Map()]
    let nl = 0
    let maxL = 0
    const slot = () => { maxL = Math.max(maxL, nl + 1); return nl++ }
    const emit = (...c: number[]) => { code.push(...c) }
    const breaks: number[][] = [], conts: number[][] = []
    if (self) slot()
    for (const p of params) { const s = slot(); scopes[0].set(p.name, { kind: 'l', slot: s, ty: p.ty, ref: p.ref, name: p.name }) }

    const jmp = (op: number) => { emit(op, 0); return code.length - 1 }
    const patch = (at: number) => { code[at] = code.length }

    function find(n: string): Sym | undefined {
      for (let i = scopes.length - 1; i >= 0; i--) { const s = scopes[i].get(n); if (s) return s }
      if (outerScope) for (let i = outerScope.length - 1; i >= 0; i--) { const s = outerScope[i].get(n); if (s) return s.kind === 'l' ? { ...s, kind: 'o' } : s }
      return gsym.get(n)
    }
    const fieldOf = (sn: string, f: string) => { const st = structs.get(sn)!; const i = st.fields.findIndex(x => x.name === f); return i < 0 ? null : { i, f: st.fields[i] } }
    const dimT = (v: VarDecl): T => { let t = v.ty; for (let i = v.dims.length - 1; i >= 0; i--) t = { k: 'arr', of: t, n: v.dims[i] ? constInt(v.dims[i]!) : 0 }; return t }
    const ftype = (f: VarDecl): T => dimT(f)

    function names(): Set<string> {
      const s = new Set<string>([...Object.keys(lib.fns), ...Object.keys(lib.consts), ...Object.keys(lib.instances), ...gsym.keys(), ...fidx.keys(), ...prog.consts.keys()])
      for (const sc of scopes) for (const n of sc.keys()) s.add(n)
      return s
    }
    function unknown(n: string, line: number, call = false): never {
      const s = nearest(n, names())
      const cls = Object.keys(lib.classes).find(c => c.toLowerCase() === n.toLowerCase())
      throw new CompileError(line, `不认识${call ? '函数' : ''}“${n}”`, s && s !== n ? `是不是想写 ${s}？大小写也要一致` : cls ? `需要先创建对象，例如 ${cls} my${cls};` : call ? '检查拼写，或者它需要先定义' : '变量要先声明再使用，例如 int ' + n + ' = 0;')
    }

    /** 把栈顶（under=true 时为次栈顶）从 from 转成 to */
    function cvt(from: T, to: T, line: number, under = false) {
      if (to.k === 'any' || to.k === 'auto' || to.k === 'void' || to.k === 'fn') return
      if (from.k === 'void') throw new CompileError(line, '这个函数没有返回值，不能拿来赋值或计算', '返回类型是 void 的函数只负责做事，不给结果')
      if (from.k === 'any' || (from.k === 'obj' && isJson(from) && to.k !== 'obj')) { if (!under) emit(OP.ANY, tcOf(to)); return }
      if (to.k === 'str') { if (from.k === 'str') return; if (isStrish(from) || isNum(from) || from.k === 'obj') { emit(under ? OP.TOSTR2 : OP.TOSTR, tcOf(from)); return } }
      if (to.k === 'cstr' && isStrish(from)) { if (from.k === 'str') warn(line, 'String 要转换一下', '把 String 传给需要 const char* 的地方时，真实编译器要求写成 .c_str()。'); return }
      if (isNum(to)) {
        if (isNum(from)) {
          const a = tcOf(from), b = tcOf(to)
          if (a === b) return
          if (from.k === 'bool' && b !== TC.bool) return
          if (isInt(from) && isInt(to) && ((from.s === to.s && from.bits <= to.bits) || (!from.s && to.s && from.bits < to.bits))) return
          if (isInt(from) && isFlt(to)) { if (to.k === 'float' && from.bits >= 32) emit(under ? OP.WRAP2 : OP.WRAP, b); return }
          if (from.k === 'float' && to.k === 'double') return
          emit(under ? OP.WRAP2 : OP.WRAP, b)
          return
        }
        if (from.k === 'str') throw new CompileError(line, '文字不能直接当数字用', '用 .toInt() 或 .toFloat() 把 String 转成数字')
        if (from.k === 'cstr') throw new CompileError(line, '引号里的文字不能赋给数字变量', '如果只是一个字符，用单引号，例如 \'A\'')
        if (from.k === 'obj' && to.k === 'bool') { emit(OP.BOOL); return }
        if (from.k === 'ptr' || from.k === 'arr') { if (to.k === 'bool') { emit(OP.BOOL); return } throw new CompileError(line, '这里要一个数字，却给了整个数组', '用下标取其中一个，例如 values[0]') }
        if (from.k === 'obj') throw new CompileError(line, `${from.cls} 对象不能当数字用`)
      }
      if ((to.k === 'ptr' || to.k === 'cstr') && isInt(from)) return
      if (to.k === 'struct' && from.k !== 'struct') throw new CompileError(line, `不能把它赋给 ${to.name} 类型的变量`)
    }

    const common = (a: T, b: T): T => {
      if (isFlt(a) || isFlt(b)) return a.k === 'double' || b.k === 'double' ? { k: 'double' } : { k: 'float' }
      const x = isInt(a) ? a : INTT as Extract<T, { k: 'int' }>, y = isInt(b) ? b : INTT as Extract<T, { k: 'int' }>
      const bits = Math.max(IB, x.bits, y.bits) as 16 | 32 | 64
      const uns = (!x.s && x.bits === bits) || (!y.s && y.bits === bits)
      return INT(bits, !uns)
    }

    /* 左值 */
    function lv(e: E): LV {
      if (e.t === 'id') {
        const s = find(e.n)
        if (!s) {
          if (self) { const f = fieldOf(self.name, e.n); if (f) { emit(OP.LDL, 0); return { k: 'f', slot: f.i, ty: ftype(f.f) } } }
          if (e.n in lib.consts || prog.consts.has(e.n)) throw new CompileError(e.line, `${e.n} 是一个固定的常量，不能修改`)
          unknown(e.n, e.line)
        }
        if (s.ref) { emit(s.kind === 'l' ? OP.LDL : s.kind === 'g' ? OP.LDG : OP.LDO, s.slot); return { k: 'p', slot: 0, ty: s.ty } }
        return { k: s.kind, slot: s.slot, ty: s.ty, isConst: s.isConst, name: e.n }
      }
      if (e.t === 'idx') {
        const bt = ex(e.o)
        if (isJson(bt)) { const it = ex(e.i); if (it.k === 'str') void 0; emit(OP.JIDX); return { k: 'p', slot: 0, ty: { k: 'any' } } }
        const it = ex(e.i)
        if (isFlt(it)) throw new CompileError(e.line, '数组下标必须是整数')
        if (bt.k === 'arr' || bt.k === 'ptr') return { k: 'x', slot: 0, ty: bt.of }
        if (bt.k === 'cstr' || bt.k === 'str') return { k: 'x', slot: 0, ty: INT(8, true, true) }
        throw new CompileError(e.line, '方括号 [ ] 只能用在数组上')
      }
      if (e.t === 'mem') {
        const isThis = e.o.t === 'id' && e.o.n === 'this'
        const ot: T = isThis ? (emit(OP.LDL, 0), { k: 'struct', name: self!.name }) : ex(e.o)
        const st = ot.k === 'ptr' && ot.of.k === 'struct' ? ot.of : ot
        if (st.k === 'struct') {
          const f = fieldOf(st.name, e.n)
          if (!f) { const s = nearest(e.n, structs.get(st.name)!.fields.map(x => x.name)); throw new CompileError(e.line, `${st.name} 里没有叫“${e.n}”的成员`, s ? `是不是想写 ${s}？` : undefined) }
          return { k: 'f', slot: f.i, ty: ftype(f.f) }
        }
        throw new CompileError(e.line, `“.${e.n}”前面的东西没有这个成员`)
      }
      if (e.t === 'un' && e.op === '*') { const t = ex(e.e); return { k: 'p', slot: 0, ty: t.k === 'ptr' || t.k === 'arr' ? t.of : t.k === 'cstr' ? INT(8, true, true) : { k: 'any' } } }
      throw new CompileError(e.line, '这个表达式不能放在等号左边', '等号左边必须是一个变量')
    }
    const dupLv = (l: LV) => { if (l.k === 'x') emit(OP.DUP2); else if (l.k === 'p' || l.k === 'f') emit(OP.DUP) }
    const load = (l: LV) => { switch (l.k) { case 'l': emit(OP.LDL, l.slot); break; case 'g': emit(OP.LDG, l.slot); break; case 'o': emit(OP.LDO, l.slot); break; case 'x': emit(OP.LDX); break; case 'p': emit(OP.LDP); break; case 'f': emit(OP.LDF, l.slot) } }
    const store = (l: LV, keep: boolean) => {
      switch (l.k) {
        case 'l': if (keep) emit(OP.DUP); emit(OP.STL, l.slot); break
        case 'g': if (keep) emit(OP.DUP); emit(OP.STG, l.slot); break
        case 'o': if (keep) emit(OP.DUP); emit(OP.STO, l.slot); break
        case 'x': emit(keep ? OP.STXK : OP.STX); break
        case 'p': emit(keep ? OP.STPK : OP.STP); break
        case 'f': emit(keep ? OP.STFK : OP.STF, l.slot)
      }
    }
    const ptr = (l: LV) => { switch (l.k) { case 'l': emit(OP.PTRL, l.slot); break; case 'g': emit(OP.PTRG, l.slot); break; case 'o': emit(OP.PTRO, l.slot); break; case 'x': emit(OP.PTRX); break; case 'p': break; case 'f': emit(OP.PTRF, l.slot) } }
    const isLv = (e: E) => e.t === 'id' || e.t === 'idx' || e.t === 'mem' || (e.t === 'un' && e.op === '*')
    const constCheck = (l: LV, line: number) => { if (l.isConst) throw new CompileError(line, `${l.name} 前面写了 const，不能再修改它`, '想让它可变，就去掉声明里的 const') }

    function arith(op: string, a: T, b: T, line: number): T {
      // 操作数已在栈上：[..., a, b]
      if (op === '+' && (a.k === 'str' || b.k === 'str')) {
        if (a.k === 'any') { cvtUnderAny(a) } else if (a.k !== 'str') { if (!isStrish(a) && !isNum(a) && a.k !== 'obj') throw new CompileError(line, '这两样东西不能相加'); emit(OP.TOSTR2, tcOf(a)) }
        if (b.k !== 'str') emit(OP.TOSTR, tcOf(b))
        emit(OP.ADD); return { k: 'str' }
      }
      if ((op === '+' || op === '-') && (a.k === 'arr' || a.k === 'ptr' || a.k === 'cstr') && isInt(b)) { emit(OP.PADD, op === '+' ? 1 : -1); return a.k === 'arr' ? { k: 'ptr', of: a.of } : a }
      if (isStrish(a) && (isStrish(b) || isNum(b)) && op === '+') throw new CompileError(line, '两段引号文字不能直接用 + 拼接', '把第一段包成 String，例如 String("温度：") + t')
      if (a.k === 'any' || b.k === 'any') { if (b.k === 'any') emit(OP.ANY, TC.f64); if (a.k === 'any') cvtUnderAny(a); a = a.k === 'any' ? { k: 'double' } : a; b = b.k === 'any' ? { k: 'double' } : b }
      if (!isNum(a) || !isNum(b)) throw new CompileError(line, `这两样东西不能用“${op}”计算`, a.k === 'void' || b.k === 'void' ? '其中一个函数没有返回值（void）' : undefined)
      if (op === '<<' || op === '>>') {
        const r = common(a, INTT)
        if (op === '<<') { emit(OP.SHL, OP.WRAP, tcOf(r)) } else emit(OP.SHR)
        return r
      }
      const c = common(a, b)
      if (['%', '&', '|', '^'].includes(op) && isFlt(c)) throw new CompileError(line, `小数不能用“${op}”`, op === '%' ? '小数取余要用 fmod(a, b)' : undefined)
      cvt(a, c, line, true); cvt(b, c, line)
      const small = isInt(c) && c.bits <= 32
      switch (op) {
        case '+': emit(OP.ADD); break
        case '-': emit(OP.SUB); break
        case '*': emit(small ? OP.IMUL : OP.MUL); break
        case '/': emit(isFlt(c) ? OP.DIV : OP.IDIV); break
        case '%': emit(OP.IMOD); break
        case '&': emit(OP.AND); break
        case '|': emit(OP.OR); break
        case '^': emit(OP.XOR); break
        default: throw new CompileError(line, `不支持的运算“${op}”`)
      }
      if (!(op === '/' && isInt(c) && c.s) && c.k !== 'double') emit(OP.WRAP, tcOf(c))
      return c
    }
    const cvtUnderAny = (_: T) => emit(OP.WRAP2, TC.f64)

    function cond(e: E) {
      if (e.t === 'asg' && e.op === '=') warn(e.line, '条件里用了一个等号', '一个等号 = 是把右边的值塞给左边，判断相等要用两个等号 ==。')
      const t = ex(e)
      if (t.k === 'void') throw new CompileError(e.line, '这个函数没有返回值，不能当条件用')
      if (t.k === 'any' || t.k === 'obj' || t.k === 'str') emit(OP.BOOL)
    }

    function callArgs(args: E[], refs?: number[]): T[] {
      return args.map((a, i) => {
        if (refs?.includes(i)) { if (isLv(a)) { const l = lv(a); ptr(l); return l.ty } }
        const t = ex(a)
        if (t.k === 'void') throw new CompileError(a.line, '这个函数没有返回值，不能当参数用')
        return t
      })
    }
    function userCall(name: string, cands: { i: number; d: FnDecl }[], args: E[], line: number, extra = 0): T {
      const c = cands.find(x => x.d.params.length === args.length) ?? cands.find(x => args.length < x.d.params.length && x.d.params.slice(args.length).every(p => p.def))
      if (!c) { const d = cands[0].d; throw new CompileError(line, `${name}() 需要 ${d.params.length} 个参数，这里给了 ${args.length} 个`, d.params.length ? '依次是：' + d.params.map(p => p.name).join('、') : '调用时括号里应该留空') }
      c.d.params.forEach((p, i) => {
        const a = args[i] ?? p.def!
        if (p.ref && isLv(a) && !(a.t === 'id' && a.n in lib.instances)) { const l = lv(a); ptr(l) }
        else {
          if (a.t === 'init') { initVal(p.ty, a) } else {
            const t = ex(a); cvt(t, p.ty, a.line)
            if (t.k === 'struct' && !p.ref) emit(OP.COPY)
          }
          if (p.ref) emit(OP.NEWARR, 1)
        }
      })
      emit(OP.CALL, c.i, c.d.params.length + extra)
      return c.d.ret
    }
    function checkBoard(boards: string | undefined, header: string | undefined, name: string, line: number) {
      if (boards && !boards.split(',').includes(board)) throw new CompileError(line, `${boardName} 上没有 ${name}`, boards === 'esp32' ? '这个功能只有 ESP32 才有。' : '这个写法只适用于 UNO。')
      if (header && !header.split('|').some(h => included.has(h))) throw new CompileError(line, `要用 ${name}，得先引入它的库`, `在代码最上面加一行 #include <${header.split('|')[0]}>`)
    }

    function call(e: Extract<E, { t: 'call' }>): T {
      const { f, args, line } = e
      if (f.t === 'id') {
        const s = find(f.n)
        if (s && s.ty.k === 'fn') { load({ k: s.kind, slot: s.slot, ty: s.ty }); callArgs(args); emit(OP.CALLV, args.length); return { k: 'any' } }
        if (self) { const m = midx.get(self.name + '.' + f.n); if (m) { emit(OP.LDL, 0); return userCall(f.n, [m], args, line, 1) } }
        const u = fidx.get(f.n)
        if (u) return userCall(f.n, u, args, line)
        const h = lib.fns[f.n]
        if (!h) { if (s) throw new CompileError(line, `“${f.n}”是一个变量，不能像函数那样加括号调用`); unknown(f.n, line, true) }
        checkBoard(h.boards, h.header, f.n + '()', line)
        if (h.min !== undefined && args.length < h.min || h.max !== undefined && args.length > h.max) throw new CompileError(line, `${f.n}() 的参数个数不对`, h.tip ?? `需要 ${h.min}${h.max !== h.min ? ' 到 ' + h.max : ''} 个，这里给了 ${args.length} 个`)
        if (f.n === 'pinMode' && args.length) { try { pinsUsed.set(constInt(args[0]), line) } catch { /* 引脚号是变量 */ } }
        const ty = callArgs(args, h.refs)
        emit(OP.HOST, k(h.fn), args.length, k(ty.map(tcOf)))
        return typeof h.ret === 'function' ? h.ret(ty) : h.ret
      }
      if (f.t === 'mem') {
        const name = f.n
        const isThis = f.o.t === 'id' && f.o.n === 'this'
        // 会修改自身的 String 方法：读出 → 计算 → 写回
        const stat = isThis ? null : peekType(f.o)
        if (stat?.k === 'str' && ['trim', 'replace', 'toUpperCase', 'toLowerCase', 'remove', 'concat', 'setCharAt', 'clear'].includes(name) && isLv(f.o)) {
          const l = lv(f.o); dupLv(l); load(l)
          const ty = callArgs(args)
          emit(OP.METH, k(lib.classes.String.methods[name].fn), args.length, k(ty.map(tcOf)))
          store(l, false); emit(OP.CONST, k(1)); return { k: 'bool' }
        }
        const ot: T = isThis ? (emit(OP.LDL, 0), { k: 'struct', name: self!.name }) : ex(f.o)
        const st = ot.k === 'ptr' ? ot.of : ot
        if (st.k === 'struct') {
          const m = midx.get(st.name + '.' + name)
          if (!m) throw new CompileError(line, `${st.name} 里没有叫“${name}”的函数`)
          if (ot.k === 'ptr') emit(OP.LDP)
          return userCall(name, [m], args, line, 1)
        }
        const cn = ot.k === 'str' || ot.k === 'cstr' ? 'String' : ot.k === 'any' ? 'JsonVariant' : st.k === 'obj' ? st.cls : ''
        const cls = lib.classes[cn]
        if (!cls) throw new CompileError(line, `“.${name}()”前面的东西不是对象，没有这个功能`)
        const m = cls.methods[name] ?? (isJson(ot) ? lib.classes.JsonVariant.methods[name] : undefined)
        if (!m) { const s = nearest(name, Object.keys(cls.methods)); throw new CompileError(line, `${f.o.t === 'id' ? f.o.n : cn} 没有“${name}”这个功能`, s ? `是不是想写 .${s}()？` : undefined) }
        if (m.boards && m.boards !== board) throw new CompileError(line, `${boardName} 上不能用 .${name}()`, m.tip)
        if (ot.k === 'ptr') emit(OP.LDP)
        const ty = callArgs(args, m.refs)
        emit(OP.METH, k(m.fn), args.length, k(ty.map(tcOf)))
        if (f.targ) { emit(OP.ANY, tcOf(f.targ)); return f.targ }
        return typeof m.ret === 'function' ? m.ret(ty) : m.ret
      }
      const t = ex(f)
      if (t.k !== 'fn' && t.k !== 'any') throw new CompileError(line, '括号前面不是一个函数')
      callArgs(args); emit(OP.CALLV, args.length); return { k: 'any' }
    }
    /** 只看类型，不生成代码 */
    function peekType(e: E): T | null {
      if (e.t === 'id') { const s = find(e.n); if (s) return s.ty; if (self) { const f = fieldOf(self.name, e.n); if (f) return ftype(f.f) } return null }
      if (e.t === 'mem') { const o = e.o.t === 'id' && e.o.n === 'this' ? { k: 'struct', name: self!.name } as T : peekType(e.o); const st = o?.k === 'ptr' ? o.of : o; if (st?.k === 'struct') { const f = fieldOf(st.name, e.n); return f ? ftype(f.f) : null } return null }
      if (e.t === 'idx') { const o = peekType(e.o); return o && (o.k === 'arr' || o.k === 'ptr') ? o.of : null }
      return null
    }

    function construct(ty: T, args: E[], line: number): T {
      if (ty.k === 'str') {
        if (!args.length) { emit(OP.CONST, k('')); return ty }
        const t = ex(args[0])
        if (args[1]) { const t2 = ex(args[1]); emit(OP.HOST, k(lib.fns.__strfmt.fn), 2, k([tcOf(t), tcOf(t2)])); return ty }
        if (t.k === 'any') emit(OP.ANY, TC.str); else cvt(t, ty, line)
        return ty
      }
      if (ty.k === 'obj') {
        const c = lib.classes[ty.cls]
        checkBoard(c.boards, c.header, ty.cls, line)
        const tys = callArgs(args)
        emit(OP.HOST, k(c.make), args.length, k(tys.map(tcOf)))
        return ty
      }
      if (ty.k === 'struct') {
        const st = structs.get(ty.name)!
        emitZeroStruct(st)
        if (st.ctors.length) {
          const ci = st.ctors.findIndex(c => c.params.length === args.length || (args.length < c.params.length && c.params.slice(args.length).every(p => p.def)))
          if (ci < 0) { if (args.length) throw new CompileError(line, `创建 ${ty.name} 时参数个数不对`); return ty }
          emit(OP.DUP)
          userCall(ty.name, [midx.get(ty.name + '.#' + ci)!], args, line, 1)
          emit(OP.POP)
        } else args.forEach((a, i) => { emit(OP.DUP); valFor(ftype(st.fields[i]), a); emit(OP.STF, i) })
        return ty
      }
      throw new CompileError(line, '不能这样创建它')
    }
    function emitZeroStruct(st: StructDecl) {
      for (const f of st.fields) {
        const t = ftype(f)
        if (f.init && !f.dims.length) valFor(t, f.init)
        else if (f.init) initVal(t, f.init)
        else if (f.ctor) construct(t, f.ctor, f.line)
        else defVal(t, f.line)
      }
      emit(OP.NEWARR, st.fields.length)
    }
    function defVal(t: T, line: number) {
      if (t.k === 'obj') { construct(t, [], line); return }
      if (t.k === 'struct') { construct(t, [], line); return }
      if (t.k === 'arr' && (t.of.k === 'struct' || t.of.k === 'obj' || t.of.k === 'arr')) { for (let i = 0; i < t.n; i++) defVal(t.of, line); emit(OP.NEWARR, t.n); return }
      const z = zero(t)
      if (typeof z === 'object') emit(OP.NEWCOPY, k(z)); else emit(OP.CONST, k(z))
    }
    function valFor(t: T, e: E) {
      if (e.t === 'init') { initVal(t, e); return }
      const from = ex(e)
      if (t.k === 'arr' && isStrish(t) && isStrish(from)) { emit(OP.TOARR, t.n); return }
      cvt(from, t, e.line)
      if (from.k === 'struct' && isLv(e)) emit(OP.COPY)
    }
    function initVal(t: T, e: E): T {
      if (e.t !== 'init') { valFor(t, e); return t }
      if (t.k === 'arr') {
        const n = t.n || e.items.length
        if (e.items.length > n) throw new CompileError(e.line, `数组只有 ${n} 格，却给了 ${e.items.length} 个值`)
        for (const it of e.items) valFor(t.of, it)
        for (let i = e.items.length; i < n; i++) defVal(t.of, e.line)
        emit(OP.NEWARR, n)
        return { k: 'arr', of: t.of, n }
      }
      if (t.k === 'struct') { construct(t, e.items, e.line); return t }
      if (!e.items.length) { defVal(t, e.line); return t }
      if (t.k === 'obj') { construct(t, e.items, e.line); return t }
      valFor(t, e.items[0]); return t
    }

    function ex(e: E): T {
      switch (e.t) {
        case 'num': emit(OP.CONST, k(e.ty.k === 'float' ? Math.fround(e.v) : e.v)); return e.ty
        case 'str': emit(OP.CONST, k(e.v)); return { k: 'cstr' }
        case 'id': {
          const s = find(e.n)
          if (s) { if (s.ref) { emit(s.kind === 'l' ? OP.LDL : s.kind === 'g' ? OP.LDG : OP.LDO, s.slot); emit(OP.LDP) } else load({ k: s.kind, slot: s.slot, ty: s.ty }); return s.ty }
          if (self) { if (e.n === 'this') { emit(OP.LDL, 0, OP.NEWARR, 1); return { k: 'ptr', of: { k: 'struct', name: self.name } } } const f = fieldOf(self.name, e.n); if (f) { emit(OP.LDL, 0, OP.LDF, f.i); return ftype(f.f) } }
          if (prog.consts.has(e.n)) { emit(OP.CONST, k(prog.consts.get(e.n)!)); return INTT }
          const c = lib.consts[e.n]
          if (c) { emit(OP.CONST, k(c.v)); return c.ty }
          const inst = lib.instances[e.n]
          if (inst) { checkBoard(inst.boards, inst.header, e.n, e.line); emit(OP.LDG, instSlot(e.n)); return { k: 'obj', cls: inst.cls } }
          const u = fidx.get(e.n)
          if (u) { emit(OP.CONST, k({ fn: u[0].i })); return { k: 'fn' } }
          if (lib.fns[e.n]) throw new CompileError(e.line, `${e.n} 是函数，后面要加一对圆括号`, `写成 ${e.n}()`)
          unknown(e.n, e.line)
        }
        // eslint-disable-next-line no-fallthrough
        case 'bin': {
          if (e.op === ',') { exVoid(e.l); return ex(e.r) }
          if (e.op === '&&' || e.op === '||') {
            cond(e.l); const j = jmp(e.op === '&&' ? OP.JZ : OP.JNZ)
            cond(e.r); emit(OP.BOOL); const j2 = jmp(OP.JMP)
            patch(j); emit(OP.CONST, k(e.op === '&&' ? 0 : 1)); patch(j2)
            return { k: 'bool' }
          }
          const a = ex(e.l), b = ex(e.r)
          if (['==', '!=', '<', '>', '<=', '>='].includes(e.op)) {
            if (isStrish(a) || isStrish(b)) {
              if (!(isStrish(a) || a.k === 'any') || !(isStrish(b) || b.k === 'any')) {
                if (!(b.k === 'any' || a.k === 'any')) throw new CompileError(e.line, '文字和数字不能直接比较', '用 .toInt() 把文字转成数字，或者给数字加上引号；单个字符要用单引号')
              }
              if (a.k !== 'str' && b.k !== 'str' && a.k !== 'any' && b.k !== 'any') warn(e.line, '这样比较文字不可靠', '两个 const char* 用 == 比较的是地址，不是内容。用 strcmp(a, b) == 0，或者先转成 String。')
              emit(OP.TOSTR2, TC.str, OP.TOSTR, TC.str)
            } else if (isNum(a) && isNum(b)) {
              const c = common(a, b); cvt(a, c, e.line, true); cvt(b, c, e.line)
            } else if (a.k === 'any' || b.k === 'any') { if (isNum(b) || isNum(a)) { emit(OP.WRAP2, TC.f64, OP.WRAP, TC.f64) } }
            else if (a.k === 'void' || b.k === 'void') throw new CompileError(e.line, '其中一个函数没有返回值，不能比较')
            emit({ '==': OP.EQ, '!=': OP.NE, '<': OP.LT, '>': OP.GT, '<=': OP.LE, '>=': OP.GE }[e.op]!)
            return { k: 'bool' }
          }
          return arith(e.op, a, b, e.line)
        }
        case 'un': {
          if (e.op === '++' || e.op === '--') return inc(e.e, e.op === '++' ? 1 : -1, false)
          if (e.op === '&') {
            if (e.e.t === 'id' && e.e.n in lib.instances) return ex(e.e)
            if (e.e.t === 'id' && fidx.has(e.e.n) && !find(e.e.n)) return ex(e.e)
            const l = lv(e.e); ptr(l); return { k: 'ptr', of: l.ty }
          }
          if (e.op === '*') { const l = lv(e); load(l); return l.ty }
          const t = ex(e.e)
          if (e.op === '!') { if (t.k === 'void') throw new CompileError(e.line, '这个函数没有返回值，不能取反'); emit(OP.NOT); return { k: 'bool' } }
          if (t.k === 'any') { emit(OP.ANY, TC.f64); emit(OP.NEG); return { k: 'double' } }
          if (!isNum(t)) throw new CompileError(e.line, `“${e.op}”只能用在数字上`)
          const p = isFlt(t) ? t : common(t, INTT)
          if (e.op === '-') emit(OP.NEG); else if (e.op === '~') emit(OP.BNOT); else return p
          if (!isFlt(p)) emit(OP.WRAP, tcOf(p))
          return p
        }
        case 'post': return inc(e.e, e.op === '++' ? 1 : -1, true)
        case 'asg': return asg(e, true)
        case 'cond': {
          cond(e.c); const j = jmp(OP.JZ)
          const a = ex(e.a); const save = code.length
          void save
          const ta = peekTy(e.b)
          const target = a.k === 'str' || ta?.k === 'str' ? { k: 'str' } as T : isNum(a) && ta && isNum(ta) ? (a.k === ta.k && tcOf(a) === tcOf(ta) ? a : common(a, ta)) : a
          cvt(a, target, e.line)
          const j2 = jmp(OP.JMP); patch(j)
          const b = ex(e.b); cvt(b, target, e.line); patch(j2)
          return target
        }
        case 'call': return call(e)
        case 'mem': {
          const l = lv(e); load(l); return l.ty
        }
        case 'idx': { const l = lv(e); if (l.ty.k === 'any') return l.ty; load(l); return l.ty }
        case 'cast': { const t = ex(e.e); if (t.k === 'cstr' && isNum(e.ty)) { emit(OP.CONST, k(0)); emit(OP.POP) } else if (e.ty.k !== 'cstr' && e.ty.k !== 'ptr') cvt(t, e.ty, e.line); return e.ty }
        case 'ctor': return construct(e.ty, e.args, e.line)
        case 'init': throw new CompileError(e.line, '花括号列表只能用来初始化数组或结构体')
        case 'lam': {
          const i = reserve('匿名函数', e.line, e.params.length)
          genFn(fns[i], e.params, e.body, { k: 'any' }, undefined, undefined, [...(outerScope ?? []), ...scopes])
          emit(OP.LAM, i); return { k: 'fn' }
        }
        case 'sizeof': {
          const size = (t: T): number => { switch (t.k) { case 'arr': return t.n * size(t.of); case 'int': return t.bits / 8; case 'bool': return 1; case 'float': return 4; case 'double': return 8; case 'struct': return structs.get(t.name)!.fields.reduce((s, f) => s + size(ftype(f)), 0); default: return IB / 8 } }
          let t: T | null = e.ty ?? null
          if (!t && e.e) { t = peekType(e.e); if (!t && e.e.t === 'idx') t = INTT; if (!t && e.e.t === 'str') { emit(OP.CONST, k(e.e.v.length + 1)); return INT(IB, false) } }
          emit(OP.CONST, k(size(t ?? INTT))); return INT(IB, false)
        }
      }
    }
    /** 通过试编译得到表达式类型 */
    function peekTy(e: E): T | null {
      const len = code.length, nf = fns.length, sn = nl
      try { return ex(e) } catch { return null } finally { code.length = len; fns.length = nf; nl = sn }
    }

    function inc(e: E, d: number, post: boolean): T {
      const l = lv(e)
      constCheck(l, e.line)
      if (l.ty.k === 'str') throw new CompileError(e.line, '文字不能自增')
      const kind = { l: 0, g: 1, x: 2, f: 3, p: 4, o: 5 }[l.k]
      emit(OP.INC, kind, l.slot, d, l.ty.k === 'ptr' || l.ty.k === 'cstr' ? TC.ptr : tcOf(l.ty), post ? 1 : 0)
      return l.ty
    }
    function asg(e: Extract<E, { t: 'asg' }>, keep: boolean): T {
      const l = lv(e.l)
      constCheck(l, e.line)
      if (e.op === '=') {
        if (l.ty.k === 'arr' && e.r.t !== 'init') throw new CompileError(e.line, '不能把一个值直接赋给整个数组', '要用下标指定是第几个，例如 values[0] = 1;')
        if (e.r.t === 'init') initVal(l.ty, e.r)
        else {
          const t = ex(e.r)
          if (l.ty.k === 'any' && isStrish(t)) emit(OP.TOSTR, TC.str)
          cvt(t, l.ty, e.line)
          if (t.k === 'struct' && isLv(e.r)) emit(OP.COPY)
        }
        store(l, keep); return l.ty
      }
      dupLv(l); load(l)
      const t = ex(e.r)
      const r = arith(e.op.slice(0, -1), l.ty, t, e.line)
      cvt(r, l.ty, e.line)
      store(l, keep); return l.ty
    }
    function exVoid(e: E) {
      if (e.t === 'asg') { asg(e, false); return }
      if (e.t === 'bin' && e.op === '==') warn(e.line, '这一行没有任何效果', '两个等号 == 只是在比较，不会改变变量。想赋值就用一个等号 =。')
      if (e.t === 'id' && (fidx.has(e.n) || lib.fns[e.n])) throw new CompileError(e.line, `${e.n} 后面少了一对圆括号`, `写成 ${e.n}();`)
      ex(e); emit(OP.POP)
    }

    function declare(v: VarDecl, global: boolean) {
      let t = dimT(v)
      const target = global || v.isStatic
      const sc = scopes.at(-1)!
      if (!global && sc.has(v.name)) throw new CompileError(v.line, `变量 ${v.name} 在这里已经声明过了`, '第二次使用时去掉前面的类型就行')
      let skip = -1
      let g: GlobalVar | null = null
      if (target) {
        if (global && gsym.has(v.name)) throw new CompileError(v.line, `全局变量 ${v.name} 声明了两次`)
        g = { name: v.name, ty: t, slot: globals.length, rtc: v.rtc, isConst: v.isConst, line: v.line }
        globals.push(g)
        if (!global) { // 函数内 static：只初始化一次
          const flag = globals.length
          globals.push({ name: '', ty: { k: 'bool' }, slot: flag, rtc: false, isConst: true, line: v.line })
          emit(OP.LDG, flag); skip = jmp(OP.JNZ); emit(OP.CONST, k(1), OP.STG, flag)
        }
      }
      if (v.isConst && isInt(t) && v.init?.t === 'num') localConst.set(v.name, v.init.v)
      // 先算初值，再占用槽位
      let ref = false
      if (v.ref && v.init && isLv(v.init)) { const l = lv(v.init); ptr(l); if (t.k === 'auto') t = l.ty; ref = true }
      else if (v.ctor) construct(t, v.ctor, v.line)
      else if (v.init) {
        if (v.init.t === 'init') t = initVal(t, v.init)
        else if (t.k === 'arr' && isStrish(t) && v.init.t === 'str') { const n = t.n || v.init.v.length + 1; emit(OP.CONST, k(v.init.v), OP.TOARR, n); t = { ...t, n } }
        else {
          const from = ex(v.init)
          if (from.k === 'void') throw new CompileError(v.line, '这个函数没有返回值，不能存进变量')
          if (t.k === 'auto') t = from
          else if (t.k === 'arr') throw new CompileError(v.line, '数组要用花括号来初始化', '例如 int a[] = {1, 2, 3};')
          else {
            if (isInt(t) && t.bits === 16 && t.s && v.init.t === 'num' && Math.abs(v.init.v) > 32767) warn(v.line, 'int 装不下这个数', `UNO 的 int 最大是 32767，${v.init.v} 会溢出。改用 long 或 unsigned long。`)
            cvt(from, t, v.line)
          }
          if (from.k === 'struct' && isLv(v.init)) emit(OP.COPY)
        }
      } else defVal(t, v.line)
      if (g) { g.ty = t; gsymSet(g, v, global, ref, sc); emit(OP.STG, g.slot); if (skip >= 0) patch(skip) }
      else { const s = slot(); emit(OP.STL, s); sc.set(v.name, { kind: 'l', slot: s, ty: t, ref, isConst: v.isConst, name: v.name }) }
    }
    function gsymSet(g: GlobalVar, v: VarDecl, global: boolean, ref: boolean, sc: Map<string, Sym>) {
      const s: Sym = { kind: 'g', slot: g.slot, ty: g.ty, ref, isConst: v.isConst, name: v.name }
      if (global) gsym.set(v.name, s); else sc.set(v.name, s)
    }

    function st(s: S) {
      if (s.t !== 'block' && s.t !== 'empty') emit(OP.LINE, s.line)
      switch (s.t) {
        case 'empty': return
        case 'expr': exVoid(s.e); return
        case 'decl': for (const v of s.vars) declare(v, false); return
        case 'block': { scopes.push(new Map()); const save = nl; for (const x of s.body) st(x); nl = save; scopes.pop(); return }
        case 'if': {
          cond(s.c); const j = jmp(OP.JZ); st(s.a)
          if (s.b) { const j2 = jmp(OP.JMP); patch(j); st(s.b); patch(j2) } else patch(j)
          return
        }
        case 'while': {
          const top = code.length
          cond(s.c); const j = jmp(OP.JZ)
          breaks.push([]); conts.push([])
          st(s.body)
          for (const c of conts.pop()!) code[c] = top
          emit(OP.LINE, s.line, OP.JMP, top); patch(j); for (const b of breaks.pop()!) patch(b)
          return
        }
        case 'do': {
          const top = code.length
          breaks.push([]); conts.push([])
          st(s.body)
          for (const c of conts.pop()!) patch(c)
          cond(s.c); emit(OP.JNZ, top); for (const b of breaks.pop()!) patch(b)
          return
        }
        case 'for': {
          scopes.push(new Map()); const save = nl
          if (s.init) { if (s.init.t === 'decl') for (const v of s.init.vars) declare(v, false); else if (s.init.t === 'expr') exVoid(s.init.e) }
          const top = code.length
          let j = -1
          if (s.c) { cond(s.c); j = jmp(OP.JZ) }
          breaks.push([]); conts.push([])
          st(s.body)
          for (const c of conts.pop()!) patch(c)
          emit(OP.LINE, s.line)
          if (s.step) exVoid(s.step)
          emit(OP.JMP, top); if (j >= 0) patch(j); for (const b of breaks.pop()!) patch(b)
          nl = save; scopes.pop(); return
        }
        case 'forin': {
          scopes.push(new Map()); const save = nl
          const at = ex(s.e); const arr = slot(); emit(OP.STL, arr)
          const i = slot(); emit(OP.CONST, k(0), OP.STL, i)
          const top = code.length
          emit(OP.LDL, i, OP.LDL, arr, OP.LEN, OP.LT); const j = jmp(OP.JZ)
          const el: T = at.k === 'arr' || at.k === 'ptr' ? at.of : at.k === 'str' ? INT(8, true, true) : { k: 'any' }
          const vt = s.v.ty.k === 'auto' ? el : s.v.ty
          const vs = slot()
          emit(OP.LDL, arr, OP.LDL, i)
          if (s.v.ref && !isJson(at)) emit(OP.PTRX); else { emit(OP.LDX); cvt(el, vt, s.line) }
          emit(OP.STL, vs)
          scopes.at(-1)!.set(s.v.name, { kind: 'l', slot: vs, ty: vt, ref: s.v.ref && !isJson(at), name: s.v.name })
          breaks.push([]); conts.push([])
          st(s.body)
          for (const c of conts.pop()!) patch(c)
          emit(OP.INC, 0, i, 1, TC.i32, 0, OP.POP, OP.JMP, top); patch(j); for (const b of breaks.pop()!) patch(b)
          nl = save; scopes.pop(); return
        }
        case 'switch': {
          scopes.push(new Map()); const save = nl
          const t = ex(s.e); if (!isNum(t) && t.k !== 'any') throw new CompileError(s.line, 'switch 只能判断整数或字符', '判断文字内容请用 if … else if')
          const tmp = slot(); emit(OP.STL, tmp)
          const js: number[] = []; let def = -1
          s.cases.forEach((c, i) => { if (c.v) { emit(OP.LDL, tmp); ex(c.v); emit(OP.EQ); js[i] = jmp(OP.JNZ) } else def = i })
          const jd = jmp(OP.JMP)
          breaks.push([])
          s.cases.forEach((c, i) => { if (c.v) patch(js[i]); else patch(jd); for (const x of c.body) st(x)
            const last = c.body.at(-1); const next = s.cases[i + 1]
            if (next && c.body.length && last && !endsFlow(last)) warn(c.line, '这个 case 末尾没有 break', '没有 break 就会接着执行下一个 case。如果不是故意的，在末尾补上 break;')
          })
          if (def < 0) patch(jd)
          for (const b of breaks.pop()!) patch(b)
          nl = save; scopes.pop(); return
        }
        case 'break': if (!breaks.length) throw new CompileError(s.line, 'break 只能用在循环或 switch 里'); breaks.at(-1)!.push(jmp(OP.JMP)); return
        case 'continue': if (!conts.length) throw new CompileError(s.line, 'continue 只能用在循环里'); conts.at(-1)!.push(jmp(OP.JMP)); return
        case 'return': {
          if (s.e) {
            if (ret.k === 'void') throw new CompileError(s.line, '返回类型是 void 的函数不能返回值', '把函数前面的 void 改成 int、float 等实际类型')
            if (s.e.t === 'init') initVal(ret, s.e)
            else { const t = ex(s.e); cvt(t, ret, s.line); if (t.k === 'struct' && isLv(s.e)) emit(OP.COPY) }
          } else emit(OP.CONST, k(0))
          emit(OP.RET); return
        }
      }
    }
    const endsFlow = (s: S): boolean => s.t === 'break' || s.t === 'return' || s.t === 'continue' || (s.t === 'block' && !!s.body.length && endsFlow(s.body.at(-1)!)) || (s.t === 'if' && !!s.b && endsFlow(s.a) && endsFlow(s.b))

    if (inits && self) for (const it of inits) { const f = fieldOf(self.name, it.f); if (!f) throw new CompileError(target.line, `没有叫 ${it.f} 的成员`); emit(OP.LDL, 0); valFor(ftype(f.f), it.e); emit(OP.STF, f.i) }
    if (body) st(body)
    return { emit, declare, code, done: () => { emit(OP.CONST, k(0), OP.RET); target.nl = Math.max(maxL, target.np) } }
  }

  /* 预置对象（Serial、WiFi、Wire……）按需占一个全局槽 */
  const instSlots = new Map<string, number>()
  function instSlot(name: string) {
    let s = instSlots.get(name)
    if (s === undefined) { s = globals.length; globals.push({ name: '', ty: { k: 'obj', cls: lib.instances[name].cls }, slot: s, rtc: false, isConst: true, line: 0 }); instSlots.set(name, s) }
    return s
  }

  const initI = reserve('全局变量', 1, 0)
  const init = genFn(fns[initI], [], null, { k: 'void' })
  for (const v of prog.vars) { init.emit(OP.LINE, v.line); init.declare(v, true) }

  for (const list of fidx.values()) for (const { i, d } of list) genFn(fns[i], d.params, d.body, d.ret).done()
  for (const s of prog.structs) {
    for (const m of s.methods) genFn(fns[midx.get(s.name + '.' + m.name)!.i], m.params, m.body, m.ret, s).done()
    s.ctors.forEach((c, j) => genFn(fns[midx.get(s.name + '.#' + j)!.i], c.params, c.body, { k: 'void' }, s, c.inits).done())
  }
  // lambda 在 genFn 内部生成，这里统一补上 RET
  for (const f of fns) if (f.name === '匿名函数') { f.code.push(OP.CONST, k(0), OP.RET); f.nl = Math.max(f.nl, 24) }
  // 预置对象要在其他全局变量之前就位
  const pre: number[] = []
  for (const [name, s] of instSlots) pre.push(OP.HOST, k((() => lib.instances[name].make()) as HostFn), 0, k([]), OP.STG, s)
  init.code.unshift(...pre)
  const shift = pre.length
  if (shift) relocate(init.code, shift)
  init.done()

  const mainI = reserve('主程序', 1, 0)
  const S0 = fidx.get('setup')![0].i, L0 = fidx.get('loop')![0].i
  fns[mainI].code.push(OP.CALL, S0, 0, OP.POP, OP.CALL, L0, 0, OP.POP, OP.LOOPEND, OP.JMP, 4)

  return { fns, K, globals, init: initI, setup: mainI, loop: L0, warnings, includes: [...included], pinsUsed }

  function relocate(code: number[], by: number) {
    const len: Record<number, number> = { [OP.CONST]: 1, [OP.LDL]: 1, [OP.STL]: 1, [OP.LDG]: 1, [OP.STG]: 1, [OP.LDF]: 1, [OP.STF]: 1, [OP.STFK]: 1, [OP.PTRL]: 1, [OP.PTRG]: 1, [OP.PTRF]: 1, [OP.WRAP]: 1, [OP.WRAP2]: 1, [OP.ANY]: 1, [OP.TOSTR]: 1, [OP.TOSTR2]: 1, [OP.JMP]: 1, [OP.JZ]: 1, [OP.JNZ]: 1, [OP.CALL]: 2, [OP.CALLV]: 1, [OP.HOST]: 3, [OP.METH]: 3, [OP.LINE]: 1, [OP.INC]: 5, [OP.LAM]: 1, [OP.LDO]: 1, [OP.STO]: 1, [OP.PTRO]: 1, [OP.PADD]: 1, [OP.NEWARR]: 1, [OP.TOARR]: 1, [OP.NEWCOPY]: 1 }
    for (let i = by; i < code.length; i += 1 + (len[code[i]] ?? 0)) if (code[i] === OP.JMP || code[i] === OP.JZ || code[i] === OP.JNZ) code[i + 1] += by
  }
}
