import { angular, fill, HORIZON, slab, stop } from './draw.mjs'

const FOOT = HORIZON + 10

const FAR_LEFT = [[-20, 304], [38, 272], [92, 280], [150, 237]]
const LEFT_SADDLE = [[150, 237], [204, 246], [256, 206]]
const LEFT_TOP = [[256, 206], [296, 218], [336, 186]]
const SUMMIT_LEFT = [[336, 186], [366, 175], [396, 136], [426, 120]]
const SUMMIT_RIGHT = [[426, 120], [446, 149], [472, 163], [490, 211]]
const RIGHT_FALL = [[490, 211], [514, 235], [530, 289], [560, 325], [572, 384], [586, 398], [592, 424]]
const BLUFF_TOP = [[606, 425], [614, 416], [636, 402]]
const BLUFF_SIDE = [[636, 402], [656, 416], [668, 464], [684, 492], [690, 548], [708, 586], [716, FOOT]]

const FAR_CREST = [[150, 237], [138, 300], [98, 392], [84, 500], [36, FOOT]]
const LEFT_CREST = [[256, 206], [251, 258], [206, 356], [196, 440], [146, 566], [138, FOOT]]
const LEFT_GULLY = [[336, 186], [327, 262], [333, 326], [290, 476], [284, 540], [248, FOOT]]
const UPPER_CREST = [[426, 120], [410, 187], [434, 246], [420, 301]]
const LEFT_SPUR = [[420, 301], [382, 372], [378, 456], [340, 560], [330, FOOT]]
const HOLLOW = [[420, 301], [428, 384], [414, 470], [440, 566], [438, FOOT]]
const RIGHT_SPUR = [[420, 301], [458, 366], [470, 452], [516, 540], [530, FOOT]]
const RIGHT_GULLY = [[490, 211], [488, 284], [520, 356], [524, 440], [572, 530], [586, FOOT]]
const FALL_GULLY = [[592, 424], [606, 425], [594, 500], [602, 570], [599, FOOT]]
const BLUFF_CREST = [[636, 402], [626, 470], [650, 546], [644, FOOT]]

export const GREAT_MOUNTAIN = [...FAR_LEFT, ...LEFT_SADDLE, ...LEFT_TOP, ...SUMMIT_LEFT, ...SUMMIT_RIGHT, ...RIGHT_FALL, ...BLUFF_TOP, ...BLUFF_SIDE, [-20, FOOT]]

const rock = () => fill('rock0/rock1/50', angular(GREAT_MOUNTAIN)) +
  slab('rock', [-3, 4, 5], [[-20, 304], [-20, FOOT]], [...FAR_LEFT, ...FAR_CREST]) +
  slab('rock', [-1, 4, 5], FAR_CREST, [...LEFT_SADDLE, ...LEFT_CREST]) +
  slab('rock', [4, 4, 5], LEFT_CREST, [...LEFT_TOP, ...LEFT_GULLY]) +
  slab('rock', [-5, 4, 4], LEFT_GULLY, [...SUMMIT_LEFT, ...UPPER_CREST, ...LEFT_SPUR]) +
  slab('rock', [4, 4, 6], LEFT_SPUR, HOLLOW) +
  slab('rock', [-4, 5, 5], HOLLOW, RIGHT_SPUR) +
  slab('rock', [6, 5, 4], [...UPPER_CREST, ...RIGHT_SPUR], [...SUMMIT_RIGHT, ...RIGHT_GULLY]) +
  slab('rock', [1, 4, 6], RIGHT_GULLY, [...RIGHT_FALL, ...FALL_GULLY]) +
  slab('rock', [-4, 4, 5], FALL_GULLY, [...BLUFF_TOP, ...BLUFF_CREST]) +
  slab('rock', [6, 3, 4], BLUFF_CREST, BLUFF_SIDE)

const breaks = () =>
  slab('rock', [5, 1, 5], RIGHT_SPUR, [[474, 330], [508, 420], [548, 520], [556, FOOT]]) +
  slab('rock', [3, 2, 7], RIGHT_GULLY.slice(2), [[546, 372], [560, 450], [597, 500], [599, FOOT]]) +
  slab('rock', [7, 1, 3], [[650, 440], [668, 540], [672, FOOT]], BLUFF_SIDE.slice(2))

const COULOIR = LEFT_GULLY.slice(0, 3)
const snow = () => fill('snow0/snow1/50', angular([...SUMMIT_LEFT, ...SUMMIT_RIGHT, [450, 222], [420, 290], [396, 262], [366, 226], [334, 226]])) +
  slab('snow', [-4, 5, 4], [...COULOIR, [366, 240], [396, 284], [420, 301]], [...SUMMIT_LEFT, ...UPPER_CREST]) +
  slab('snow', [5, 5, 4], UPPER_CREST, [...SUMMIT_RIGHT, [494, 249], [498, 296], [518, 356], [488, 301], [478, 251], [464, 265], [456, 229], [444, 272]]) +
  slab('snow', [5, 5, 4], [[256, 206], [252, 246], [282, 236], [310, 272]], [[296, 218], ...COULOIR]) +
  slab('snow', [1, 6, 4], [[92, 280], [144, 262], [184, 265]], LEFT_SADDLE.slice(0, 2)) +
  slab('snow', [1, 6, 4], [[490, 211], [500, 256], [512, 265]], [[514, 235], [530, 289], [560, 325], [540, 318]])

const waterfall = () => `<defs><radialGradient id="spray">${stop(0, '{snow0}', 0.4)}${stop(0.5, '{snow0}', 0.14)}${stop(1, '{snow0}', 0)}</radialGradient></defs>` +
  fill('snow1', 'M592 424L606 425 603 480 605 560 609 640H589L592 560 594 480Z', ' opacity="0.3"') +
  fill('snow0', 'M593 424L605 425Q601 432 601.5 480L602 550 604 640H594L596 550 596.5 480Q597 432 593 424Z', ' opacity="{fall}"') +
  '<ellipse cx="599" cy="636" rx="44" ry="22" fill="url(#spray)"/>'

export const greatMountain = () => rock() + breaks() + snow() + waterfall()
