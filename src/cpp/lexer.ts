export class CompileError extends Error {
  constructor(public line: number, msg: string, public tip?: string) { super(msg) }
}

export type Tok = { t: 'num' | 'str' | 'chr' | 'id' | 'p' | 'eof'; v: any; line: number; flt?: boolean; uns?: boolean; lng?: boolean; nl?: boolean }

const PUNCT = ['<<=', '>>=', '...', '->', '++', '--', '<<', '>>', '<=', '>=', '==', '!=', '&&', '||', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '::']
const FULLWIDTH: Record<string, string> = { '；': ';', '，': ',', '（': '(', '）': ')', '｛': '{', '｝': '}', '“': '"', '”': '"', '‘': "'", '’': "'", '＝': '=', '：': ':', '【': '[', '】': ']', '！': '!' }

const ESC: Record<string, string> = { n: '\n', t: '\t', r: '\r', '0': '\0', '\\': '\\', "'": "'", '"': '"', a: '\x07', b: '\b' }

type Macro = { params: string[] | null; body: Tok[] }

export function lex(src: string, defines: Record<string, string>): { toks: Tok[]; includes: { name: string; line: number }[] } {
  const macros = new Map<string, Macro>()
  for (const [k, v] of Object.entries(defines)) macros.set(k, { params: null, body: v ? raw(v, 0) : [] })
  const includes: { name: string; line: number }[] = []
  const out: Tok[] = []
  // 条件编译：栈里存每一层当前是否生效
  const cond: { on: boolean; taken: boolean }[] = []
  const active = () => cond.every(c => c.on)

  let i = 0, line = 1
  const n = src.length
  let buf: Tok[] = []
  const flush = () => { out.push(...expand(buf, new Set())); buf = [] }

  while (i < n) {
    const c = src[i]
    if (c === '\n') { line++; i++; continue }
    if (c === ' ' || c === '\t' || c === '\r' || c === '\u00a0' || c === '\u3000') { i++; continue }
    if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue }
    if (c === '/' && src[i + 1] === '*') {
      const s = line
      i += 2
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') line++; i++ }
      if (i >= n) throw new CompileError(s, '这里的 /* 注释没有结束', '在注释末尾补上 */')
      i += 2
      continue
    }
    if (c === '#') {
      let j = i
      let text = ''
      while (j < n && src[j] !== '\n') { if (src[j] === '\\' && src[j + 1] === '\n') { j += 2; line++; continue } text += src[j++] }
      i = j
      text = text.replace(/\/\/.*$/, '').replace(/\/\*.*?\*\//g, '')
      const m = /^#\s*(\w+)\s*(.*?)\s*$/.exec(text)
      if (!m) continue
      const [, dir, rest] = m
      if (dir === 'ifdef' || dir === 'ifndef') { const on = macros.has(rest) === (dir === 'ifdef'); cond.push({ on, taken: on }); continue }
      if (dir === 'if') { const on = evalCond(rest); cond.push({ on, taken: on }); continue }
      if (dir === 'elif') { const t = cond.at(-1); if (t) { const on = !t.taken && evalCond(rest); t.on = on; t.taken ||= on } continue }
      if (dir === 'else') { const t = cond.at(-1); if (t) { t.on = !t.taken; t.taken = true } continue }
      if (dir === 'endif') { cond.pop(); continue }
      if (!active()) continue
      if (dir === 'include') {
        const q = /[<"]([^>"]+)[>"]/.exec(rest)
        if (!q) throw new CompileError(line, '#include 的写法不对', '应该写成 #include <库名.h>')
        includes.push({ name: q[1], line })
      } else if (dir === 'define') {
        flush()
        const d = /^(\w+)(\(([^)]*)\))?\s*(.*)$/.exec(rest)
        if (!d) throw new CompileError(line, '#define 后面缺少名字')
        if (d[4].endsWith(';')) throw new CompileError(line, '#define 的末尾不要加分号', '#define 是文字替换，分号会被一起替换进代码里')
        if (/^=/.test(d[4])) throw new CompileError(line, '#define 不需要等号', `写成 #define ${d[1]} ${d[4].replace(/^=\s*/, '')}`)
        macros.set(d[1], { params: d[2] !== undefined ? d[3].split(',').map(s => s.trim()).filter(Boolean) : null, body: raw(d[4], line) })
      } else if (dir === 'undef') { flush(); macros.delete(rest) }
      continue
    }
    if (!active()) { i++; continue }
    const [tok, ni, nl] = one(src, i, line)
    i = ni
    line = nl
    // 相邻字符串字面量自动拼接
    const prev = buf.at(-1)
    if (tok.t === 'str' && prev?.t === 'str') prev.v += tok.v
    else buf.push(tok)
  }
  flush()
  out.push({ t: 'eof', v: null, line })
  return { toks: out, includes }

  function evalCond(s: string): boolean {
    const x = s.replace(/defined\s*\(?\s*(\w+)\s*\)?/g, (_, k) => (macros.has(k) ? '1' : '0'))
    return x.split('||').some(o => o.split('&&').every(a => { const t = a.trim().replace(/^\(|\)$/g, ''); return t.startsWith('!') ? !Number(t.slice(1)) : !!Number(t) }))
  }

  function expand(list: Tok[], hide: Set<string>): Tok[] {
    const res: Tok[] = []
    for (let k = 0; k < list.length; k++) {
      const t = list[k]
      const m = t.t === 'id' && !hide.has(t.v) ? macros.get(t.v) : undefined
      if (!m) { res.push(t); continue }
      const h2 = new Set(hide).add(t.v)
      if (m.params === null) { res.push(...expand(m.body.map(b => ({ ...b, line: t.line })), h2)); continue }
      if (list[k + 1]?.v !== '(') { res.push(t); continue }
      const args: Tok[][] = [[]]
      let depth = 0, j = k + 1
      for (; j < list.length; j++) {
        const u = list[j]
        if (u.t === 'p' && u.v === '(') { if (depth++ === 0) continue }
        if (u.t === 'p' && u.v === ')') { if (--depth === 0) break }
        if (u.t === 'p' && u.v === ',' && depth === 1) { args.push([]); continue }
        args.at(-1)!.push(u)
      }
      k = j
      const body: Tok[] = []
      for (const b of m.body) {
        const p = b.t === 'id' ? m.params.indexOf(b.v) : -1
        if (p >= 0) body.push(...(args[p] ?? [])); else body.push({ ...b, line: t.line })
      }
      res.push(...expand(body, h2))
    }
    return res
  }
}

function raw(s: string, line: number): Tok[] {
  const r: Tok[] = []
  let i = 0
  while (i < s.length) {
    if (/\s/.test(s[i])) { i++; continue }
    const [t, ni] = one(s, i, line)
    r.push({ ...t, line })
    i = ni
  }
  return r
}

function one(src: string, i: number, line: number): [Tok, number, number] {
  const c = src[i]
  const start = line
  if (FULLWIDTH[c]) throw new CompileError(line, `这里用了中文标点“${c}”`, `代码里要用英文标点 ${FULLWIDTH[c]}，切换到英文输入法再打一遍`)
  if (c === 'R' && src[i + 1] === '"') {
    const m = /^R"([^(]*)\(/.exec(src.slice(i, i + 40))
    if (m) {
      const end = src.indexOf(')' + m[1] + '"', i)
      if (end < 0) throw new CompileError(line, '原始字符串 R"( … )" 没有结束')
      const body = src.slice(i + m[0].length, end)
      return [{ t: 'str', v: body, line }, end + m[1].length + 2, line + body.split('\n').length - 1]
    }
  }
  if (/[A-Za-z_]/.test(c)) {
    let j = i
    while (j < src.length && /[A-Za-z0-9_]/.test(src[j])) j++
    return [{ t: 'id', v: src.slice(i, j), line }, j, line]
  }
  if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] ?? ''))) {
    const m = /^(0[xX][0-9a-fA-F']+|0[bB][01']+|(?:\d[\d']*\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)([uUlLfF]*)/.exec(src.slice(i))!
    const body = m[1].replace(/'/g, '')
    const suf = m[2].toLowerCase()
    const hex = /^0[xb]/i.test(body)
    const flt = !hex && (/[.eE]/.test(body) || suf.includes('f'))
    let v = Number(body)
    if (!hex && !flt && /^0\d+$/.test(body)) v = parseInt(body, 8)
    const next = src[i + m[0].length]
    if (next && /[A-Za-z_]/.test(next)) throw new CompileError(line, `“${/^\w+/.exec(src.slice(i))![0]}” 不是合法的数字或名字`, '名字不能以数字开头')
    return [{ t: 'num', v, line, flt, uns: suf.includes('u') || (hex && v > 0x7fffffff), lng: suf.includes('l') }, i + m[0].length, line]
  }
  if (c === '"' || c === "'") {
    let j = i + 1, s = ''
    while (j < src.length && src[j] !== c) {
      if (src[j] === '\n') throw new CompileError(start, `字符串缺少结尾的 ${c}`, '一对引号要写在同一行里')
      if (src[j] === '\\') {
        const e = src[j + 1]
        if (e === 'x') { const h = /^[0-9a-fA-F]{1,2}/.exec(src.slice(j + 2)); s += String.fromCharCode(parseInt(h?.[0] ?? '0', 16)); j += 2 + (h?.[0].length ?? 0); continue }
        s += ESC[e] ?? e
        j += 2
      } else s += src[j++]
    }
    if (j >= src.length) throw new CompileError(start, `字符串缺少结尾的 ${c}`)
    if (c === "'") return [{ t: 'chr', v: s.codePointAt(0) ?? 0, line }, j + 1, line]
    return [{ t: 'str', v: s, line }, j + 1, line]
  }
  for (const p of PUNCT) if (src.startsWith(p, i)) return [{ t: 'p', v: p, line }, i + p.length, line]
  if ('+-*/%=<>!&|^~?:;,.(){}[]'.includes(c)) return [{ t: 'p', v: c, line }, i + 1, line]
  throw new CompileError(line, `不认识的字符“${c}”`, c.charCodeAt(0) > 127 ? '代码里（除了注释和引号内）只能用英文字符' : undefined)
}
