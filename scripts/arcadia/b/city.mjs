import { HORIZON } from '../../fjord/draw.mjs'
import { arcade, arcadedWall, course, dark, FOCAL, recedingWall } from './arches.mjs'
import { lowerHill, upperHill } from './cliffs.mjs'
import { cypresses } from './trees.mjs'
import { block, domedHall, tower } from './towers.mjs'

const VANISH = 977, NEAR = 290
const shore = recedingWall(VANISH, NEAR - VANISH)
const sizeAt = (x) => (VANISH - x) / (VANISH - NEAR)
const QUAY = 58
const quayTop = (x) => HORIZON - QUAY * sizeAt(x) + 2

const towerAt = (x, foot, top, width, more) => tower({ x, foot, top, width, ...more })
const blockAt = (x, foot, width, height, more) => block({ x, foot, width, height, size: sizeAt(x), ...more })
const hallAt = (x, foot, width, height) => domedHall({ x, foot, width, height })
const trees = (x, foot, heights) => cypresses(x, foot, heights.map((height) => height * sizeAt(x)))

/** From one place on the shore to the last whole arch before another. */
const along = (from, to, pitch) => {
  const start = shore.depthAt(from), step = pitch / FOCAL
  return [start, start + Math.floor((shore.depthAt(to) - start) / step) * step]
}

/** A few of the vaults are lived in, and shine at night. */
const lightsIn = (openings, lived) => dark('vault', lived.map((number) => openings[number]), '{dark}')

function substructure(from, to, foot, top) {
  const size = sizeAt((from + to) / 2)
  const row = { pitch: 52, pier: 16, low: (HORIZON - foot) / size, high: (HORIZON - top) / size - 16, top: (HORIZON - top) / size }
  const [start, end] = along(from, to, row.pitch)
  return arcadedWall('city', [0, 1, 1], shore, start, end, row, { pieces: 2, back: course(shore, 'arcade', start, end, row.low, row.top - 4) }) +
    course(shore, 'city0', start, end, row.top, row.top + 5) + lightsIn(arcade(shore, start, end, row), [9])
}

const ROW = { pitch: 62, pier: 20, low: 0, high: 46, top: QUAY }
function quay(from, to) {
  const [start, end] = along(from, to, ROW.pitch)
  return arcadedWall('city', [1, 0, 2], shore, start, end, ROW, { pieces: 5, back: course(shore, 'arcade', start, end, 0, 52) }) +
    course(shore, 'city0', start, end, QUAY - 1, QUAY + 4) + lightsIn(arcade(shore, start, end, ROW), [4, 11, 12])
}

const citadel = () => towerAt(304, 380, 212, 36) + blockAt(470, 388, 90, 70) + hallAt(372, 380, 118, 92) + towerAt(446, 388, 122, 46) +
  blockAt(326, 384, 74, 48, { tiled: true }) + blockAt(508, 396, 64, 40, { tiled: true })
const westEnd = () => blockAt(40, 320, 110, 90) + towerAt(108, 340, 142, 52) + blockAt(170, 350, 104, 74, { tiled: true })
const eastEnd = () => towerAt(560, 520, 288, 38) + hallAt(606, 540, 50, 34)
const waterside = () => blockAt(60, quayTop(60), 130, 84, { tiled: true }) + blockAt(330, quayTop(330), 96, 66) +
  blockAt(392, quayTop(392), 74, 46, { tiled: true }) + blockAt(520, quayTop(520), 64, 44, { tiled: true }) + blockAt(566, quayTop(566), 40, 30)

export const city = () => upperHill() + trees(246, 350, [70, 92, 60]) + westEnd() + citadel() + substructure(300, 520, 480, 384) +
  lowerHill() + eastEnd() + trees(520, 522, [60, 78]) + trees(196, 500, [84, 66]) + waterside() + trees(452, 606, [66, 84, 54]) + quay(-10, 700)

export const gateTowers = () => tower({ x: 690, foot: 540, top: 424, width: 24, slits: 1 }) +
  tower({ x: 966, foot: 526, top: 258, width: 42, plane: 'gate', slits: 3 }) + block({ x: 1010, foot: 532, width: 42, height: 34, size: 0.42, plane: 'gate', tiled: true })
