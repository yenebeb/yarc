export const WIDTH = 1586, HEIGHT = 992, HORIZON = 640

export const rounded = (value) => Math.round(value * 10) / 10
export const lerp = (from, to, amount) => [from[0] + (to[0] - from[0]) * amount, from[1] + (to[1] - from[1]) * amount]

export const fill = (paint, outline, extra = '') => `<path fill="{${paint}}" d="${outline}"${extra}/>`
export const line = (paint, width, path, extra = '') => `<path fill="none" stroke="{${paint}}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" d="${path}"${extra}/>`
export const placed = (x, y, content) => `<g transform="translate(${x} ${y})">${content}</g>`
export const stop = (offset, paint, opacity = 1) => `<stop offset="${offset}" stop-color="${paint}" stop-opacity="${opacity}"/>`

const at = ([x, y]) => rounded(x) + ' ' + rounded(y)
export const angular = (points) => 'M' + points.map(at).join('L') + 'Z'

/** A closed shape whose corners are worn off. */
export function worn(points, radius = 14) {
  const towards = (corner, neighbour) => lerp(corner, neighbour, Math.min(0.5, radius / Math.hypot(neighbour[0] - corner[0], neighbour[1] - corner[1])))
  return points.map((corner, index) => {
    const before = points.at(index - 1), after = points[(index + 1) % points.length]
    return `${index ? 'L' : 'M'}${at(towards(corner, before))}Q${at(corner)} ${at(towards(corner, after))}`
  }).join('') + 'Z'
}

/** A thin streak that lies on the water. */
export const ripple = (x, y, width, thick) => `M${x} ${y}q${rounded(width * 0.4)} ${-thick} ${width} 0q${rounded(-width * 0.4)} ${thick} ${-width} 0Z`
