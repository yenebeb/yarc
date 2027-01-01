import { HORIZON, lerp } from '../../fjord/draw.mjs'
import { face, flat, outline } from './stone.mjs'

const FOCAL = 1400, CURVE = 16

/** A wall that runs away from us to a vanishing point on the horizon: `depth` 1 is its near end, heights are as seen there. */
export function recedingWall(vanishX, reach, thickness) {
  const at = (depth, height, behind = 0) => [vanishX + (reach + behind) / depth, HORIZON - height / depth]
  const depthAt = (x) => reach / (x - vanishX)
  const strip = (from, to, low, high) => [at(from, high), at(to, high), at(to, low), at(from, low)]
  const along = (depth, wide) => depth + wide / FOCAL

  const curve = (from, to, low, high, behind) => {
    const radius = (to - from) * FOCAL / 2
    return [at(from, low, behind), ...Array.from({ length: CURVE + 1 }, (_step, step) => {
      const turn = Math.PI * step / CURVE
      return at((from + to) / 2 - Math.cos(turn) * (to - from) / 2, high - radius + Math.sin(turn) * radius, behind)
    }), at(to, low, behind)]
  }
  /** An arch through the wall: its outline, and the far jamb and crown that show inside it. */
  const opening = (from, to, low, high) => {
    const front = curve(from, to, low, high, 0), back = curve(from, to, low, high, thickness)
    const [near, far] = thickness * reach > 0 ? [front, back] : [back, front]
    const open = (index) => (near[index][0] - far[front.length - 1 - index][0]) * reach > 0
    const crossing = near.findIndex((_point, index) => !open(index)), meeting = lerp(near[crossing], far[front.length - 1 - crossing], 0.5)
    const through = [...near.slice(0, crossing), meeting, ...far.slice(front.length - crossing)]
    return { front: outline(front), through }
  }
  return { at, depthAt, strip, opening, along }
}

/** Openings of `wide`, `pitch` apart, `count` of them from one place on. */
export const arcade = (wall, from, count, { pitch, wide, low = 0, high }) => Array.from({ length: count }, (_opening, index) => {
  const start = wall.along(from, pitch * index + (pitch - wide) / 2)
  return wall.opening(start, wall.along(start, wide), low, high)
})
export const course = (wall, paint, from, to, low, high, opacity) => flat(paint, [wall.strip(from, to, low, high)], opacity)
/** One stretch of wall in pieces, so that the light can change along it. */
export const stretch = (name, direction, wall, from, to, low, high, pieces) => Array.from({ length: pieces }, (_piece, index) => {
  const at = (share) => from + (to - from) * share / pieces
  return face(name, direction, wall.strip(at(index), at(index + 1), low, high))
}).join('')
