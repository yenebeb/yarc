import { air, angular, fill, HORIZON, inAir, slab } from './draw.mjs'

const FOOT = HORIZON + 10

const FARTHEST = [
  [[700, FOOT], [700, 548], [726, 528], [744, 534], [756, 562], [772, 578], [778, 612], [792, FOOT]],
  [[866, FOOT], [880, 616], [898, 596], [908, 562], [930, 546], [950, 512], [990, 520], [990, FOOT]]
]
const FARTHER = [
  [[640, FOOT], [640, 470], [676, 446], [694, 432], [710, 452], [726, 474], [734, 520], [750, 548], [756, 598], [776, FOOT]],
  [[890, FOOT], [906, 604], [912, 552], [934, 512], [944, 464], [974, 440], [992, 398], [1016, 384], [1080, 410], [1080, FOOT]]
]

const LEFT_BACK = [[540, 292], [566, 296], [590, 326], [622, 344]]
const LEFT_CREST = [[622, 344], [626, 392], [648, 452], [652, 540], [668, FOOT]]
const LEFT_SIDE = [[622, 344], [650, 366], [664, 408], [692, 434], [700, 488], [722, 534], [728, 590], [750, FOOT]]
const RIGHT_CREST = [[1078, 318], [1070, 380], [1032, 446], [1036, 530], [1010, FOOT]]
const RIGHT_SIDE = [[1078, 318], [1050, 342], [1034, 386], [1000, 418], [990, 476], [966, 512], [956, 578], [936, 606], [924, FOOT]]
const RIGHT_BACK = [[1078, 318], [1112, 334], [1136, 362], [1190, 380]]

const NEAREST = [
  [[540, FOOT], ...LEFT_BACK, ...LEFT_SIDE],
  [[1190, FOOT], ...RIGHT_BACK.toReversed(), ...RIGHT_SIDE]
]
const nearestFaces = () =>
  slab('spur', [-4, 3, 4], [[540, 292], [540, FOOT]], [...LEFT_BACK, ...LEFT_CREST]) + slab('spur', [5, 4, 4], LEFT_CREST, LEFT_SIDE) +
  slab('spur', [-5, 4, 4], RIGHT_SIDE, RIGHT_CREST) + slab('spur', [4, 3, 4], RIGHT_CREST, [...RIGHT_BACK, [1190, FOOT]])

export const SPUR_AIR = air('farthest', 520, ['{far/haze/45}'], ['{far/haze/92}']) + air('farther', 420, ['{far/haze/12}'], ['{far/haze/74}']) + air('nearest', 330, ['{haze}', 0.06], ['{haze}', 0.55])

export const spurs = () => inAir('farthest', FARTHEST) + inAir('farther', FARTHER) + fill('spur0/spur1/50', NEAREST.map(angular).join('')) + nearestFaces() + inAir('nearest', NEAREST)
