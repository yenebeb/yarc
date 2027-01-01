import { arcade, course, recedingWall } from './arches.mjs'
import { outline, sealed, token } from './stone.mjs'

const wall = recedingWall(408, 1178, 30)
const TOP = 176, NEAR_END = 0.98
const ROW = { pitch: 168, wide: 128, high: 142 }, COUNT = 7
const FAR_END = wall.along(NEAR_END, ROW.pitch * COUNT)

const pierced = (direction, holes, top) => `<path fill="${token('span', direction, 1250, 500)}" fill-rule="evenodd" d="${outline(wall.strip(NEAR_END, FAR_END, 0, top))}${holes}"/>`

/** The long way over the water to the gate. */
export function bridge() {
  const arches = arcade(wall, NEAR_END, COUNT, ROW)
  const lamps = Array.from({ length: COUNT }, (_lamp, index) => {
    const depth = wall.along(NEAR_END, ROW.pitch * index), [x, y] = wall.at(depth, TOP + 12)
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(4.6 / depth).toFixed(1)}"/>`
  }).join('')
  return pierced([1, 0, 1], arches.map(({ through }) => outline(through)).join(''), TOP - 6) + sealed(pierced([-3, 1, 1], arches.map(({ front }) => front).join(''), TOP)) +
    course(wall, 'span1', NEAR_END, FAR_END, TOP - 13, TOP - 8, 0.5) + course(wall, 'span0', NEAR_END, FAR_END, TOP - 8, TOP + 5) + `<g fill="{window}" opacity="{dark}">${lamps}</g>`
}
