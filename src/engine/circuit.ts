/**
 * 电路求解器：改进节点分析（MNA）+ 牛顿迭代 + 后向欧拉。
 * 所有电压源都写成诺顿等效（带内阻），所以矩阵只有节点方程，没有额外的支路变量。
 */

export type Dynamic = {
  /** 每次牛顿迭代都会调用，把线性化后的导纳写进矩阵 */
  stamp: (s: Solver) => void
  /** 步进结束后更新内部状态（电容电压、电感电流、马达转速……） */
  commit?: (s: Solver) => void
  nonlinear?: boolean
}

const GMIN = 1e-10

export class Solver {
  names: string[] = []
  index = new Map<string, number>()
  n = 0
  dt = 1e-4
  time = 0
  G = new Float64Array(0)
  I = new Float64Array(0)
  V = new Float64Array(0)
  private A = new Float64Array(0)
  private b = new Float64Array(0)
  elements: Dynamic[] = []
  iterations = 0
  converged = true

  constructor(public ref: string) {
    this.index.set(ref, -1)
  }

  node(name: string): number {
    const i = this.index.get(name)
    if (i !== undefined) return i
    const k = this.names.length
    this.names.push(name)
    this.index.set(name, k)
    return k
  }

  finalize() {
    this.n = this.names.length
    this.G = new Float64Array(this.n * this.n)
    this.A = new Float64Array(this.n * this.n)
    this.I = new Float64Array(this.n)
    this.b = new Float64Array(this.n)
    this.V = new Float64Array(this.n)
  }

  v(i: number) {
    return i < 0 ? 0 : this.V[i]
  }

  voltage(name: string): number {
    const i = this.index.get(name)
    return i === undefined ? NaN : this.v(i)
  }

  /** 两点之间的电导 */
  g(a: number, b: number, g: number) {
    const { G, n } = this
    if (a >= 0) G[a * n + a] += g
    if (b >= 0) G[b * n + b] += g
    if (a >= 0 && b >= 0) {
      G[a * n + b] -= g
      G[b * n + a] -= g
    }
  }

  /** 从 a 流向 b 的电流源 */
  i(a: number, b: number, i: number) {
    if (a >= 0) this.I[a] -= i
    if (b >= 0) this.I[b] += i
  }

  /** 压控电流源：a→b 的电流 = gm * (V(c) - V(d)) */
  gm(a: number, b: number, c: number, d: number, gm: number) {
    const { G, n } = this
    if (a >= 0 && c >= 0) G[a * n + c] += gm
    if (a >= 0 && d >= 0) G[a * n + d] -= gm
    if (b >= 0 && c >= 0) G[b * n + c] -= gm
    if (b >= 0 && d >= 0) G[b * n + d] += gm
  }

  /** 带内阻的电压源（诺顿等效）：pos 相对 neg 为 volts */
  source(pos: number, neg: number, volts: number, r: number) {
    this.g(pos, neg, 1 / r)
    this.i(neg, pos, volts / r)
  }

  private lu(): boolean {
    const { n, A, b } = this
    for (let k = 0; k < n; k++) {
      let p = k
      let m = Math.abs(A[k * n + k])
      for (let r = k + 1; r < n; r++) {
        const x = Math.abs(A[r * n + k])
        if (x > m) { m = x; p = r }
      }
      if (m < 1e-18) return false
      if (p !== k) {
        for (let c = k; c < n; c++) {
          const t = A[k * n + c]; A[k * n + c] = A[p * n + c]; A[p * n + c] = t
        }
        const t = b[k]; b[k] = b[p]; b[p] = t
      }
      const d = 1 / A[k * n + k]
      for (let r = k + 1; r < n; r++) {
        const f = A[r * n + k] * d
        if (f === 0) continue
        for (let c = k + 1; c < n; c++) A[r * n + c] -= f * A[k * n + c]
        b[r] -= f * b[k]
      }
    }
    for (let r = n - 1; r >= 0; r--) {
      let s = b[r]
      for (let c = r + 1; c < n; c++) s -= A[r * n + c] * b[c]
      b[r] = s / A[r * n + r]
    }
    return true
  }

  /** 求解一步。返回是否收敛 */
  solve(maxIter = 60): boolean {
    const { n } = this
    if (n === 0) return true
    let ok = false
    for (let it = 0; it < maxIter; it++) {
      this.iterations = it + 1
      this.G.fill(0)
      this.I.fill(0)
      for (let k = 0; k < n; k++) this.G[k * n + k] = GMIN
      for (const e of this.elements) e.stamp(this)
      this.A.set(this.G)
      this.b.set(this.I)
      if (!this.lu()) break
      let err = 0
      // 迭代次数多了就加阻尼，防止在非线性拐点来回跳
      const damp = it < 12 ? 1 : it < 30 ? 0.5 : 0.25
      for (let k = 0; k < n; k++) {
        const d = this.b[k] - this.V[k]
        if (Math.abs(d) > err) err = Math.abs(d)
        this.V[k] += d * damp
      }
      if (err < 1e-5) { ok = true; break }
    }
    this.converged = ok
    return ok
  }

  step(dt: number): boolean {
    this.dt = dt
    const ok = this.solve()
    for (const e of this.elements) e.commit?.(this)
    this.time += dt
    return ok
  }
}

/** 二极管（含串联电阻）的隐式伏安特性：给定端电压，返回电流和微分电导 */
export function diodeIV(v: number, is: number, nvt: number, rs: number): [number, number] {
  if (v <= 0) {
    const g = is / nvt
    return [v * g, g + 1e-12]
  }
  // 解 v = i*rs + nvt*ln(i/is + 1)，对 x = ln(i/is + 1) 用牛顿法，单调且稳定
  let x = Math.min(v / nvt, Math.log(v / rs / is + 1))
  for (let k = 0; k < 30; k++) {
    const e = Math.exp(x)
    const f = (e - 1) * is * rs + nvt * x - v
    const d = f / (e * is * rs + nvt)
    x -= d
    if (Math.abs(d) < 1e-9) break
  }
  const i = is * (Math.exp(x) - 1)
  const gd = (i + is) / nvt
  return [i, 1 / (1 / gd + rs)]
}

export function stampDiode(s: Solver, a: number, k: number, is: number, nvt: number, rs: number): number {
  const v = s.v(a) - s.v(k)
  const [i, g] = diodeIV(v, is, nvt, rs)
  s.g(a, k, g)
  s.i(a, k, i - g * v)
  return i
}

/** 由“20mA 时的正向压降”反推 LED 的饱和电流 */
export function ledIs(vf: number, nvt = 0.05, rs = 8) {
  return 0.02 / (Math.exp((vf - 0.02 * rs) / nvt) - 1)
}
