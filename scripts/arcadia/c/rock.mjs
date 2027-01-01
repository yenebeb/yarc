import { seeded } from '../../fjord/draw.mjs'
import { face, flat, mixed } from './paint.mjs'

const FOOT = 642
const alongLine = (points, axis, value) => {
  const next = Math.max(1, points.findIndex((point, index) => index && point[axis] >= value))
  const from = points[next === -1 ? points.length - 2 : next - 1], to = points[next]
  const amount = Math.max(0, Math.min(1, (value - from[axis]) / (to[axis] - from[axis] || 1)))
  return mixed(from[1 - axis], to[1 - axis], amount)
}
const heightAt = (skyline, x) => alongLine(skyline, 0, x)
const placeAt = (ridge, y) => alongLine(ridge, 1, y)

/**
 * A rounded, sunny crag. `ridges` are lines from the skyline to the water, `turns` which way the rock between two of them looks.
 * Each strip is cut at its own heights, and leans back more the higher it is.
 */
export function crag({ skyline, ridges, turns, cuts, rock = 'rock', turf, seed = 5, shelves = 0.5 }) {
  const random = seeded(seed), lines = ridges.map(([x, ...rest]) => [[x, heightAt(skyline, x)], ...rest])
  let drawing = '', ledges = '', green = ''
  turns.forEach((turn, strip) => {
    const left = lines[strip], right = lines[strip + 1]
    const top = [left[0], ...skyline.filter(([x]) => x > left[0][0] + 1 && x < right[0][0] - 1), right[0]]
    const highest = Math.max(left[0][1], right[0][1])
    const edges = [top, ...cuts.map((cut) => cut + (random() - 0.5) * 26).filter((cut) => cut > highest + 14 && cut < FOOT - 14).map((cut) => {
      const tilt = (random() - 0.5) * 16
      return [[placeAt(left, cut - tilt), cut - tilt], [placeAt(right, cut + tilt), cut + tilt]]
    }), [[placeAt(left, FOOT), FOOT], [placeAt(right, FOOT), FOOT]]]
    for (let level = edges.length - 2; level >= 0; level--) {
      const above = edges[level], below = edges[level + 1], high = 1 - level / (edges.length - 1)
      const inner = (line, from, to) => line.filter(([, y]) => y > from + 1 && y < to - 1)
      drawing += face(rock, [turn + (random() - 0.5) * 0.9, 1.9 * high ** 3 + random() * 0.9, 1.5], [...above, ...inner(right, above.at(-1)[1], below.at(-1)[1]), ...below.toReversed().map(([x, y]) => [x, Math.min(FOOT, y + 0.7)]), ...inner(left, above[0][1], below[0][1]).toReversed()])
      if (level && random() < shelves) {
        const [from, to] = turn < 0 ? [above[0], above.at(-1)] : [above.at(-1), above[0]], reach = 0.5 + random() * 0.45, thick = 4 + random() * 4
        const at = (amount, drop) => [mixed(from[0], to[0], amount), mixed(from[1], to[1], amount) + drop]
        ledges += face(rock, [turn * 0.4, 4, 1], [at(0, 0), at(reach, 0), at(reach * 0.6, thick * 0.6), at(0, thick)])
      }
    }
    if (turf?.[strip]) {
      const deep = turf[strip], [start, end] = [top[0], top.at(-1)]
      const hem = [0.8, 0.52, 0.22].map((amount, index) => [mixed(start[0], end[0], amount), heightAt(skyline, mixed(start[0], end[0], amount)) + deep * (index === 1 ? 1.25 : 0.7) * (0.8 + random() * 0.4)])
      green += face('turf', [turn * 0.6, 3, 1], [...top, [placeAt(right, end[1] + deep * 0.8), end[1] + deep * 0.8], ...hem, [placeAt(left, start[1] + deep * 0.8), start[1] + deep * 0.8]])
    }
  })
  const wet = [[placeAt(lines[0], 634), 634], [placeAt(lines.at(-1), 634), 636], [placeAt(lines.at(-1), FOOT), FOOT], [placeAt(lines[0], FOOT), FOOT]]
  return drawing + ledges + green + (shelves ? flat('recess', [wet], 0.35) : '')
}
