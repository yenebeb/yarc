import { archPath, jamb, tower } from './architecture.mjs'
import { face, facePaint, fill } from './paint.mjs'
import { crag } from './rock.mjs'
import { cypresses, pine } from './trees.mjs'

const HEADLAND = {
  skyline: [[-20, 462], [50, 448], [130, 452], [210, 462], [290, 478], [372, 500], [440, 514], [520, 520], [612, 522], [650, 538], [686, 568], [712, 604], [730, 640]],
  ridges: [
    [-20, [-20, 642]], [58, [48, 530], [36, 642]], [60, [80, 534], [72, 584], [40, 642]], [196, [186, 520], [208, 580], [196, 642]], [198, [212, 536], [228, 590], [262, 642]],
    [330, [318, 560], [326, 600], [342, 642]], [400, [386, 568], [402, 606], [392, 642]], [470, [478, 580], [470, 642]],
    [528, [514, 570], [526, 608], [518, 642]], [531, [548, 578], [542, 610], [566, 642]], [640, [646, 590], [636, 642]], [680, [692, 600], [696, 642]], [729, [736, 642]]],
  turns: [0.8, -1.5, 0.9, -1.6, 1, -0.4, 1.1, 0.7, -1.6, 1.2, 1.8, 3],
  cuts: [508, 552, 598],
  turf: [20, 16, 24, 10, 22, 14, 14, 12, 4, 14, 10, 0],
  seed: 46, shelves: 0.25
}

const PIERS = [326, 378, 430, 480, 528, 572]
const WALK = 470

/** The covered way from the hill to the beacon: level on top, and open below. */
function viaduct() {
  const openings = PIERS.slice(1).map((right, index) => [PIERS[index] + 9, right])
  const jambs = openings.map(([left, right]) => jamb([left, 530], [right, 530], 530 - WALK - 12, 5, false)).join('')
  return face('stone', [-0.5, 0, 2], [[318, WALK], [580, WALK], [580, 530], [318, 530]]) + fill('recess', openings.map(([left, right]) => archPath([left, 530], [right, 530], 530 - WALK - 12)).join('')) +
    `<path fill="${facePaint('stone', [2, 0, 1], 450, 500)}" d="${jambs}"/>` + face('stone', [1, 2.5, 2], [[316, WALK - 5], [582, WALK - 5], [582, WALK], [316, WALK]])
}

export const headland = () =>
  pine(108, 456, 116, 74, -12) + pine(206, 466, 74, 46, 8) + viaduct() +
  tower({ centre: 596, radius: 27, foot: 545, top: 284, corner: 22, slits: [456, 500], room: 1.8, roof: 0.82 }) +
  cypresses([[640, 536, 48], [322, 490, 74], [340, 497, 56], [356, 500, 38]]) + crag(HEADLAND)
