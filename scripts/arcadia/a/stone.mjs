import { HORIZON, lerp, tenth } from '../../fjord/draw.mjs'

export const GATE = [822, HORIZON]

export const recede = (point, amount) => lerp(point, GATE, amount)
export const shifted = (points, across, down) => points.map(([x, y]) => [x + across, y + down])
const short = (value) => String(tenth(value) || 0).replace(/^(-?)0\./, '$1.')
const joined = (numbers) => numbers.map(short).reduce((text, number) => text + (text && !number.startsWith('-') ? ' ' : '') + number, '')

/** A polygon in steps from point to point, which takes half the room of whole coordinates. */
export function shape(points) {
  let [penX, penY] = points[0].map(tenth)
  const moves = []
  for (const [x, y] of points.slice(1)) {
    const [stepX, stepY] = [tenth(x - penX), tenth(y - penY)]
    if (!stepX && !stepY) continue
    moves.push(stepX, stepY)
    penX += stepX
    penY += stepY
  }
  return `M${joined(points[0])}l${joined(moves)}z`
}

const PLACE = 40
// The light engine was made for a narrow fjord; these places let the evening sun reach the lower terraces as well, and the quay in front.
function placeOf(points) {
  const [x, y] = [0, 1].map((axis) => points.reduce((sum, point) => sum + point[axis], 0) / points.length)
  const away = Math.min(260, Math.abs(x - GATE[0]) + 90) * Math.sign(x - GATE[0] || 1)
  const height = y > HORIZON + 20 ? 255 : 118 + (HORIZON - y) * 1.25
  return [GATE[0] + away, HORIZON - height].map((value) => Math.round(value / PLACE) * PLACE)
}

const painted = (paint, outline, extra = '') => `<path fill="{${paint}}"${extra} d="${outline}"/>`
export const face = (material, direction, points) => painted(`${material}~${[...direction, ...placeOf(points)].join()}`, shape(points))
export const flat = (paint, shapes, opacity) => painted(paint, shapes.map(shape).join(''), opacity === undefined ? '' : ` opacity="${opacity}"`)
export const curve = (paint, outline, opacity) => painted(paint, outline, opacity === undefined ? '' : ` opacity="${opacity}"`)

/** Neighbouring paths of one colour become one path. */
export const merged = (markup) => {
  const pattern = /<path fill="(\{[^"]+\})"( opacity="[^"]+")? d="([^"]+)"\/><path fill="\1"\2 d="([^"]+)"\/>/g
  let before
  do {
    before = markup
    markup = markup.replace(pattern, (_pair, paint, opacity = '', one, other) => `<path fill="${paint}"${opacity} d="${one}${other}"/>`)
  } while (markup !== before)
  return markup
}

const ARCH_STEPS = 12
export function archPoints(left, foot, width, height) {
  const radius = width / 2, spring = foot - height + radius
  const crown = Array.from({ length: ARCH_STEPS + 1 }, (_step, index) => {
    const turn = Math.PI * (1 - index / ARCH_STEPS)
    return [left + radius + radius * Math.cos(turn), spring - radius * Math.sin(turn)]
  })
  return [[left, foot], ...crown, [left + width, foot]]
}

export function archOutline(left, foot, width, height) {
  const radius = tenth(width / 2)
  return `M${tenth(left)} ${tenth(foot)}V${tenth(foot - height + width / 2)}A${radius} ${radius} 0 0 1 ${tenth(left + width)} ${tenth(foot - height + width / 2)}V${tenth(foot)}Z`
}

export const arches = (paint, list, opacity) => (list.length ? curve(paint, list.map((arch) => archOutline(...arch)).join(''), opacity) : '')

/** Openings that are dark by day; those in `lit` shine from the evening on, or only at night with 'late'. */
export const windows = (list, lit = list, plane = '', when = 'late') => arches(plane ? plane + 'Pane' : 'pane', list) + arches('window', lit, `{${when}}`)

/** The part of an opening's reveal that the viewer sees: `front` is its outline, `back` the same outline on the far side of the wall. */
export function reveal(front, back, inward) {
  const seen = front.slice(1).map((_point, index) => {
    const [from, to, behind] = [front[index], front[index + 1], back[index]]
    return inward * ((to[0] - from[0]) * (behind[1] - from[1]) - (to[1] - from[1]) * (behind[0] - from[0])) > 0
  })
  const first = seen.indexOf(true), last = seen.lastIndexOf(true) + 1
  return first < 0 ? [] : [...front.slice(first, last + 1), ...back.slice(first, last + 1).reverse()]
}
