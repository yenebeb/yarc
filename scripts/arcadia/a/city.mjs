import { merged } from './stone.mjs'
import { crag } from './rock.mjs'
import { arcade, house, rotunda, tower } from './buildings.mjs'
import { cypress, pine } from './trees.mjs'

const NEAR_EDGE = 1650, VANISH = 900
const terrace = (height, wall, until, bays, share, lit) => arcade({ from: NEAR_EDGE, height: wall, lift: height - wall, vanish: VANISH, until, bays, open: false, thick: 0.02, share, tall: 0.7, rail: 0.1, lit }).drawing

const QUAYSIDE = 146, MIDDLE = 268, UPPER = 404
const causeway = () => arcade({ from: 214, height: 166, vanish: 760, until: 546, bays: 9, thick: 0.022 }).drawing

const LEFT_CLIFF = {
  seed: 5, lip: 11, leafSize: 15, turns: [0, 1, -1, 2, 3, 4],
  benches: [[0, 2, 420, 14, 0.8], [1, 4, 500, 20, 0.8], [0, 3, 578, -12, 0.3]],
  ridges: [
    [[-30, 330], [-30, 640]],
    [[30, 326], [20, 450], [30, 640]],
    [[78, 330], [92, 440], [80, 640]],
    [[122, 376], [126, 500], [136, 640]],
    [[160, 400], [176, 520], [170, 640]],
    [[196, 470], [214, 560], [208, 640]],
    [[222, 540], [236, 640]]
  ]
}

const RIGHT_CLIFF = {
  seed: 14, lip: 10, leafSize: 15, turns: [-4, -2, -3, 0, -2, 1],
  benches: [[1, 5, 520, -60, 0.9], [2, 5, 404, -50, 0.9]],
  ridges: [
    [[1160, 590], [1150, 640]],
    [[1226, 530], [1210, 640]],
    [[1300, 462], [1290, 560], [1296, 640]],
    [[1362, 396], [1372, 500], [1360, 640]],
    [[1440, 352], [1434, 480], [1440, 640]],
    [[1530, 318], [1524, 420], [1530, 640]],
    [[1606, 300], [1606, 640]]
  ]
}

const row = (count, wide, tall, up = 0.24) => Array.from({ length: count }, (_opening, index) => [(index + 0.5) / count - wide / 2, up, wide, tall])

const leftCity = () => house({ x: -30, foot: 340, width: 108, height: 84, roof: 30, openings: row(4, 0.12, 0.5) }) +
  tower({ x: 104, foot: 400, width: 46, height: 216, rows: 3 }) +
  cypress(140, 408, 78) + cypress(156, 412, 54) +
  crag(LEFT_CLIFF) +
  house({ x: 24, foot: 641, width: 150, height: 92, roof: 26, openings: row(4, 0.14, 0.6, 0.02), dark: [0, 1, 3] }) +
  tower({ x: 208, foot: 642, width: 62, height: 236, rows: 3, slim: 0.84 })

const upperTown = () => rotunda({ x: 1506, foot: 350, width: 136, height: 82, bays: 7 }) +
  cypress(1426, 366, 82) + cypress(1444, 360, 58) + terrace(UPPER, 86, 1366, 9, 0.5, [1, 2, 6]) +
  tower({ x: 1376, foot: 444, width: 50, height: 258, rows: 4 }) + cypress(1347, 450, 52) + cypress(1336, 456, 36)

const middleTown = () => house({ x: 1500, foot: 450, width: 130, height: 74, depth: 0.07, roof: 28, openings: row(5, 0.1, 0.46) }) +
  house({ x: 1410, foot: 480, width: 70, height: 56, roof: 22, openings: row(3, 0.14, 0.48) }) + cypress(1490, 462, 66) +
  house({ x: 1300, foot: 510, width: 58, height: 44, openings: row(2, 0.18, 0.5) }) +
  terrace(MIDDLE, 58, 1258, 12, 0.5, [3, 5, 6, 10]) + tower({ x: 1262, foot: 548, width: 32, height: 142, rows: 2 })

const lowerTown = () => house({ x: 1526, foot: 530, width: 90, height: 62, depth: 0.06, openings: row(3, 0.14, 0.5) }) +
  house({ x: 1338, foot: 562, width: 78, height: 50, roof: 18, openings: row(3, 0.14, 0.5) }) +
  pine(1462, 540, 74, -0.14) + cypress(1434, 552, 56) +
  house({ x: 1196, foot: 590, width: 52, height: 40, roof: 14, openings: row(3, 0.14, 0.5) }) +
  terrace(QUAYSIDE, QUAYSIDE, 1136, 9, 0.66, [4, 7]) + tower({ x: 1138, foot: 641, width: 24, height: 98, rows: 2 })

const causewayGate = () => tower({ x: 546, foot: 641, width: 24, height: 116, rows: 2 })

export const draw = () => merged(leftCity() + causeway() + causewayGate() + crag(RIGHT_CLIFF) + upperTown() + middleTown() + lowerTown())
