export const WIDTH = 1586, HEIGHT = 992, HORIZON = 640

export const rounded = (value) => Math.round(value * 10) / 10
export const lerp = (from, to, amount) => [from[0] + (to[0] - from[0]) * amount, from[1] + (to[1] - from[1]) * amount]

export const fill = (paint, outline, extra = '') => `<path fill="{${paint}}" d="${outline}"${extra}/>`
export const line = (paint, width, path, extra = '') => `<path fill="none" stroke="{${paint}}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" d="${path}"${extra}/>`
export const placed = (x, y, content) => `<g transform="translate(${x} ${y})">${content}</g>`
export const stop = (offset, paint, opacity = 1) => `<stop offset="${offset}" stop-color="${paint}" stop-opacity="${opacity}"/>`

const at = ([x, y]) => rounded(x) + ' ' + rounded(y)
export const angular = (points) => 'M' + points.map(at).join('L') + 'Z'

export function slab(paint, [right, up, near], leftEdge, rightEdge) {
  const points = [...leftEdge, ...rightEdge.toReversed()]
  const centre = [0, 1].map((axis) => Math.round(points.reduce((sum, point) => sum + point[axis], 0) / points.length))
  return fill(`${paint}~${[right, up, near, ...centre]}`, angular(points))
}

export const air = (name, top, above, below) => `<linearGradient id="${name}" gradientUnits="userSpaceOnUse" x2="0" y1="${top}" y2="${HORIZON}">${stop(0, ...above)}${stop(1, ...below)}</linearGradient>`
export const inAir = (name, outlines) => `<path fill="url(#${name})" d="${outlines.map(angular).join('')}"/>`

export const ripple = (x, y, width, thick) => `M${x} ${y}q${rounded(width * 0.4)} ${-thick} ${width} 0q${rounded(-width * 0.4)} ${thick} ${-width} 0Z`
