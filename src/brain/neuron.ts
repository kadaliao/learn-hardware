/** 程序化生长的神经元。形态参考卡哈尔（Ramón y Cajal）手绘的锥体细胞。 */
export type Seg = { x0: number; y0: number; x1: number; y1: number; w: number; g: number }
export type Morph = { soma: Path2D; segs: Seg[]; r: number }

export function rng(seed: string) { let h = 1779033703 ^ seed.length; for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19) } let a = h >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

/** g 是“什么时候长出来”的门槛（0–1）：掌握度超过它，这一段才存在 */
export function grow(id: string, r: number): Morph {
  const R = rng(id), segs: Seg[] = []
  const base = R() * Math.PI * 2, N = 6 + Math.floor(R() * 3)
  const pts: [number, number][] = []
  const branch = (x: number, y: number, a: number, w: number, len: number, depth: number, g: number) => {
    const n = 5 + Math.floor(R() * 4)
    let bend = (R() - 0.5) * 0.16
    for (let i = 0; i < n; i++) {
      bend += (R() - 0.5) * 0.12; a += bend
      const l = (len / n) * (0.8 + R() * 0.4), nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l, gg = g + (i / n) * 0.16
      segs.push({ x0: x, y0: y, x1: nx, y1: ny, w: w * (1 - (i / n) * 0.45), g: gg })
      // 树突棘：学得越深，刺越密
      if (depth > 0 && R() < 0.55) { const s = a + (R() < 0.5 ? 1 : -1) * (1.2 + R() * 0.5), sl = 1.6 + R() * 2.2; segs.push({ x0: nx, y0: ny, x1: nx + Math.cos(s) * sl, y1: ny + Math.sin(s) * sl, w: 0.55, g: Math.min(0.96, gg + 0.3 + R() * 0.3) }) }
      x = nx; y = ny
      if (depth < 3 && i > 1 && R() < 0.34) branch(x, y, a + (R() < 0.5 ? 1 : -1) * (0.5 + R() * 0.5), w * 0.58, len * (0.5 + R() * 0.25), depth + 1, Math.min(0.9, gg + 0.12))
    }
    if (depth < 3) { const f = 0.35 + R() * 0.3; branch(x, y, a + f, w * 0.52, len * 0.58, depth + 1, Math.min(0.92, g + 0.24)); if (R() < 0.8) branch(x, y, a - f, w * 0.48, len * 0.52, depth + 1, Math.min(0.94, g + 0.3)) }
  }
  for (let i = 0; i < N; i++) {
    const a = base + (i / N) * Math.PI * 2 + (R() - 0.5) * 0.5, big = i === 0
    pts.push([Math.cos(a) * r * (big ? 1.5 : 1.08), Math.sin(a) * r * (big ? 1.5 : 1.08)])
    branch(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85, a, big ? r * 0.42 : r * 0.28, r * (big ? 3.4 : 2.1 + R() * 0.9), big ? 0 : 1, i === 0 ? 0 : 0.04 + (i / N) * 0.22)
  }
  const soma = new Path2D()
  pts.forEach(([x, y], i) => { const [px, py] = pts[(i + 1) % pts.length], mx = (x + px) / 2 * 0.72, my = (y + py) / 2 * 0.72; if (i === 0) soma.moveTo(x, y); soma.quadraticCurveTo(mx, my, px, py) })
  soma.closePath()
  return { soma, segs, r }
}

export type Axon = { pts: [number, number][]; len: number; boutons: { x: number; y: number; r: number; g: number; sx: number; sy: number }[] }
/** 从 a 的胞体长向 b，末梢在 b 的附近散开成突触小结 */
export function axon(key: string, ax: number, ay: number, bx: number, by: number, ra: number, rb: number): Axon {
  const R = rng(key), dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L
  const bow = (R() - 0.5) * L * 0.34, w1 = (R() - 0.5) * L * 0.12
  const t0 = ra / L, t1 = 1 - (rb * 1.9) / L
  const pts: [number, number][] = []
  const N = Math.max(14, Math.round(L / 7))
  for (let i = 0; i <= N; i++) { const t = t0 + (t1 - t0) * (i / N), k = Math.sin(Math.PI * t) * bow + Math.sin(Math.PI * 2 * t) * w1 + (i > 0 && i < N ? (R() - 0.5) * 1.6 : 0); pts.push([ax + dx * t + nx * k, ay + dy * t + ny * k]) }
  let len = 0
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
  const [ex, ey] = pts[N]
  const base = Math.atan2(by - ey, bx - ex)
  const boutons = Array.from({ length: 26 }, (_, i) => { const back = Math.floor(R() * 5), [sx, sy] = pts[Math.max(0, N - back)]; const a = base + (R() - 0.5) * 2.3, d = rb * (0.5 + R() * 1.25); return { sx, sy, x: sx + Math.cos(a) * d, y: sy + Math.sin(a) * d, r: 1.3 + R() * 1.2, g: i } })
  return { pts, len, boutons }
}

/* ————— 绘制 ————— */
const mix = (a: string, b: string, t: number) => { const p = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join()})` }
export { mix }
/** m：掌握度 0–1；stain：染色程度（新鲜度） */
export function drawNeuron(x: CanvasRenderingContext2D, M: Morph, cx: number, cy: number, k: number, m: number, color: string, stain: number, hot = 0) {
  x.save(); x.translate(cx, cy); x.scale(k, k)
  const learned = m > 0.01, g = learned ? 0.24 + m * 0.78 : 0.27
  const col = learned ? mix('#b77f97', color, 0.25 + 0.75 * stain) : '#23244a'
  x.strokeStyle = col; x.fillStyle = col; x.lineCap = 'round'; x.globalAlpha *= learned ? 1 : 0.5
  const buckets = new Map<number, Path2D>()
  for (const s of M.segs) {
    if (s.g > g) continue
    const near = Math.min(1, (g - s.g) / 0.1) // 正在生长的末梢由细变粗
    const w = Math.max(0.35, Math.round(s.w * (learned ? 0.62 + m * 0.5 : 0.36) * (0.4 + 0.6 * near) * 4) / 4)
    let p = buckets.get(w); if (!p) buckets.set(w, (p = new Path2D()))
    p.moveTo(s.x0, s.y0); p.lineTo(s.x1, s.y1)
  }
  for (const [w, p] of buckets) { x.lineWidth = w; x.stroke(p) }
  if (learned) { x.fill(M.soma); x.fillStyle = mix('#ffffff', '#ffd02e', hot); x.globalAlpha *= 0.92; x.beginPath(); x.arc(0, 0, M.r * 0.34, 0, 7); x.fill() }
  else { x.lineWidth = 1; x.fillStyle = '#f7dde0'; x.globalAlpha *= 2; x.fill(M.soma); x.stroke(M.soma) }
  x.restore()
}
/** 沿轴突取点 */
export function along(A: Axon, t: number): [number, number] {
  let d = t * A.len
  for (let i = 1; i < A.pts.length; i++) { const [x0, y0] = A.pts[i - 1], [x1, y1] = A.pts[i], l = Math.hypot(x1 - x0, y1 - y0); if (d <= l) return [x0 + ((x1 - x0) * d) / l, y0 + ((y1 - y0) * d) / l]; d -= l }
  return A.pts[A.pts.length - 1]
}
const trace = (x: CanvasRenderingContext2D, pts: [number, number][], upto = 1) => {
  const n = Math.max(2, Math.ceil(pts.length * upto))
  x.beginPath(); x.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < n - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; x.quadraticCurveTo(pts[i][0], pts[i][1], mx, my) }
  if (n > 1) x.lineTo(pts[n - 1][0], pts[n - 1][1])
}
export function drawAxon(x: CanvasRenderingContext2D, A: Axon, s: number, ca: string, cb: string, stain: number, scale = 1, upto = 1) {
  if (s <= 0) { x.save(); x.strokeStyle = '#23244a'; x.globalAlpha *= 0.2; x.lineWidth = 0.9 * scale; x.setLineDash([1.5 * scale, 4 * scale]); x.lineCap = 'round'; trace(x, A.pts); x.stroke(); x.restore(); return }
  const [x0, y0] = A.pts[0], [x1, y1] = A.pts[A.pts.length - 1], gr = x.createLinearGradient(x0, y0, x1, y1)
  const a = mix('#b77f97', ca, 0.25 + 0.75 * stain), b = mix('#b77f97', cb, 0.25 + 0.75 * stain)
  gr.addColorStop(0, a); gr.addColorStop(0.55, a); gr.addColorStop(1, b)
  x.save(); x.strokeStyle = gr; x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = (0.9 + Math.min(2.8, Math.log2(1 + s) * 0.52)) * scale
  trace(x, A.pts, upto); x.stroke()
  if (upto >= 1) {
    const n = Math.min(A.boutons.length, s)
    x.lineWidth = 0.8 * scale; x.fillStyle = b; x.strokeStyle = b
    for (let i = 0; i < n; i++) { const q = A.boutons[i], f = Math.min(1, n - i); x.beginPath(); x.moveTo(q.sx, q.sy); x.quadraticCurveTo((q.sx + q.x) / 2 + (q.y - q.sy) * 0.2, (q.sy + q.y) / 2 - (q.x - q.sx) * 0.2, q.x, q.y); x.stroke(); x.beginPath(); x.arc(q.x, q.y, q.r * scale * f, 0, 7); x.fill() }
  }
  x.restore()
}
