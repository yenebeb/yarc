import { lerp, seeded } from './draw.mjs'
import { along, band, brokenReflection, facets, fill, placed, smooth, stroke, tongue } from './strokes.mjs'

const STERN = [[-93, -45], [-90, -28], [-83, -11], [-71, 2]]
const BOW = [[99, -58], [96, -36], [89, -15], [75, 1]]
const NEAR_RAIL = [STERN[0], [-74, -28], [-44, -15], [-3, -9], [38, -13], [74, -32], BOW[0]]
const FAR_RAIL = [STERN[0], [-68, -36], [-38, -29], [-2, -26], [34, -29], [72, -40], BOW[0]]
const WATERLINE = [STERN[3], [-60, 5], [-34, 8], [2, 10], [38, 8], [62, 5], BOW[3]]

/** A plank's edge, some way down from the rail (0) to the water (1). */
const strakeEdge = (down) => [along(STERN, down), ...NEAR_RAIL.slice(1, -1).map((point, index) => lerp(point, WATERLINE[index + 1], down)), along(BOW, down)]
const STRAKES = [[0, 0.26, 'trim', 'trim/side/38'], [0.26, 0.53, 'hull0', 'hull0/hull1/60'], [0.53, 0.78, 'hull0/hull1/42', 'hull1'], [0.78, 1, 'hull1', 'hull1/deep/45']]

const strakes = () => STRAKES.map(([top, bottom, lit, shade]) => {
  const upper = strakeEdge(top), lower = strakeEdge(bottom)
  return fill(lit, band(upper, lower)) + fill(shade, band(strakeEdge(bottom - 0.07), lower)) + fill(shade, band([lower[3], ...upper.slice(5)], lower.slice(3)))
}).join('')

const inside = () => {
  const floor = FAR_RAIL.map(([x, y], index) => [x, y + [0, 5, 9, 10, 9, 5, 0][index]])
  return fill('boatIn/plank/35', band(FAR_RAIL, NEAR_RAIL)) + fill('hull1', band(floor, NEAR_RAIL)) +
    stroke('plank', 0.9, smooth(FAR_RAIL.map(([x, y], index) => [x, y + [0, 2.5, 4.5, 5, 4.5, 2.5, 0][index]])), 0.7) + stroke('lip', 1.8, smooth(FAR_RAIL))
}

const ribs = () => stroke('boatIn/plank/75', 1.8, [1.2, 2.1, 3.3, 4.5, 5.1].map((place) => {
  const [x, y] = along(FAR_RAIL, place)
  return `M${x} ${y}q-3 5-4 13`
}).join(''))

const thwart = (place, width) => {
  const far = along(FAR_RAIL, place), near = along(NEAR_RAIL, place - 0.1), seat = [far, near].map(([x, y]) => [x, y + 2])
  return facets('hull1/deep/50', [[seat[0], [seat[0][0] - 3, seat[0][1] + 6], [seat[1][0] - 5, seat[1][1] + 4], seat[1]]]) +
    facets('lip/plank/22', [[seat[0], [seat[0][0] + width, seat[0][1]], [seat[1][0] + width * 1.2, seat[1][1]], seat[1]]])
}

const oar = ([fromX, fromY], [toX, toY]) => stroke('hull1/deep/40', 2.4, `M${fromX + 6} ${fromY + 2}L${toX} ${toY + 2}`, 0.6) + stroke('lip/plank/18', 2, `M${fromX} ${fromY}L${toX} ${toY}`) +
  fill('lip/sail0/50', `M${fromX + 3} ${fromY - 0.7}l-10-3.6-15-1.7q-5 .6-3.5 3.8l15 3 13 .7Z`)

const TIMBER = [['hull1', STERN, -1], ['hull1/deep/40', BOW, 1]]
/** The two high stem posts, wider at the top than where they meet the water. */
const stems = () => TIMBER.map(([paint, line, outward]) => {
  const [top, upper, lower, foot] = line
  return fill(paint, band([[top[0] + outward * 1.5, top[1] - 7], [upper[0] + outward * 3, upper[1]], [lower[0] + outward * 2.4, lower[1]], [foot[0] + outward, foot[1] + 1]],
    [[top[0] - outward * 2.5, top[1] - 5], [upper[0] - outward * 2, upper[1]], [lower[0] - outward * 2.6, lower[1]], [foot[0] - outward * 2, foot[1] + 1]]))
}).join('') + stroke('lip', 1.6, 'M-95-51.5L-91-50M97-62.5L101-64.5')

const pegs = () => stroke('lip/plank/30', 2.2, 'M-29-13v-4.5M-23-12v-4.5M30-13.5v-4.5M36-14.5v-4.5')
const mooringLine = 'M99-52Q95-16 107 3'

export const draw = () => placed(100, 80, 1, fill('deep', brokenReflection(2, 9, 148, 18, seeded(9)) + tongue(-82, 7, 168, 7), 0.5) +
  inside() + ribs() + thwart(1.9, 9) + thwart(3.1, 10) + thwart(4.3, 8) + oar([-58, -31], [50, -21]) + oar([-49, -24.5], [57, -26]) +
  fill('hull1/deep/40', band(NEAR_RAIL, strakeEdge(1))) + strakes() + stroke('lip', 2.2, smooth(NEAR_RAIL)) + pegs() + stems() + stroke('plank/post/40', 2.6, mooringLine) + stroke('lip/plank/35', 1.4, mooringLine) +
  stroke('rip0', 1.4, 'M-66 7Q-34 14 4 14M24 13.5Q52 11 70 5M-88 9h16M80 6h16M-24 21h32M36 19h12', 0.6))
