import { HORIZON, seeded, stop } from '../../fjord/draw.mjs'
import { face, flat, outline } from './stone.mjs'

/** How a side of rock faces: across its corners, each an x, a y and how far it stands out towards us. */
function facing([first, second, third]) {
  const [one, other] = [second, third].map((corner) => corner.map((value, axis) => value - first[axis]))
  const [right, down, near] = [0, 1, 2].map((axis) => one[(axis + 1) % 3] * other[(axis + 2) % 3] - one[(axis + 2) % 3] * other[(axis + 1) % 3])
  const long = Math.hypot(right, down, near) / (near < 0 ? -3 : 3)
  return [right / long, -down / long, near / long].map((value) => Math.round(value * 10) / 10)
}

/** A crag of rough, rounded rock: lines that run down from its top to the water, and the sides between them. */
function crag(name, lines, { bulge, rough, slope, seed }) {
  const random = seeded(seed), flatCorner = ([x, y]) => [x, y]
  const corners = lines.map((line, index) => line.map(([x, y], step) => [x, y, Math.sin(Math.PI * index / (lines.length - 1)) * bulge + step * slope + (random() - 0.5) * rough]))
  return flat(`${name}0/${name}1/45`, [[...lines.map(([top]) => top), ...lines.map((line) => line.at(-1)).reverse()]]) + corners.slice(1).map((line, index) => {
    const before = corners[index]
    return line.slice(1).flatMap((point, step) => {
      const [upLeft, upRight, lowRight, lowLeft] = [before[step], line[step], point, before[step + 1]]
      const sides = [[[upLeft, upRight, lowRight], [upLeft, lowRight, lowLeft]], [[upLeft, upRight, lowRight, lowLeft]], [[upLeft, upRight, lowLeft], [upRight, lowRight, lowLeft]]][(index * 2 + step) % 3]
      return sides.map((side) => face(name, facing(side), side.map(flatCorner)))
    }).join('')
  }).join('')
}

const silhouette = (lines) => outline([...lines.map(([top]) => top), lines.at(-1).at(-1), lines[0].at(-1)])
const foot = (x) => [x, HORIZON + 1]

const LEFT_FAR = [
  [[540, 440], [536, 520], foot(530)], [[590, 452], [600, 540], foot(600)], [[650, 488], [664, 560], foot(668)], [[706, 540], [722, 592], foot(730)], [[738, 590], [752, 616], foot(762)]
]
const RIGHT_FAR = [
  [[896, 604], [890, 622], foot(880)], [[960, 566], [950, 604], foot(944)], [[1050, 530], [1040, 584], foot(1036)], [[1150, 508], [1140, 570], foot(1130)],
  [[1260, 470], [1250, 560], foot(1240)], [[1380, 452], [1376, 550], foot(1370)], [[1490, 426], [1500, 540], foot(1500)], [[1600, 410], [1610, 540], foot(1620)]
]
const UPPER_HILL = [
  [[-10, 306], [-10, 420], [-10, 560]], [[62, 312], [84, 372], [70, 560]], [[136, 336], [120, 440], [150, 560]], [[204, 338], [214, 380], [226, 560]], [[268, 352], [262, 452], [282, 560]],
  [[330, 368], [330, 470], [330, 560]], [[420, 368], [430, 500], [420, 570]], [[520, 384], [520, 452], [500, 580]], [[552, 434], [548, 520], [570, 590]], [[604, 486], [620, 540], [630, 600]], [[652, 530], [664, 570], [680, 610]]
]
const LOWER_HILL = [
  [[-10, 470], [-10, 530], foot(-10)], [[96, 452], [70, 540], foot(90)], [[176, 500], [190, 524], foot(170)], [[262, 492], [246, 572], foot(270)], [[344, 482], [360, 524], foot(350)],
  [[440, 500], [430, 568], foot(450)], [[528, 510], [536, 540], foot(520)], [[592, 526], [586, 586], foot(606)], [[646, 540], [656, 576], foot(660)], [[690, 566], [700, 600], foot(708)]
]
const LEFT_GATE = [
  [[620, 566], [616, 600], foot(612)], [[646, 540], [640, 590], foot(646)], [[676, 529], [682, 560], foot(676)], [[706, 534], [704, 596], foot(712)], [[724, 556], [730, 586], foot(736)], [[732, 580], [742, 612], foot(748)]
]
const RIGHT_GATE = [
  [[914, 574], [904, 606], foot(898)], [[926, 538], [924, 578], foot(914)], [[952, 516], [940, 596], foot(946)], [[984, 513], [988, 556], foot(980)], [[1012, 524], [1006, 598], foot(1020)], [[1034, 550], [1044, 604], foot(1054)]
]
const HILLSIDE = { bulge: 70, rough: 56, slope: 40 }, ROCK = { bulge: 44, rough: 20, slope: 15 }, DISTANT = { bulge: 50, rough: 34, slope: 22 }

export const farCliffs = () => crag('hill', LEFT_FAR, { ...DISTANT, seed: 3 }) + crag('hill', RIGHT_FAR, { ...DISTANT, seed: 5 }) + `<path fill="url(#arcadia-haze)" d="${silhouette(LEFT_FAR)}${silhouette(RIGHT_FAR)}"/>`
export const upperHill = () => crag('cliff', UPPER_HILL, { ...HILLSIDE, seed: 12 })
export const lowerHill = () => crag('cliff', LOWER_HILL, { ...HILLSIDE, seed: 31 })
export const gateCrags = () => crag('cliff', LEFT_GATE, { ...ROCK, seed: 4 }) + crag('cliff', RIGHT_GATE, { ...ROCK, seed: 9 })

export const HAZE = `<defs><linearGradient id="arcadia-haze" gradientUnits="userSpaceOnUse" x1="0" y1="420" x2="0" y2="${HORIZON}">${stop(0, '{haze}', 0)}${stop(1, '{haze}', 0.75)}</linearGradient></defs>`
