import { arcade, arcadedWall, course, FOCAL, recedingWall } from './arches.mjs'
import { face } from './stone.mjs'

const wall = recedingWall(408, 1178)
const ROW = { pitch: 92, pier: 22, low: 0, high: 206, top: 240 }
const THICKNESS = 26
const NEAR_END = 0.98, FAR_END = wall.depthAt(1008)

export function bridge() {
  const behind = arcade(wall, NEAR_END, FAR_END, ROW, THICKNESS)
  const lamps = Array.from({ length: 8 }, (_lamp, index) => {
    const depth = NEAR_END + (index + 1) * ROW.pitch * 2 / FOCAL, [x, y] = wall.at(depth, 248)
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(4.6 / depth).toFixed(1)}"/>`
  }).join('')
  const inner = face('span', [1, 0, 1], wall.strip(NEAR_END, FAR_END, 0, ROW.top - 6), behind.join(''))
  return inner + arcadedWall('span', [-3, 1, 1], wall, NEAR_END, FAR_END, ROW, { pieces: 4 }) +
    course(wall, 'span1', NEAR_END, FAR_END, 216, 221, 0.6) + course(wall, 'span0', NEAR_END, FAR_END, 221, 227) + course(wall, 'span0', NEAR_END, FAR_END, 240, 245) +
    `<g fill="{window}" opacity="{dark}">${lamps}</g>`
}
