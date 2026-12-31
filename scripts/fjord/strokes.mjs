import { lerp, n1, P } from './draw.mjs'

const dim = (opacity) => (opacity === undefined ? '' : ` opacity="${opacity}"`)
const at = ([x, y]) => n1(x) + ' ' + n1(y)

/** Many shapes of one colour in one path. */
export const facets = (paint, shapes, opacity) => `<path fill="{${paint}}"${dim(opacity)} d="${shapes.map((points) => `M${P(points)}Z`).join('')}"/>`
export const fill = (paint, outline, opacity) => `<path fill="{${paint}}"${dim(opacity)} d="${outline}"/>`
export const stroke = (paint, width, line, opacity) => `<path fill="none" stroke="{${paint}}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${dim(opacity)} d="${line}"/>`
export const placed = (x, y, scale, content) => `<g transform="translate(${x} ${y})${scale === 1 ? '' : ` scale(${scale})`}">${content}</g>`

/** The bends of a smooth line that passes through every point, without the move to its start. */
function bends(points) {
  let line = ''
  for (let index = 0; index < points.length - 1; index++) {
    const [before, from, to, after] = [points[index - 1] ?? points[index], points[index], points[index + 1], points[index + 2] ?? points[index + 1]]
    const leave = [from[0] + (to[0] - before[0]) / 6, from[1] + (to[1] - before[1]) / 6]
    const arrive = [to[0] - (after[0] - from[0]) / 6, to[1] - (after[1] - from[1]) / 6]
    line += `C${at(leave)} ${at(arrive)} ${at(to)}`
  }
  return line
}
export const smooth = (points) => 'M' + at(points[0]) + bends(points)
export const band = (upper, lower) => smooth(upper) + 'L' + at(lower.at(-1)) + bends([...lower].reverse()) + 'Z'

export const along = (line, amount) => {
  const place = amount * (line.length - 1), index = Math.min(line.length - 2, Math.floor(place))
  return lerp(line[index], line[index + 1], place - index)
}

/** A flat tongue on the water, pointed at both ends. */
export const tongue = (x, y, width, height) => `M${n1(x)} ${n1(y)}q${n1(width * 0.3)} ${n1(-height)} ${n1(width)} ${n1(-height * 0.2)}q${n1(-width * 0.45)} ${n1(height * 1.1)} ${n1(-width)} ${n1(height * 0.2)}Z`

/** What stands in the water, broken up by the ripples below it: tongues that slip aside and thin out. */
export function brokenReflection(x, y, width, length, random) {
  let outline = '', depth = 0
  while (depth < length) {
    const gone = depth / length, wide = width * (1.25 - 0.5 * gone) * (0.8 + random() * 0.5)
    outline += tongue(x - wide / 2 + (random() - 0.5) * width * (0.1 + 0.5 * gone), y + depth, wide, 5 - 2 * gone)
    depth += 4.4 + 4 * gone
  }
  return outline
}
