import { HORIZON, stop } from '../../fjord/draw.mjs'
import { house, tower } from './buildings.mjs'
import { crag } from './rock.mjs'
import { face, outline } from './stone.mjs'

const CRAG = {
  seed: 5, turns: [-6, -3, -1, 2, 5, 2, 5], ledges: [[1, 2, 540, 14], [5, 6, 566, 6]],
  ridges: [
    [[906, 560], [896, 606], [890, 641]], [[914, 496], [908, 560], [902, 641]], [[938, 452], [930, 530], [936, 641]], [[1000, 448], [1006, 530], [994, 641]],
    [[1018, 458], [1024, 540], [1030, 641]], [[1028, 504], [1034, 560], [1040, 641]], [[1082, 508], [1076, 560], [1086, 641]], [[1096, 548], [1108, 600], [1112, 641]]
  ]
}
export const gate = () => tower({ x: 968, foot: 456, top: 190, width: 46, plane: 'gate', slits: 3 }) + house({ x: 1054, foot: 512, width: 48, height: 34, size: 0.52, plane: 'gate' }) + crag('gaterock', CRAG) +
  tower({ x: 884, foot: 641, top: 594, width: 13, plane: 'gate', slits: 0 })

const WEST = [[700, 641], [700, 560], [748, 584], [776, 618], [790, 641]]
const EAST = [[852, 641], [872, 620], [910, 596], [1040, 556], [1120, 520], [1190, 500], [1270, 462], [1350, 452], [1440, 414], [1600, 392], [1600, 641]]
const SUNNY_SLOPES = [[[1120, 520], [1190, 500], [1210, 560], [1150, 600], [1090, 596]], [[1270, 462], [1350, 452], [1380, 540], [1300, 590], [1256, 540]]]
/** Distant land: soft outlines that fade towards the water. */
export const farLand = () => [WEST, EAST].map((land) => face('hill', [0, 1, 2], land)).join('') + SUNNY_SLOPES.map((slope) => face('hill', [-3, 3, 1], slope)).join('') +
  `<path fill="url(#arcadia-haze)" d="${outline(WEST)}${outline(EAST)}"/>`

export const HAZE = `<defs><linearGradient id="arcadia-haze" gradientUnits="userSpaceOnUse" x1="0" y1="420" x2="0" y2="${HORIZON}">${stop(0, '{haze}', 0)}${stop(1, '{haze}', 0.75)}</linearGradient></defs>`
