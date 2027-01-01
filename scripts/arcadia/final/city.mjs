import { HORIZON } from '../../fjord/draw.mjs'
import { arcade, course, recedingWall, stretch } from './arches.mjs'
import { hall, house, pavilion, tower } from './buildings.mjs'
import { crag } from './rock.mjs'
import { face, flat, path, sealed } from './stone.mjs'
import { cypresses } from './trees.mjs'

const VANISH = 977, NEAR = 290
const shore = recedingWall(VANISH, NEAR - VANISH, -5)
const sizeAt = (x) => (VANISH - x) / (VANISH - NEAR)
const QUAY = 50
const quayTop = (x) => HORIZON - QUAY * sizeAt(x) + 2

const houseAt = (x, foot, width, height, more) => house({ x, foot, width, height, size: sizeAt(x), ...more })
const trees = (x, foot, heights) => cypresses(x, foot, heights.map((height) => height * sizeAt(x)))

const HIGH_ROCK = {
  seed: 8, turns: [3, -1, 2, -4, 1, 3, -1, 4, 3, 5], ledges: [[0, 1, 404, 16], [4, 6, 446, 14], [7, 9, 470, 12]],
  ridges: [
    [[-12, 236], [-12, 420], [-12, 600]], [[58, 242], [64, 420], [52, 600]], [[74, 252], [86, 430], [70, 600]], [[190, 296], [172, 430], [196, 600]], [[238, 334], [228, 450], [240, 600]],
    [[262, 366], [300, 450], [286, 600]], [[430, 372], [410, 440], [426, 600]], [[522, 366], [534, 440], [518, 600]], [[590, 370], [584, 430], [600, 600]],
    [[618, 398], [630, 450], [628, 600]], [[636, 452], [664, 500], [676, 600]]
  ]
}
const LOW_ROCK = {
  seed: 21, turns: [2, -3, 1, 3, -1, 2, -3, 3, 1, 4, 6], ledges: [[3, 5, 560, 10], [8, 10, 568, 10]],
  ridges: [
    [[-12, 486], [-12, 560], [-12, 641]], [[96, 492], [104, 560], [90, 641]], [[150, 506], [142, 560], [156, 641]], [[272, 510], [262, 570], [268, 641]],
    [[372, 504], [380, 570], [366, 641]], [[486, 508], [474, 570], [490, 641]], [[578, 506], [586, 570], [572, 641]], [[604, 502], [598, 570], [610, 641]], [[646, 506], [650, 560], [640, 641]],
    [[704, 504], [698, 560], [706, 641]], [[728, 514], [736, 566], [734, 641]], [[738, 570], [752, 610], [758, 641]]
  ]
}

/** The level ground the great hall stands on. */
const podium = (from, to, top, foot) => face('city', [-1, 1, 2], [[from, top], [to, top], [to, foot], [from, foot]]) + flat('city0', [[[from - 3, top - 4], [to + 3, top - 4], [to + 3, top + 1], [from - 3, top + 1]]])

const citadel = () => tower({ x: 500, foot: 340, top: 104, width: 54 }) + houseAt(560, 340, 62, 52) + hall({ x: 392, foot: 340, width: 138, height: 74 }) + houseAt(304, 340, 76, 62) + podium(246, 592, 338, 384)

const middleTown = () => houseAt(384, 508, 50, 86, { rows: 2, tiled: false }) + houseAt(318, 510, 82, 60) + houseAt(428, 510, 58, 50) + trees(470, 510, [66, 90, 58]) + tower({ x: 582, foot: 510, top: 428, width: 20, slits: 0 }) + houseAt(548, 510, 56, 44)

function quay() {
  const [from, to] = [shore.depthAt(-10), shore.depthAt(712)]
  const vaults = arcade(shore, shore.depthAt(96), 5, { pitch: 96, wide: 58, high: 37 })
  return sealed(stretch('city', [1, 0, 2], shore, from, to, 0, QUAY, 5)) + course(shore, 'city1', from, to, QUAY - 7, QUAY - 3, 0.5) + course(shore, 'city0', from, to, QUAY - 3, QUAY + 2) +
    path('city0/city1/40', vaults.map(({ front }) => front).join('')) + flat('arcade', vaults.map(({ through }) => through)) + flat('vault', [vaults[1].through], '{dark}')
}
const waterside = () => houseAt(40, quayTop(40), 130, 84) + houseAt(232, quayTop(232), 92, 66) + houseAt(602, quayTop(602), 44, 32)

export const city = () => trees(144, 300, [66, 88, 58]) + citadel() + crag('cliff', HIGH_ROCK) + middleTown() + crag('cliff', LOW_ROCK) + pavilion({ x: 678, floor: 503, width: 32, plane: 'city' }) +
  waterside() + quay() + tower({ x: 764, foot: 641, top: 594, width: 13, slits: 0 })
