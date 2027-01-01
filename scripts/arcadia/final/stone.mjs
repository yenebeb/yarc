import { HORIZON } from '../../fjord/draw.mjs'

/** The sun sets here, in the gap of the gate. */
export const NOTCH = 822
const EYE_DISTANCE = 1400

const tenth = (value) => String(Math.round(value * 10) / 10 || 0).replace(/^(-?)0\./, '$1.')
const join = (numbers) => numbers.map(tenth).reduce((text, number) => text + (text && !number.startsWith('-') ? ' ' : '') + number, '')

export function outline(points) {
  let [penX, penY] = points[0].map((value) => Math.round(value * 10) / 10)
  const moves = []
  for (const [x, y] of points.slice(1)) {
    const stepX = Math.round((x - penX) * 10) / 10, stepY = Math.round((y - penY) * 10) / 10
    if (!stepX && !stepY) continue
    moves.push(stepX, stepY)
    penX += stepX
    penY += stepY
  }
  return `M${join(points[0])}l${join(moves)}z`
}

const middle = (points, axis) => points.reduce((sum, point) => sum + point[axis], 0) / points.length
// The engine keeps everything low in shade near sunset; through the gate the sun does reach the waterside, a little weaker.
const sunlitHeight = (y) => Math.round(y < 330 ? y : y < HORIZON ? 330 + (y - 330) * 0.35 : 385)
export const token = (name, direction, x, y) => `{${name}~${direction.join()},${Math.round(x)},${sunlitHeight(y)}}`
const dim = (opacity) => (opacity === undefined ? '' : ` opacity="${opacity}"`)

export const face = (name, direction, points, holes = '') =>
  `<path fill="${token(name, direction, middle(points, 0), middle(points, 1))}"${holes && ' fill-rule="evenodd"'} d="${outline(points)}${holes}"/>`
export const flat = (paint, shapes, opacity) => `<path fill="{${paint}}"${dim(opacity)} d="${shapes.map(outline).join('')}"/>`
export const path = (paint, line, opacity) => line && `<path fill="{${paint}}"${dim(opacity)} d="${line}"/>`

export const arch = (x, foot, width, height) => {
  const radius = width / 2
  return `M${join([x - radius, foot])}v${join([radius - height])}a${join([radius, radius])} 0 0 1 ${join([width, 0])}v${join([height - radius])}z`
}
/** The windows of one building: dark panes by day. A few shine from the evening on, the others only when it is dark. */
export const windows = (openings, early = (_opening, index) => index % 3 === 1, pane = 'pane') => path(pane, openings.join(''), 0.85) +
  path('window', openings.filter(early).join(''), '{lit}') + `<g opacity="{lit}">${path('window', openings.filter((opening, index) => !early(opening, index)).join(''), '{dark}')}</g>`
/** Neighbouring sides overlap a hair, so that no light shows between them. */
export const sealed = (markup) => markup.replace(/fill="(\{[^"]+~[^"]+\})"/g, 'fill="$1" stroke="$1" stroke-width=".8" stroke-linejoin="round"')

export const SIDES = { left: [-3, 1, 1], right: [3, 1, 1] }
export const frontOf = (x) => (x < NOTCH ? [-1, 1, 2] : [1, 1, 2])
/** How far the receding edges of something this wide drop towards eye level. */
export const recede = (y, width) => (HORIZON - y) * width * 0.45 / EYE_DISTANCE
