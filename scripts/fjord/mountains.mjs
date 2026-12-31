import { BROAD_WALL, broadWall } from './broad-wall.mjs'
import { air, inAir } from './draw.mjs'
import { GREAT_MOUNTAIN, greatMountain } from './great-mountain.mjs'
import { SPUR_AIR, spurs } from './spurs.mjs'

const AIR = `<defs>${SPUR_AIR}${air('wall-air', 330, ['{haze}', 0], ['{haze}', 0.36])}${air('mountain-air', 380, ['{haze}', 0], ['{haze}', 0.22])}</defs>`

export const draw = () => AIR + spurs() + broadWall() + inAir('wall-air', [BROAD_WALL]) + greatMountain() + inAir('mountain-air', [GREAT_MOUNTAIN])
