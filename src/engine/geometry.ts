/** 坐标单位 = 1 个孔距（2.54mm）。面包板第 1 列、正极轨的孔在 (1, 0)。 */
export const COLS = 30
export const ROW_Y: Record<string, number> = {
  't+': 0, 't-': 1,
  a: 3, b: 4, c: 5, d: 6, e: 7,
  f: 10, g: 11, h: 12, i: 13, j: 14,
  'b+': 16, 'b-': 17,
}
const Y_ROW = new Map(Object.entries(ROW_Y).map(([r, y]) => [y, r]))
export const RAILS = ['t+', 't-', 'b+', 'b-']

export type Hole = { id: string; row: string; col: number; x: number; y: number }

/** 电源轨每 5 个孔空一格，和真的面包板一样 */
export const railHasHole = (col: number) => col <= 29 && col % 6 !== 0

export const HOLES: Hole[] = []
for (const row of Object.keys(ROW_Y)) {
  for (let col = 1; col <= COLS; col++) {
    if (RAILS.includes(row) && !railHasHole(col)) continue
    HOLES.push({ id: row + col, row, col, x: col, y: ROW_Y[row] })
  }
}
export const HOLE_BY_ID = new Map(HOLES.map(h => [h.id, h]))

export function holeAt(x: number, y: number, tol = 0.01): Hole | null {
  const col = Math.round(x)
  const row = Y_ROW.get(Math.round(y))
  if (!row || col < 1 || col > COLS) return null
  if (Math.hypot(x - col, y - Math.round(y)) > tol) return null
  return HOLE_BY_ID.get(row + col) ?? null
}

/** 面包板内部：同一条金属夹片上的孔是同一个节点 */
export function stripOf(holeId: string): string {
  const h = HOLE_BY_ID.get(holeId)
  if (!h) return holeId
  if (RAILS.includes(h.row)) return '@' + h.row
  return (h.y < 9 ? '@T' : '@B') + h.col
}

export const holesOfStrip = (strip: string) => HOLES.filter(h => stripOf(h.id) === strip)
