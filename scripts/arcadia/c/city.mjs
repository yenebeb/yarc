import { arcade, domedHall, ledge, round, spire, square, tower, wall, widened } from './architecture.mjs'
import { crag } from './rock.mjs'
import { flight } from './stairs.mjs'
import { cypresses, pine } from './trees.mjs'

const QUAY = round(1440, 430, 9)
const GARDEN = round(1455, 300, 7)
const LONG_ARCADE = round(1486, 246, 7)
const CITADEL = round(1500, 138, 6)

const citadel = () =>
  domedHall({ centre: 1520, radius: 62, foot: 340, eaves: 278, sides: 6, height: 0.92 }) +
  wall(CITADEL, 334, 430) + arcade(CITADEL, { sill: 388, height: 27, bays: 2, open: 0.24, reveal: 0, lit: [1, 0, 1] }) + ledge(CITADEL, 334) +
  tower({ centre: 1384, radius: 34, foot: 440, top: 112, slits: [352], room: 2.1 })

const longArcade = () => wall(LONG_ARCADE, 422, 520) + arcade(LONG_ARCADE, { sill: 492, height: 54, bays: 2, open: 0.66, lit: [1, 0, 1, 1, 0] }) + ledge(LONG_ARCADE, 422)

const gardenHall = () =>
  tower({ centre: 1136, radius: 16, corner: -24, foot: 530, top: 236, slits: [440] }) + domedHall({ centre: 1196, radius: 42, foot: 516, eaves: 458, sides: 6, height: 0.9 })

const garden = () => cypresses([[1254, 512, 46], [1268, 512, 66], [1426, 506, 54]]) +
  wall(GARDEN, 508, 600) + arcade(GARDEN, { sill: 556, height: 24, bays: [0, 0, 0, 0, 2, 2, 2], open: 0.2, reveal: 0, lit: [1, 0, 1, 1] }) + ledge(GARDEN, 508) + flight([1282, 590], [1384, 508], 10, { landing: 14, direction: [1.6, 0, 1.2] })

const CLIFF = {
  skyline: [[940, 640], [956, 604], [990, 566], [1030, 538], [1080, 522], [1160, 510], [1200, 508]],
  ridges: [[941, [936, 642]], [984, [972, 600], [966, 642]], [1036, [1030, 580], [1020, 642]], [1054, [1060, 580], [1052, 642]], [1110, [1100, 570], [1096, 642]], [1160, [1156, 642]], [1200, [1200, 642]]],
  turns: [-3, -1.8, 1.8, -2.2, -0.6, 1.2],
  cuts: [552, 586],
  turf: [0, 12, 10, 14, 12, 10],
  seed: 3
}
const cliff = () => pine(1028, 544, 84, 44, -8) + crag(CLIFF)

const quay = () => cypresses([[1448, 580, 50]]) + wall(QUAY, 578, 642) + arcade(QUAY, { sill: 642, height: 49, bays: 2, open: 0.72, lit: [0, 0, 1, 0, 0] }) + ledge(QUAY, 578)

const WATER_GATE = square(1196, 38, 26)
const waterGate = () => wall(WATER_GATE, 548, 642) + arcade(WATER_GATE, { sill: 642, height: 70, bays: 1, open: 0.56, lit: [1, 0] }) +
  spire(widened(WATER_GATE, 3), 548, 0.3) + ledge(WATER_GATE, 546)

const mole = () => {
  const plan = { centre: 1040, radius: 130, corners: [-90, -60, -30, 0] }
  return wall(plan, 608, 642) + arcade(plan, { sill: 642, height: 23, bays: [1, 2, 3], open: 0.7, lit: [0] }) + ledge(plan, 608, { thickness: 3, reach: 1.5, shade: 2 }) +
    tower({ centre: 914, radius: 11, corner: -24, foot: 642, top: 520 })
}

export const city = () => citadel() + longArcade() + gardenHall() + cliff() + garden() + mole() + quay() + waterGate()
