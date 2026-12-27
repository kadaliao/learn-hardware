import { CompileError, lex, type Tok } from './lexer'
import { INT, type E, type FnDecl, type Param, type Program, type S, type StructDecl, type T, type VarDecl } from './ast'

const MODS = new Set(['const', 'static', 'volatile', 'extern', 'constexpr', 'inline', 'register', 'RTC_DATA_ATTR', 'RTC_NOINIT_ATTR', 'IRAM_ATTR', 'PROGMEM', 'ICACHE_RAM_ATTR', 'mutable', 'explicit', 'virtual', 'override'])
const BIN: Record<string, number> = { '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10 }
const ASG = new Set(['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>='])
const KW = new Set(['if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default', 'break', 'continue', 'return', 'struct', 'class', 'enum', 'sizeof', 'new', 'delete'])

export type ParseEnv = { intBits: 16 | 32; classes: Set<string>; defines: Record<string, string> }

export function parse(src: string, env: ParseEnv): Program {
  const { toks, includes } = lex(src, env.defines)
  let p = 0
  const typedefs = new Map<string, T>()
  const structs = new Map<string, StructDecl>()
  const consts = new Map<string, number>()
  const enumTypes = new Set<string>()
  const IB = env.intBits
  const prog: Program = { fns: [], vars: [], structs: [], consts, includes }

  const peek = (k = 0): Tok => toks[Math.min(p + k, toks.length - 1)]
  const is = (v: string, k = 0) => { const t = peek(k); return (t.t === 'p' || t.t === 'id') && t.v === v }
  const eat = (v: string) => (is(v) ? (p++, true) : false)
  const show = (t: Tok) => (t.t === 'eof' ? '代码结尾' : t.t === 'str' ? `"${t.v}"` : String(t.v))
  /** 缺分号这类错误，真正的问题在上一个词所在的行 */
  const prevLine = () => toks[Math.max(0, p - 1)].line

  function need(v: string, where = ''): void {
    if (eat(v)) return
    const t = peek()
    if (v === ';') throw new CompileError(prevLine(), '这一行末尾少了一个分号 ;', `读到“${show(t)}”时发现上一句还没结束`)
    if (v === ')') throw new CompileError(prevLine(), `少了一个右括号 )${where}`, `读到“${show(t)}”时括号还没配对`)
    if (v === '}') throw new CompileError(prevLine(), '少了一个右花括号 }', '每个 { 都要有一个 } 与它配对')
    throw new CompileError(t.line, `这里应该是“${v}”，却读到了“${show(t)}”${where}`)
  }
  function ident(what = '名字'): string {
    const t = peek()
    if (t.t !== 'id' || KW.has(t.v)) throw new CompileError(t.line, `这里需要一个${what}，却读到了“${show(t)}”`)
    p++
    return t.v
  }

  /* —— 类型 —— */
  const BASE: Record<string, T> = {
    void: { k: 'void' }, bool: { k: 'bool' }, boolean: { k: 'bool' }, float: { k: 'float' }, double: { k: IB === 16 ? 'float' : 'double' },
    byte: INT(8, false), word: INT(16, false), String: { k: 'str' }, auto: { k: 'auto' },
    int8_t: INT(8, true), uint8_t: INT(8, false), int16_t: INT(16, true), uint16_t: INT(16, false),
    int32_t: INT(32, true), uint32_t: INT(32, false), int64_t: INT(64, true), uint64_t: INT(64, false), size_t: INT(IB, false),
    TaskHandle_t: { k: 'any' }, TickType_t: INT(32, false), BaseType_t: INT(32, true), UBaseType_t: INT(32, false), QueueHandle_t: { k: 'any' }, SemaphoreHandle_t: { k: 'any' }, gpio_num_t: INT(32, true), esp_sleep_wakeup_cause_t: INT(32, true),
    __FlashStringHelper: { k: 'cstr' },
  }
  const PRIM = new Set(['unsigned', 'signed', 'long', 'short', 'int', 'char'])

  function isTypeAt(k = 0): boolean {
    const t = peek(k)
    if (t.t !== 'id') return false
    if (MODS.has(t.v)) return isTypeAt(k + 1) || ['const', 'static', 'volatile', 'constexpr', 'extern'].includes(t.v)
    return PRIM.has(t.v) || t.v in BASE || typedefs.has(t.v) || structs.has(t.v) || enumTypes.has(t.v) || env.classes.has(t.v) || t.v === 'struct'
  }

  type Mods = { isStatic: boolean; isConst: boolean; rtc: boolean }
  function mods(m: Mods) {
    while (peek().t === 'id' && MODS.has(peek().v)) {
      const v = peek().v
      if (v === 'static') m.isStatic = true
      if (v === 'const' || v === 'constexpr') m.isConst = true
      if (v === 'RTC_DATA_ATTR') m.rtc = true
      p++
    }
  }

  function baseType(m: Mods = { isStatic: false, isConst: false, rtc: false }): T {
    mods(m)
    if (is('struct') || is('class')) p++
    const t = peek()
    if (t.t !== 'id') throw new CompileError(t.line, `这里需要一个类型，却读到了“${show(t)}”`)
    let r: T
    if (PRIM.has(t.v)) {
      let uns = false, sig = false, long = 0, short = false, chr = false
      while (peek().t === 'id' && (PRIM.has(peek().v) || peek().v === 'const')) {
        const v = peek().v
        if (v === 'unsigned') uns = true
        else if (v === 'signed') sig = true
        else if (v === 'long') long++
        else if (v === 'short') short = true
        else if (v === 'char') chr = true
        p++
      }
      r = chr ? INT(8, !uns, !uns && !sig) : INT(short ? 16 : long >= 2 ? 64 : long ? 32 : IB, !uns)
    } else if (t.v in BASE) { p++; r = BASE[t.v] }
    else if (typedefs.has(t.v)) { p++; r = typedefs.get(t.v)! }
    else if (structs.has(t.v)) { p++; r = { k: 'struct', name: t.v } }
    else if (enumTypes.has(t.v)) { p++; r = INT(IB, true) }
    else if (env.classes.has(t.v)) { p++; r = { k: 'obj', cls: t.v } }
    else throw new CompileError(t.line, `不认识的类型“${t.v}”`, tipType(t.v))
    if (is('<') && r.k === 'obj') { let d = 0; do { if (is('<')) d++; if (is('>')) d--; p++ } while (d > 0 && peek().t !== 'eof') }
    mods(m)
    return r
  }
  function tipType(v: string) {
    if (v === 'string') return '在 Arduino 里字符串类型是大写开头的 String'
    if (v === 'integer') return '整数类型写作 int'
    return undefined
  }
  function stars(ty: T): T {
    while (true) {
      if (is('*')) { p++; ty = ty.k === 'int' && ty.bits === 8 && ty.ch ? { k: 'cstr' } : { k: 'ptr', of: ty } }
      else if (is('const')) p++
      else return ty
    }
  }

  function declarators(ty0: T, m: Mods, line: number): VarDecl[] {
    const vars: VarDecl[] = []
    do {
      let ty = stars(ty0)
      const ref = eat('&')
      if (is('(') && is('*', 1)) { // 函数指针变量
        p += 2; const name = ident(); need(')'); skipParens()
        const v: VarDecl = { name, ty: { k: 'fn' }, dims: [], ref: false, line, ...m }
        if (eat('=')) v.init = assign()
        vars.push(v); continue
      }
      const nameTok = peek()
      if (nameTok.t === 'num') throw new CompileError(nameTok.line, '变量名不能以数字开头')
      const v: VarDecl = { name: ident('变量名'), ty, dims: [], ref, line: nameTok.line, ...m }
      while (eat('[')) { v.dims.push(is(']') ? null : ternary()); need(']') }
      mods(m)
      if (eat('=')) v.init = is('{') ? initList() : assign()
      else if (is('{')) v.init = initList()
      else if (is('(')) { p++; v.ctor = args(')') }
      vars.push(v)
    } while (eat(','))
    return vars
  }
  function skipParens() { need('('); let d = 1; while (d > 0) { if (peek().t === 'eof') need(')'); if (is('(')) d++; if (is(')')) d--; p++ } }

  function params(): Param[] {
    need('(')
    const ps: Param[] = []
    if (is('void') && is(')', 1)) p++
    while (!is(')')) {
      if (peek().t === 'eof') need(')')
      if (!isTypeAt()) throw new CompileError(peek().line, `参数“${show(peek())}”前面要写类型`, '例如 int pin 或 float value')
      let ty = stars(baseType())
      let ref = false
      if (is('(') && is('*', 1)) { p += 2; const nm = is(')') ? '' : ident(); need(')'); skipParens(); ps.push({ name: nm, ty: { k: 'fn' }, ref: false }); if (!eat(',')) break; continue }
      if (eat('&')) ref = true
      if (is('&&')) { p++; ref = true }
      const name = peek().t === 'id' ? ident() : ''
      while (eat('[')) { if (!is(']')) ternary(); need(']'); ty = ty.k === 'int' && ty.ch ? { k: 'cstr' } : { k: 'ptr', of: ty } }
      const pr: Param = { name, ty, ref }
      if (eat('=')) pr.def = assign()
      ps.push(pr)
      if (!eat(',')) break
    }
    need(')', '（函数的参数列表）')
    return ps
  }

  /* —— 表达式 —— */
  function args(close: string): E[] {
    const a: E[] = []
    while (!is(close)) {
      if (peek().t === 'eof') need(close)
      a.push(is('{') ? initList() : assign())
      if (!eat(',')) break
    }
    need(close)
    return a
  }
  function initList(): E {
    const line = peek().line
    need('{')
    const items: E[] = []
    while (!is('}')) {
      if (is('.') && peek(1).t === 'id' && is('=', 2)) p += 3 // .field = value，按顺序处理
      items.push(is('{') ? initList() : assign())
      if (!eat(',')) break
    }
    need('}')
    return { t: 'init', items, line }
  }
  function expr(): E {
    let e = assign()
    while (is(',')) { const line = peek().line; p++; e = { t: 'bin', op: ',', l: e, r: assign(), line } }
    return e
  }
  function assign(): E {
    const l = ternary()
    const t = peek()
    if (t.t === 'p' && ASG.has(t.v)) {
      p++
      const r = is('{') ? initList() : assign()
      if (l.t === 'num' || l.t === 'str' || l.t === 'call' && l.f.t === 'id') throw new CompileError(t.line, '等号左边必须是一个变量', '一个等号 = 是“赋值”，两个等号 == 才是“判断相等”')
      return { t: 'asg', op: t.v, l, r, line: t.line }
    }
    return l
  }
  function ternary(): E {
    const c = binary(1)
    if (is('?')) {
      const line = peek().line
      p++
      const a = assign()
      need(':')
      const b = assign()
      return { t: 'cond', c, a, b, line }
    }
    return c
  }
  function binary(min: number): E {
    let l = unary()
    while (true) {
      const t = peek()
      const pr = t.t === 'p' ? BIN[t.v] : undefined
      if (!pr || pr < min) return l
      p++
      const r = binary(pr + 1)
      l = { t: 'bin', op: t.v, l, r, line: t.line }
    }
  }
  function unary(): E {
    const t = peek()
    if (t.t === 'p') {
      if (['-', '+', '!', '~', '&', '*', '++', '--'].includes(t.v)) { p++; return { t: 'un', op: t.v, e: unary(), line: t.line } }
      if (t.v === '(' && isTypeAt(1)) {
        // (类型)表达式
        const save = p
        p++
        const ty = stars(baseType())
        if (eat(')')) return { t: 'cast', ty, e: unary(), line: t.line }
        p = save
      }
    }
    if (is('sizeof')) {
      p++
      const paren = eat('(')
      let r: E
      if (paren && isTypeAt()) r = { t: 'sizeof', ty: stars(baseType()), line: t.line }
      else r = { t: 'sizeof', e: paren ? expr() : unary(), line: t.line }
      if (paren) need(')')
      return r
    }
    return postfix(primary())
  }
  function postfix(e: E): E {
    while (true) {
      const t = peek()
      if (t.t !== 'p') return e
      if (t.v === '(') { p++; e = { t: 'call', f: e, args: args(')'), line: t.line } }
      else if (t.v === '[') { p++; const i = expr(); need(']'); e = { t: 'idx', o: e, i, line: t.line } }
      else if (t.v === '.' || t.v === '->') {
        p++
        const n = ident('成员名')
        let targ: T | undefined
        if (is('<') && ['as', 'to', 'is'].includes(n)) { p++; targ = stars(baseType()); need('>') }
        e = { t: 'mem', o: e, n, arrow: t.v === '->', targ, line: t.line }
      } else if (t.v === '++' || t.v === '--') { p++; e = { t: 'post', op: t.v, e, line: t.line } }
      else return e
    }
  }
  function primary(): E {
    const t = peek()
    const line = t.line
    if (t.t === 'num') {
      p++
      const big = !t.flt && (t.lng || Math.abs(t.v) > (IB === 16 ? 32767 : 2147483647))
      const ty: T = t.flt ? { k: IB === 16 ? 'float' : 'double' } : INT(big ? (Math.abs(t.v) > 4294967295 ? 64 : 32) : IB, !t.uns)
      return { t: 'num', v: t.v, ty, line }
    }
    if (t.t === 'chr') { p++; return { t: 'num', v: t.v, ty: INT(8, true, true), line } }
    if (t.t === 'str') { p++; return { t: 'str', v: t.v, line } }
    if (is('(')) { p++; const e = expr(); need(')'); return e }
    if (is('[')) { // lambda
      p++
      while (!is(']')) p++
      p++
      const ps = is('(') ? params() : []
      if (eat('->')) stars(baseType())
      return { t: 'lam', params: ps, body: block(), line }
    }
    if (t.t === 'id') {
      if (t.v === 'true' || t.v === 'false') { p++; return { t: 'num', v: t.v === 'true' ? 1 : 0, ty: { k: 'bool' }, line } }
      if (t.v === 'nullptr' || t.v === 'NULL') { p++; return { t: 'num', v: 0, ty: { k: 'any' }, line } }
      if (/^(static|reinterpret|const)_cast$/.test(t.v)) { p++; need('<'); const ty = stars(baseType()); need('>'); need('('); const e = expr(); need(')'); return { t: 'cast', ty, e, line } }
      if (is('::', 1)) { const a = t.v; p += 2; return { t: 'id', n: a + '::' + ident(), line } }
      if (isTypeAt() && !(enumTypes.has(t.v))) {
        const ty = stars(baseType())
        if (eat('(')) {
          const a = args(')')
          if (ty.k === 'str' || ty.k === 'obj' || ty.k === 'struct') return { t: 'ctor', ty, args: a, line }
          return { t: 'cast', ty, e: a[0] ?? { t: 'num', v: 0, ty, line }, line }
        }
        if (is('{')) { const il = initList() as Extract<E, { t: 'init' }>; return { t: 'ctor', ty, args: il.items, line } }
        if (ty.k === 'obj') return { t: 'id', n: t.v, line }
        throw new CompileError(line, `这里不该出现类型名“${t.v}”`)
      }
      if (KW.has(t.v)) throw new CompileError(line, `“${t.v}”不能出现在这里`, t.v === 'else' ? 'else 前面要紧跟着一个 if 的花括号' : undefined)
      p++
      return { t: 'id', n: t.v, line }
    }
    if (t.v === ')' || t.v === ';' || t.v === '}') throw new CompileError(line, `“${t.v}”前面好像少写了什么`, '表达式还没写完')
    throw new CompileError(line, `看不懂这里的“${show(t)}”`)
  }

  /* —— 语句 —— */
  function block(): S {
    const line = peek().line
    need('{')
    const body: S[] = []
    while (!is('}')) {
      if (peek().t === 'eof') throw new CompileError(line, '这个花括号 { 没有找到配对的 }', '检查一下是不是漏写了一个 }')
      body.push(stmt())
    }
    const end = peek().line
    p++
    return { t: 'block', body, line, end }
  }
  function declStart(): boolean {
    if (!isTypeAt()) return false
    // “String(x).length()” 这类以类型开头的表达式不是声明
    const save = p
    try { baseType(); while (is('*') || is('&') || is('const')) p++; return peek().t === 'id' || (is('(') && is('*', 1)) || (peek().t === 'num') } catch { return false } finally { p = save }
  }
  function decl(): S {
    const line = peek().line
    const m = { isStatic: false, isConst: false, rtc: false }
    const ty = baseType(m)
    return { t: 'decl', vars: declarators(ty, m, line), line }
  }
  function stmt(): S {
    const t = peek()
    const line = t.line
    if (is('{')) return block()
    if (eat(';')) return { t: 'empty', line }
    if (t.t === 'id') {
      switch (t.v) {
        case 'if': {
          p++; need('('); const c = expr(); need(')', '（if 的条件）')
          if (is(';')) throw new CompileError(line, 'if (…) 后面多了一个分号', '这个分号会让 if 什么都不做，删掉它')
          const a = stmt(); const b = eat('else') ? stmt() : undefined
          return { t: 'if', c, a, b, line }
        }
        case 'while': { p++; need('('); const c = expr(); need(')'); return { t: 'while', c, body: stmt(), line } }
        case 'do': { p++; const body = stmt(); need('while'); need('('); const c = expr(); need(')'); need(';'); return { t: 'do', c, body, line } }
        case 'for': {
          p++; need('(')
          if (declStart()) {
            const save = p
            const m = { isStatic: false, isConst: false, rtc: false }
            const ty = stars(baseType(m)); const ref = eat('&')
            if (peek().t === 'id' && is(':', 1)) { const name = ident(); p++; const e = expr(); need(')'); return { t: 'forin', v: { name, ty, dims: [], ref, line, ...m }, e, body: stmt(), line } }
            p = save
          }
          const init: S | undefined = is(';') ? undefined : declStart() ? decl() : { t: 'expr', e: expr(), line }
          need(';'); const c = is(';') ? undefined : expr()
          need(';'); const step = is(')') ? undefined : expr()
          need(')', '（for 的三段式）')
          return { t: 'for', init, c, step, body: stmt(), line }
        }
        case 'switch': {
          p++; need('('); const e = expr(); need(')'); need('{')
          const cases: { v: E | null; body: S[]; line: number }[] = []
          while (!is('}')) {
            const cl = peek().line
            if (eat('case')) { const v = ternary(); need(':'); cases.push({ v, body: [], line: cl }) }
            else if (eat('default')) { need(':'); cases.push({ v: null, body: [], line: cl }) }
            else { if (!cases.length) throw new CompileError(cl, 'switch 里的第一句必须是 case'); if (peek().t === 'eof') need('}'); cases.at(-1)!.body.push(stmt()) }
          }
          p++
          return { t: 'switch', e, cases, line }
        }
        case 'break': p++; need(';'); return { t: 'break', line }
        case 'continue': p++; need(';'); return { t: 'continue', line }
        case 'return': { p++; const e = is(';') ? undefined : is('{') ? initList() : expr(); need(';'); return { t: 'return', e, line } }
        case 'enum': enumDecl(); return { t: 'empty', line }
        case 'else': throw new CompileError(line, '这个 else 没有对应的 if', '检查前面的花括号是不是提前关闭了')
      }
    }
    if (declStart()) {
      const d = decl()
      if (is('{') || (is(')') )) throw new CompileError(line, '函数里面不能再定义函数', '上一个函数可能少了一个 }')
      need(';')
      return d
    }
    const e = expr()
    need(';')
    return { t: 'expr', e, line }
  }

  function constVal(e: E): number {
    if (e.t === 'num') return e.v
    if (e.t === 'id' && consts.has(e.n)) return consts.get(e.n)!
    if (e.t === 'un' && e.op === '-') return -constVal(e.e)
    if (e.t === 'bin') { const a = constVal(e.l), b = constVal(e.r); switch (e.op) { case '+': return a + b; case '-': return a - b; case '*': return a * b; case '<<': return a << b; case '|': return a | b } }
    throw new CompileError(e.line, '这里必须是一个固定的数字')
  }
  function enumDecl() {
    need('enum')
    const cls = eat('class') || eat('struct')
    const name = peek().t === 'id' ? ident() : ''
    if (name) enumTypes.add(name)
    if (eat(':')) baseType()
    if (eat(';')) return
    need('{')
    let v = 0
    while (!is('}')) {
      const n = ident('枚举名')
      if (eat('=')) v = constVal(ternary())
      if (!cls) consts.set(n, v)
      if (name) consts.set(name + '::' + n, v)
      v++
      if (!eat(',')) break
    }
    need('}')
    if (peek().t === 'id') { // enum X {...} state;
      const line = peek().line
      prog.vars.push(...declarators(INT(IB, true), { isStatic: false, isConst: false, rtc: false }, line))
    }
    need(';')
  }
  function structDecl() {
    const line = peek().line
    p++
    const name = ident('结构体名')
    const st: StructDecl = { name, fields: [], methods: [], ctors: [], line }
    structs.set(name, st)
    prog.structs.push(st)
    if (eat(';')) return
    need('{')
    while (!is('}')) {
      if (peek().t === 'eof') need('}')
      if ((is('public') || is('private') || is('protected')) && is(':', 1)) { p += 2; continue }
      const l = peek().line
      if (is(name) && is('(', 1)) {
        p++
        const ps = params()
        const inits: { f: string; e: E }[] = []
        if (eat(':')) do { const f = ident(); const close = is('(') ? ')' : '}'; p++; const a = args(close); inits.push({ f, e: a[0] }) } while (eat(','))
        st.ctors.push({ name, ret: { k: 'void' }, params: ps, body: is('{') ? block() : (need(';'), null), line: l, inits, self: name })
        continue
      }
      const m = { isStatic: false, isConst: false, rtc: false }
      const ty = baseType(m)
      const save = p
      const rt = stars(ty)
      eat('&')
      if (peek().t === 'id' && is('(', 1)) {
        const mn = ident(); const ps = params(); mods(m)
        st.methods.push({ name: mn, ret: rt, params: ps, body: is('{') ? block() : (need(';'), null), line: l, self: name })
        continue
      }
      p = save
      st.fields.push(...declarators(ty, m, l))
      need(';')
    }
    p++
    if (peek().t === 'id') prog.vars.push(...declarators({ k: 'struct', name }, { isStatic: false, isConst: false, rtc: false }, line))
    need(';')
  }

  /* —— 顶层 —— */
  while (peek().t !== 'eof') {
    const t = peek()
    if (eat(';')) continue
    if (is('enum')) { enumDecl(); continue }
    if ((is('struct') || is('class')) && (is('{', 2) || is(';', 2))) { structDecl(); continue }
    if (is('typedef')) {
      p++
      if (is('enum')) { p++; let nm = ''; if (peek().t === 'id') nm = ident(); need('{'); let v = 0; while (!is('}')) { const n = ident(); if (eat('=')) v = constVal(ternary()); consts.set(n, v++); if (!eat(',')) break } need('}'); const al = ident(); enumTypes.add(al); if (nm) enumTypes.add(nm); need(';'); continue }
      if (is('struct')) { const l = p; p++; const anon = is('{'); if (anon) { let d = 0, k = p; do { if (toks[k].v === '{') d++; if (toks[k].v === '}') d--; k++ } while (d > 0); const nm = toks[k]; toks.splice(k, 1); toks.splice(p, 0, nm); p = l; structDecl(); continue } p = l; const nameTok = toks[l + 1]; void nameTok; let d = 0, k = p; do { if (toks[k].v === '{') d++; if (toks[k].v === '}') d--; k++ } while (d > 0 || toks[k - 1].v !== '}'); const alias = toks[k].v; toks.splice(k, 1); structDecl(); typedefs.set(alias, { k: 'struct', name: toks[l + 1].v }); continue }
      const ty = stars(baseType()); typedefs.set(ident(), ty); need(';'); continue
    }
    if (is('using') && is('namespace', 1)) { while (!eat(';')) p++; continue }
    if (is('using')) { p++; const n = ident(); need('='); typedefs.set(n, stars(baseType())); need(';'); continue }
    if (!isTypeAt()) {
      if (t.v === '}') throw new CompileError(t.line, '多了一个右花括号 }', '前面的花括号已经全部配对了，删掉这个')
      if (t.t === 'id' && is('(', 1)) throw new CompileError(t.line, `“${t.v}(…)”不能写在函数外面`, '要执行的语句得放进 setup() 或 loop() 的花括号里；如果想定义函数，前面要写返回类型，例如 void')
      if (t.t === 'id' && peek(1).t === 'id') throw new CompileError(t.line, `不认识的类型“${t.v}”`, tipType(t.v) ?? '可能是拼写错误，或者忘了 #include 对应的库')
      if (t.t === 'id' && KW.has(t.v)) throw new CompileError(t.line, `“${t.v}”不能写在函数外面`, '把它放进 setup() 或 loop() 里，或者检查前面是不是多了一个 }')
      throw new CompileError(t.line, `“${show(t)}”出现在了函数外面`, '检查前面的花括号是不是多关了一个')
    }
    const m = { isStatic: false, isConst: false, rtc: false }
    const line = t.line
    const base = baseType(m)
    const save = p
    const rt = stars(base)
    eat('&')
    // 函数定义 / 声明
    if (peek().t === 'id' && (is('(', 1) || is('::', 1))) {
      const looksCtor = is('(', 1) && (base.k === 'obj' || base.k === 'struct' || base.k === 'str') && !(is(')', 2) || isTypeAt(2))
      if (!looksCtor) {
        const name = ident('函数名')
        if (is('::')) throw new CompileError(line, '请把成员函数直接写在 struct / class 的花括号里')
        const ps = params()
        if (is('{')) {
          if (prog.fns.some(f => f.name === name && f.body && f.params.length === ps.length)) throw new CompileError(line, `函数 ${name}() 定义了两次`, '保留一个，把两份内容合并到一起')
          const fn: FnDecl = { name, ret: rt, params: ps, body: block(), line }
          prog.fns.push(fn)
        } else {
          if (!is(';')) throw new CompileError(line, `函数 ${name}() 后面应该接一个 {`)
          p++
        }
        continue
      }
    }
    p = save
    const vs = declarators(base, m, line)
    if (is('{')) throw new CompileError(line, `“${vs.at(-1)!.name}”后面少了一对圆括号`, `定义函数要写成 void ${vs.at(-1)!.name}() { … }`)
    need(';')
    prog.vars.push(...vs)
  }
  return prog
}
