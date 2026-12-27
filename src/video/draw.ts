export const K = { ink: '#1b1c3d', silk: '#fffdfb', volt: '#ffd02e', red: '#ff5a45', pink: '#f1c9cf', teal: '#38cfd6', green: '#54d487', blue: '#6fa4ff', orange: '#ff9550', copper: '#d3964a', grey: '#b9bcc8' }
type X = CanvasRenderingContext2D
export const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
export const ease = (p: number) => { p = cl(p); return p * p * (3 - 2 * p) }
export const pop = (p: number) => { p = cl(p); return p === 0 ? 0 : 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2) }
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const box = (x: X, X0: number, Y: number, W: number, H: number, r: number, f?: string | null, s?: string, w = 4) => { x.beginPath(); x.roundRect(X0, Y, W, H, r); if (f) { x.fillStyle = f; x.fill() } if (s) { x.strokeStyle = s; x.lineWidth = w; x.stroke() } }
export const disc = (x: X, X0: number, Y: number, r: number, f?: string | null, s?: string, w = 4) => { x.beginPath(); x.arc(X0, Y, Math.max(0, r), 0, 7); if (f) { x.fillStyle = f; x.fill() } if (s) { x.strokeStyle = s; x.lineWidth = w; x.stroke() } }
export const path = (x: X, p: number[], s: string, w = 6, dash?: number[]) => { x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.strokeStyle = s; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; if (dash) x.setLineDash(dash); x.stroke(); x.setLineDash([]) }
export const T = (x: X, s: string, X0: number, Y: number, size = 34, f = K.silk, al: CanvasTextAlign = 'center', fam: 'b' | 'd' | 'c' = 'b', w = 500) => { x.font = `${fam === 'b' ? w : 400} ${size}px ${fam === 'd' ? '"Zhuque","FangSong",serif' : fam === 'c' ? '"Red Hat Mono Variable",Menlo,monospace' : '"PingFang SC","Noto Sans SC",sans-serif'}`; x.fillStyle = f; x.textAlign = al; x.fillText(s, X0, Y); const m = x.measureText(s).width; x.textAlign = 'left'; return m }
export const glow = (x: X, X0: number, Y: number, r: number, c: string, a = 1) => { if (a <= 0.01) return; const g = x.createRadialGradient(X0, Y, 0, X0, Y, r); g.addColorStop(0, c); g.addColorStop(1, c.length === 7 ? c + '00' : 'transparent'); x.save(); x.globalAlpha *= cl(a); x.fillStyle = g; x.beginPath(); x.arc(X0, Y, r, 0, 7); x.fill(); x.restore() }
export const fade = (x: X, a: number, f: () => void) => { if (a <= 0.005) return; x.save(); x.globalAlpha *= cl(a); f(); x.restore() }
export const at = (x: X, X0: number, Y: number, k: number, f: () => void, rot = 0) => { if (k <= 0.001) return; x.save(); x.translate(X0, Y); x.scale(k, k); if (rot) x.rotate(rot); f(); x.restore() }
/** 沿折线取点 */
export function along(p: number[], d: number): [number, number] {
  let L = 0; const s: number[] = []; for (let i = 2; i < p.length; i += 2) { const l = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); s.push(l); L += l }
  d = ((d % L) + L) % L
  for (let i = 0; i < s.length; i++) { if (d <= s[i]) { const k = d / s[i]; return [lerp(p[i * 2], p[i * 2 + 2], k), lerp(p[i * 2 + 1], p[i * 2 + 3], k)] } d -= s[i] }
  return [p[0], p[1]]
}
export const plen = (p: number[]) => { let L = 0; for (let i = 2; i < p.length; i += 2) L += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return L }
/** 导线：深色外皮，里面跑着黄色的电 */
export function wire(x: X, p: number[], off: number, c: string = K.ink, w = 16, flow = 1, gap = 46) { path(x, p, c, w); if (flow > 0.01) { const L = plen(p); for (let d = ((off % gap) + gap) % gap; d < L; d += gap) { const [a, b] = along(p, d); x.globalAlpha = Math.min(1, flow); disc(x, a, b, w * 0.27, K.volt); x.globalAlpha = 1 } } }
export function battery(x: X, X0: number, Y: number, label = '5V', k = 1) { at(x, X0, Y, k, () => { box(x, -58, -92, 116, 184, 14, K.ink); box(x, -22, -108, 44, 18, 5, K.grey); box(x, -46, -80, 92, 56, 8, K.volt); box(x, -46, -18, 92, 98, 8, K.silk); T(x, '+', 0, -40, 44, K.ink, 'center', 'b', 700); T(x, label, 0, 46, 34, K.ink, 'center', 'b', 700) }) }
export function lamp(x: X, X0: number, Y: number, b: number, c: string = K.volt, k = 1, dead = false) { at(x, X0, Y, k, () => { glow(x, 0, -20, 230, c, b * 0.75); box(x, -30, 34, 60, 44, 8, K.grey); path(x, [-26, 50, 26, 50], '#8d91a0', 4); path(x, [-26, 64, 26, 64], '#8d91a0', 4); disc(x, 0, -20, 66, dead ? '#3a3540' : K.silk); x.globalAlpha *= 0.12 + 0.88 * cl(b); disc(x, 0, -20, 66, dead ? '#3a3540' : c); x.globalAlpha = 1; path(x, [-20, 26, -14, -12, 0, 4, 14, -12, 20, 26], dead ? '#000' : K.ink, 5) }) }
export function led(x: X, X0: number, Y: number, b: number, c: string = K.red, k = 1, dead = false) { at(x, X0, Y, k, () => { glow(x, 0, -30, 200, c, b * 0.85); path(x, [-18, 40, -18, 120], K.grey, 7); path(x, [18, 40, 18, 100], K.grey, 7); x.beginPath(); x.moveTo(-46, 40); x.lineTo(-46, -36); x.arc(0, -36, 46, Math.PI, 0); x.lineTo(46, 40); x.closePath(); const A = x.globalAlpha; x.fillStyle = dead ? '#3a3036' : '#4a3242'; x.fill(); x.fillStyle = dead ? '#3a3036' : c; x.globalAlpha = A * (0.45 + 0.55 * cl(b)); x.fill(); x.globalAlpha = A; box(x, -54, 30, 108, 18, 6, dead ? '#2a2228' : c); if (!dead) { x.globalAlpha = A * 0.55; disc(x, -18, -44, 10, '#fff'); x.globalAlpha = A } }) }
export function chip(x: X, X0: number, Y: number, w: number, h: number, name: string, pins = 6, c: string = K.ink) { for (let i = 0; i < pins; i++) { const px = X0 - w / 2 + (w * (i + 0.5)) / pins; box(x, px - 8, Y - h / 2 - 20, 16, 24, 3, K.grey); box(x, px - 8, Y + h / 2 - 4, 16, 24, 3, K.grey) } box(x, X0 - w / 2, Y - h / 2, w, h, 10, c); disc(x, X0 - w / 2 + 22, Y + h / 2 - 22, 7, '#4a4c78'); T(x, name, X0, Y + 12, 34, K.silk, 'center', 'b', 600) }
export function fan(x: X, X0: number, Y: number, a: number, k = 1, c: string = K.orange) { at(x, X0, Y, k, () => { disc(x, 0, 0, 104, null, K.silk, 7); for (let i = 0; i < 3; i++) { x.save(); x.rotate(a + (i * Math.PI * 2) / 3); x.beginPath(); x.ellipse(48, 6, 48, 25, 0.22, 0, 7); x.fillStyle = c; x.fill(); x.restore() } disc(x, 0, 0, 18, K.silk) }) }
export function resistor(x: X, X0: number, Y: number, k = 1, hot = 0) { at(x, X0, Y, k, () => { path(x, [-130, 0, 130, 0], K.grey, 9); x.beginPath(); x.moveTo(-72, 0); x.bezierCurveTo(-72, -40, -32, -34, -20, -26); x.lineTo(20, -26); x.bezierCurveTo(32, -34, 72, -40, 72, 0); x.bezierCurveTo(72, 40, 32, 34, 20, 26); x.lineTo(-20, 26); x.bezierCurveTo(-32, 34, -72, 40, -72, 0); x.fillStyle = '#ecd6ad'; x.fill(); [['#d23a2e', -50], ['#d23a2e', -14], ['#7a4a21', 10], ['#c9a43a', 46]].forEach(([c, X]) => { x.fillStyle = c as string; const e = Math.abs(+X) > 30; x.fillRect(+X - 6, e ? -31 : -26, 12, e ? 62 : 52) }); if (hot > 0) glow(x, 0, 0, 110, '#ff5a45', hot * 0.6) }) }
export function button(x: X, X0: number, Y: number, down: boolean, k = 1) { at(x, X0, Y, k, () => { box(x, -62, -62, 124, 124, 14, K.ink); disc(x, 0, 0, 44, '#a8241f'); disc(x, 0, down ? 0 : -8, 42, K.red) }) }
export const code = (x: X, s: string, X0: number, Y: number, size = 40, bg: string = K.silk, f: string = K.ink) => { x.font = `500 ${size}px "Red Hat Mono Variable",Menlo,monospace`; const w = x.measureText(s).width; box(x, X0 - w / 2 - 26, Y - size * 0.95, w + 52, size * 1.62, 8, bg); T(x, s, X0, Y + size * 0.22, size, f, 'center', 'c'); return w }
export const arrow = (x: X, x0: number, y0: number, x1: number, y1: number, c: string = K.silk, w = 7) => { const a = Math.atan2(y1 - y0, x1 - x0); path(x, [x0, y0, x1, y1], c, w); path(x, [x1 - 22 * Math.cos(a - 0.5), y1 - 22 * Math.sin(a - 0.5), x1, y1, x1 - 22 * Math.cos(a + 0.5), y1 - 22 * Math.sin(a + 0.5)], c, w) }
export const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }
/** 芯片的表情：on 醒着，off 睡着，dizzy 晕了，wow 吓一跳 */
export function face(x: X, X0: number, Y: number, mood: 'on' | 'off' | 'dizzy' | 'wow', k = 1, lx = 0, ly = 0) {
  at(x, X0, Y, k, () => {
    for (const e of [-46, 46]) {
      if (mood === 'off') { x.beginPath(); x.arc(e, 0, 20, 0.3, Math.PI - 0.3); x.strokeStyle = K.silk; x.lineWidth = 7; x.stroke() }
      else if (mood === 'dizzy') { path(x, [e - 15, -15, e + 15, 15], K.silk, 8); path(x, [e + 15, -15, e - 15, 15], K.silk, 8) }
      else { disc(x, e, 0, mood === 'wow' ? 30 : 25, '#fff'); disc(x, e + lx, ly, mood === 'wow' ? 8 : 12, K.ink) }
    }
    if (mood === 'wow') disc(x, 0, 48, 11, K.silk); else path(x, mood === 'dizzy' ? [-20, 52, -8, 44, 6, 52, 20, 44] : [-18, 44, 0, 54, 18, 44], K.silk, 6)
  })
}
/** 说话的气泡。tail：尾巴朝左 -1，朝右 1，朝下 0 */
export function bubble(x: X, X0: number, Y: number, s: string, tail: -1 | 0 | 1 = 0, size = 36, c: string = K.silk, f: string = K.ink) {
  x.font = `600 ${size}px "PingFang SC","Noto Sans SC",sans-serif`; const w = x.measureText(s).width + size * 1.3, h = size * 1.85
  x.beginPath(); if (tail) { x.moveTo(X0 + (tail * w) / 2 - tail * 8, Y - 14); x.lineTo(X0 + (tail * w) / 2 + tail * 26, Y + 6); x.lineTo(X0 + (tail * w) / 2 - tail * 8, Y + 14) } else { x.moveTo(X0 - 15, Y + h / 2 - 4); x.lineTo(X0, Y + h / 2 + 24); x.lineTo(X0 + 15, Y + h / 2 - 4) } x.fillStyle = c; x.fill()
  box(x, X0 - w / 2, Y - h / 2, w, h, 16, c); T(x, s, X0, Y + size * 0.36, size, f, 'center', 'b', 600); return w
}
export const mark = (x: X, X0: number, Y: number, ok: boolean, k = 1) => at(x, X0, Y, k, () => { disc(x, 0, 0, 34, ok ? K.green : K.red); if (ok) path(x, [-15, 1, -4, 13, 16, -12], K.ink, 9); else { path(x, [-12, -12, 12, 12], K.silk, 9); path(x, [12, -12, -12, 12], K.silk, 9) } })
/** 把一串数画成曲线 */
export const plot = (x: X, q: number[], X0: number, Y: number, W: number, H: number, lo: number, hi: number, c: string = K.volt, w = 6, n = q.length) => { if (q.length < 2) return; x.beginPath(); q.forEach((v, i) => x.lineTo(X0 + (W * i) / (n - 1), Y + H - H * cl((v - lo) / (hi - lo)))); x.strokeStyle = c; x.lineWidth = w; x.lineJoin = 'round'; x.stroke() }
/** 固定节奏往数组里记一个数，超出长度就丢掉最早的 */
export const rec = (m: Record<string, any>, k: string, v: number, dt: number, n = 220, hz = 60) => { const q: number[] = (m[k] ??= []); m[k + '_'] = Math.min(0.5, (m[k + '_'] ?? 0) + dt); while (m[k + '_'] > 1 / hz) { m[k + '_'] -= 1 / hz; q.push(v); if (q.length > n) q.shift() } return q }
export const laptop = (x: X, X0: number, Y: number, k: number, f: () => void) => at(x, X0, Y, k, () => { box(x, -210, -160, 420, 280, 16, K.ink); box(x, -192, -142, 384, 244, 6, K.silk); x.save(); x.beginPath(); x.rect(-192, -142, 384, 244); x.clip(); f(); x.restore(); box(x, -250, 120, 500, 26, 12, K.grey) })
export const cell = (x: X, X0: number, Y: number, k: number, f: () => void) => at(x, X0, Y, k, () => { box(x, -92, -176, 184, 352, 28, K.ink); box(x, -78, -154, 156, 308, 12, K.silk); f() })
export const house = (x: X, X0: number, Y: number, k: number, c: string = K.silk) => at(x, X0, Y, k, () => { path(x, [-150, -10, 0, -130, 150, -10], c, 12); path(x, [-118, -30, -118, 120, 118, 120, 118, -30], c, 12) })
/** 无线电波：从一点往外扩的圆弧 */
export const waves = (x: X, X0: number, Y: number, T0: number, r: number, a0: number, a1: number, c: string = K.silk, n = 3, w = 6) => { for (let k = 0; k < n; k++) { const q = (((T0 + k / n) % 1) + 1) % 1; x.save(); x.globalAlpha *= Math.sin(q * Math.PI); x.beginPath(); x.arc(X0, Y, 24 + q * r, a0, a1); x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.stroke(); x.restore() } }
export const hue = (h: number, l = 60) => `hsl(${(((h % 1) + 1) % 1) * 360} 92% ${l}%)`
