import { HORIZON } from '../../fjord/draw.mjs'
import { face, flat, outline, path } from './stone.mjs'

export const FOCAL = 1400

/** A wall that runs away from us to a vanishing point on the horizon: `depth` 1 is its near end, heights are as seen there. */
export function recedingWall(vanishX, reach) {
  const at = (depth, height, behind = 0) => [vanishX + (reach + behind) / depth, HORIZON - height / depth]
  const depthAt = (x) => reach / (x - vanishX)
  const strip = (from, to, low, high) => [at(from, high), at(to, high), at(to, low), at(from, low)]
  const opening = (from, to, low, high, behind = 0) => {
    const radius = (to - from) * FOCAL / 2, points = [at(from, low, behind)]
    for (let step = 0; step <= 8; step++) {
      const turn = Math.PI * step / 8, depth = (from + to) / 2 - Math.cos(turn) * (to - from) / 2
      points.push(at(depth, high - radius + Math.sin(turn) * radius, behind))
    }
    return outline([...points, at(to, low, behind)])
  }
  return { at, depthAt, strip, opening }
}

/** Every opening of a row of arches, `pitch` apart along the wall. */
export function arcade(wall, from, to, { pitch, pier, low, high }, behind = 0) {
  const step = pitch / FOCAL, side = pier / FOCAL / 2
  const openings = []
  for (let depth = from; depth + step <= to + 0.0001; depth += step) openings.push(wall.opening(depth + side, depth + step - side, low, high, behind))
  return openings
}

/** A long arcade in pieces, so that the light can change along it. */
export function arcadedWall(name, direction, wall, from, to, row, { pieces = 3, back } = {}) {
  const step = row.pitch / FOCAL, count = Math.floor((to - from) / step + 0.001), each = Math.ceil(count / pieces)
  let drawing = back ?? ''
  for (let piece = 0; piece * each < count; piece++) {
    const start = from + piece * each * step, end = from + Math.min(count, (piece + 1) * each) * step
    drawing += face(name, direction, wall.strip(start, end, 0, row.top), arcade(wall, start, end, row).join(''))
  }
  return drawing
}

export const course = (wall, paint, from, to, low, high, opacity) => flat(paint, [wall.strip(from, to, low, high)], opacity)
export const dark = (paint, openings, opacity) => path(paint, openings.join(''), opacity)
