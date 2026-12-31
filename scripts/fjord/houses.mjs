import { n1, P } from './draw.mjs'

const CONVERGE = 0.07

export const glow = (x, y, radius) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(radius)}" fill="url(#shore-glow)" opacity="{lit}"/>`

const PAINTS = {
  red: ['cabin', 'cabinSh'],
  ochre: ['ochre0', 'ochre1'],
  white: ['trim', 'white1'],
  bare: ['wood0', 'wood1']
}
const ROOFS = {
  slate: ['roof/wall0/60', 'roof'],
  turf: ['turf0', 'turf1']
}

const shape = (points, paint) => `<polygon points="${P(points)}" fill="{${paint}}"/>`
const ring = (points) => 'M' + points.map(([x, y]) => n1(x) + ' ' + n1(y)).join('L') + 'Z'
const along = (from, to, amount) => [from[0] + (to[0] - from[0]) * amount, from[1] + (to[1] - from[1]) * amount]

/** A building seen on its near corner: the wall going left is in the light, the wall going right in the shade. */
export class Building {
  constructor({ x, y, left, right, wall, paint = 'red' }) {
    Object.assign(this, { x, y, left, right, wall })
    this.paints = PAINTS[paint]
    this.frames = ''
    this.panes = ''
    this.darkPanes = ''
    this.doors = ''
    this.isLit = false
  }

  /** A point on a wall: how far along it from the near corner (0 to 1) and how high. */
  on(side, share, up) {
    const width = side === 'left' ? -this.left : this.right
    return [this.x + width * share, this.y - up * (1 - CONVERGE * share)]
  }

  quad(side, middle, up, width, height) {
    const half = width / 2 / this[side]
    return [this.on(side, middle - half, up), this.on(side, middle + half, up), this.on(side, middle + half, up + height), this.on(side, middle - half, up + height)]
  }

  walls() {
    const wall = (side) => shape([this.on(side, 0, 0), this.on(side, 1, 0), this.on(side, 1, this.wall), this.on(side, 0, this.wall)], this.paints[side === 'left' ? 0 : 1])
    return wall('left') + wall('right')
  }

  corners(thick = 1.5) {
    const post = (side, share) => ring([this.on(side, share, 0), this.on(side, share + (share ? -1 : 1) * thick / this[side], 0), this.on(side, share + (share ? -1 : 1) * thick / this[side], this.wall), this.on(side, share, this.wall)])
    return `<path d="${post('left', 0)}${post('left', 1)}" fill="{trim}"/><path d="${post('right', 0)}${post('right', 1)}" fill="{white1}"/>`
  }

  window(side, middle, up, width = 5, height = 6, lit = true) {
    this.frames += ring(this.quad(side, middle, up - 1, width + 2, height + 2))
    const panes = width > 4 ? [-1, 1].map((half) => ring(this.quad(side, middle + half * (width / 4 + 0.2) / this[side], up, width / 2 - 0.4, height))).join('') : ring(this.quad(side, middle, up, width, height))
    this[lit ? 'panes' : 'darkPanes'] += panes
    this.isLit ||= lit
    return this
  }

  door(side, middle, width = 6, height = 11, paint = 'roof') {
    this.doors += shape(this.quad(side, middle, 0, width + 1.8, height + 1.2), side === 'left' ? 'trim' : 'white1') + shape(this.quad(side, middle, 0, width, height), paint)
    return this
  }

  openings() {
    const fill = (path, paint) => (path ? `<path d="${path}" fill="{${paint}}"/>` : '')
    return this.doors + fill(this.frames, 'trim') + fill(this.panes, 'window') + fill(this.darkPanes, 'pane') + (this.isLit ? glow(this.x + (this.right - this.left) / 2, this.y - this.wall * 0.45, (this.left + this.right) * 0.8) : '')
  }

  boards(count = 6) {
    let lines = ''
    for (const side of ['left', 'right']) {
      const gaps = Math.round(count * this[side] / this.left)
      for (let board = 1; board < gaps; board++) lines += `M${this.on(side, board / gaps, 0).map(n1).join(' ')}L${this.on(side, board / gaps, this.wall).map(n1).join(' ')}`
    }
    return `<path d="${lines}" stroke="{${this.paints[1]}/roof/45}" stroke-width=".6" opacity=".45"/>`
  }

  /** The gable is on the `front` wall, and the roof runs back over the other one. */
  roof({ front = 'left', rise, kind = 'slate', over = 3 }) {
    const back = front === 'left' ? 'right' : 'left', towards = front === 'left' ? -1 : 1
    const apex = this.on(front, 0.5, this.wall + rise), near = this.on(front, 0, this.wall), far = this.on(front, 1, this.wall)
    const depth = this[back], drop = (point) => [point[0] - towards * depth, this.y - (this.y - point[1]) * (1 - CONVERGE)]
    const nearEave = along(apex, near, 1.16), farEave = along(apex, far, 1.16)
    const forward = ([x, y]) => [x + towards * over, y], behind = ([x, y]) => [x - towards * over, y]
    const [bright, dim] = ROOFS[kind]
    const plane = back === 'left' ? bright : dim + '/' + bright.split('/')[0] + '/35'
    const thick = kind === 'turf' ? 3 : 1.7
    const lower = ([x, y]) => [x, y + thick]
    const front0 = forward(apex), front1 = forward(nearEave), front2 = forward(farEave)
    const back0 = behind(drop(apex)), back1 = behind(drop(nearEave))
    const gable = shape([this.on(front, 0, this.wall - 2), near, apex, far, this.on(front, 1, this.wall - 2)], this.paints[front === 'left' ? 0 : 1])
    const slab = shape(kind === 'turf' ? [front1, ...this.tufts(front0, back0), back1] : [front1, front0, back0, back1], kind === 'turf' ? (back === 'left' ? 'turf0' : 'turf1') : plane)
    const eave = shape([front1, back1, lower(back1), lower(front1)], kind === 'turf' ? 'wood1' : 'roof')
    const barge = shape([front2, front0, front1, lower(front1), [front0[0], front0[1] + thick * 1.35], lower(front2)], kind === 'turf' ? 'wood0' : front === 'left' ? 'trim' : 'white1')
    this.ridge = (share) => along(front0, back0, share)
    const soffit = shape([apex, farEave, front2, front0], this.paints[1] + '/roof/60')
    return { gable: gable + soffit, top: slab + eave + barge }
  }

  tufts(from, to) {
    const blades = [0, 1.6, 0.4, 1.9, 0.3, 1.1, 0, 1.7, 0.5]
    return blades.map((height, index) => { const [x, y] = along(from, to, index / (blades.length - 1)); return [x, y - height] })
  }

  /** The smoke is how high it climbs and how far it drifts. */
  chimney(share, [climb, drift], height = 9, width = 4.4) {
    const [x, y] = this.ridge(share), middle = x + width * 0.1
    return smoke(x, y - height - 1, climb, drift) + shape([[x - width / 2, y + 3], [x - width / 2, y - height], [middle, y - height], [middle, y + 3]], 'cobble0') +
      shape([[middle, y + 3], [middle, y - height], [x + width / 2, y - height], [x + width / 2, y + 3]], 'cobble1') +
      `<rect x="${n1(x - width / 2 - 0.7)}" y="${n1(y - height - 1.2)}" width="${n1(width + 1.4)}" height="1.6" fill="{roof}"/>`
  }
}

function smoke(x, y, climb, drift) {
  const bend = (width, up) => `${n1(x + width)} ${n1(y - climb * up)}`
  return `<path d="M${bend(-0.8, 0)}C${bend(-3, 0.2)} ${bend(drift * 0.5, 0.3)} ${bend(drift * 0.3, 0.5)}S${bend(drift * 0.8, 0.8)} ${bend(drift, 1)}C${bend(drift * 1.05, 0.8)} ${bend(drift * 0.45, 0.72)} ${bend(drift * 0.5, 0.52)}S${bend(1.5, 0.22)} ${bend(1.4, 0)}Z" fill="{trim}" opacity="{smoke}"/>`
}
