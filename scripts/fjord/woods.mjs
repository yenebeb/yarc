import { angular, fill, lerp } from './draw.mjs'

const TIERS = 'M0-100L6-80L3-81L10-59L5-61L14-37L7-40L17-13L3-17V1H-3V-16L-18-11L-8-38L-13-35L-5-60L-10-57L-3-80L-6-78Z'
const SUNNY_HALF = 'M0-100L-6-78L-3-80L-10-57L-5-60L-13-35L-8-38L-18-11L-5-19L-3-46L-1-52Z'
export const FIR = `<g id="fir">${fill('tree', TIERS)}${fill('tree/grass/45', SUNNY_HALF)}</g>`

export const firs = (trees) => trees.map(([x, y, height]) => `<use href="#fir" transform="translate(${x} ${y})scale(${height / 100})"/>`).join('')

const TREETOPS = [
  [42, 10], [8, 17], [8, 12], [59, 9], [8, 14], [42, 13], [8, 23], [9, 17], [9, 10], [66, 12], [8, 19], [9, 12],
  [42, 20], [8, 11], [74, 15], [9, 10], [39, 11], [8, 19], [8, 25], [9, 15], [67, 13], [38, 16], [9, 9]
]
const SUNK = 4

function groundAt(edge, x) {
  const next = Math.max(1, edge.findIndex(([along]) => along >= x))
  const [from, to] = [edge[next - 1], edge[next]]
  return lerp(from, to, (x - from[0]) / (to[0] - from[0]))[1]
}

function spire(edge, x, height) {
  const half = 2.5 + height * 0.2, foot = groundAt(edge, x) + SUNK
  const steps = [[-half, 0], [-half * 0.35, 0.44], [-half * 0.6, 0.4], [0, 1], [half * 0.6, 0.46], [half * 0.35, 0.5], [half, 0]]
  return angular(steps.map(([across, rise]) => [x + across, foot - (height + SUNK) * rise]))
}

export function wood(paint, edge, foot, size, from = 0) {
  const [start, end] = [edge[0][0], edge.at(-1)[0]]
  let outline = angular([[start, foot], ...edge, [end, foot]]), x = start
  for (let tree = from; ; tree++) {
    const [apart, height] = TREETOPS[tree % TREETOPS.length]
    x += apart * size
    if (x + 12 * size > end) return fill(paint, outline)
    outline += spire(edge, x, height * size)
  }
}
