import { face, flat } from './paint.mjs'

/** A flight of steps against a wall, seen from its side: from `foot` up to a small landing at `head`. */
export function flight([footX, footY], [headX, headY], steps, { landing, direction }) {
  const run = (headX - footX) / steps, rise = (headY - footY) / steps
  const treads = Array.from({ length: steps }, (_step, index) => [footX + run * index, footX + run * (index + 1) + (index === steps - 1 ? landing : 0), footY + rise * (index + 1)])
  return face('stone', direction, [[footX, footY], ...treads.flatMap(([from, to, level]) => [[from, level], [to, level]]), [headX + landing, footY]]) +
    flat('stone0', treads.map(([from, to, level]) => [[from, level], [to, level], [to, level + 2.4], [from, level + 2.4]]), 0.6)
}
