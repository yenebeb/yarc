import { HORIZON, tenth } from '../../fjord/draw.mjs'

const short = (value) => String(tenth(value)).replace(/^(-?)0\./, '$1.')
export const outline = (points) => 'M' + points.map(([x, y]) => short(x) + ' ' + short(y)).join('L') + 'Z'
const middle = (points, axis) => points.reduce((sum, point) => sum + point[axis], 0) / points.length

// The engine keeps everything low in the shade towards sunset; the open gate lets the last light in lower than that.
const LIGHT_THROUGH_GATE = 185
const NEAR_HEIGHT = 300
const litHeight = (y) => Math.round(HORIZON - (HORIZON - y) * 0.9 - LIGHT_THROUGH_GATE)
export const facePaint = (name, direction, x, y) => `{${name}~${direction.map(short).join()},${Math.round(x)},${litHeight(y)}}`

export const face = (name, direction, points) => `<path fill="${facePaint(name, direction, middle(points, 0), middle(points, 1))}" d="${outline(points)}"/>`
/** What stands next to us catches the low light as long as the towers do. */
export const nearPaint = (name, direction) => `{${name}~${direction.map(short).join()},1250,${NEAR_HEIGHT}}`
export const nearFace = (name, direction, points) => `<path fill="${nearPaint(name, direction)}" d="${outline(points)}"/>`
const extra = (opacity) => (opacity === undefined ? '' : ` opacity="${opacity}"`)
export const flat = (paint, shapes, opacity) => `<path fill="{${paint}}"${extra(opacity)} d="${shapes.map(outline).join('')}"/>`
export const fill = (paint, path, opacity) => `<path fill="{${paint}}"${extra(opacity)} d="${path}"/>`
export const line = (paint, width, path, opacity) => `<path fill="none" stroke="{${paint}}" stroke-width="${width}" stroke-linecap="round"${extra(opacity)} d="${path}"/>`
export const mixed = (from, to, amount) => from + (to - from) * amount
export const between = ([fromX, fromY], [toX, toY], amount) => [mixed(fromX, toX, amount), mixed(fromY, toY, amount)]
export { short }
