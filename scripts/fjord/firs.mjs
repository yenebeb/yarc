import { tenth } from './draw.mjs'

const FIRS = {
  old: {
    lit: [[5, 88], [8, 78], [7, 71], [13, 61], [11, 54], [17, 44], [15, 36], [21, 25], [17, 17], [23, 7]],
    shaded: [[4, 85], [9, 74], [12, 64], [10, 57], [16, 48], [18, 37], [14, 30], [22, 19], [20, 8]]
  },
  full: {
    lit: [[6, 84], [12, 70], [17, 55], [22, 40], [27, 24], [29, 7]],
    shaded: [[7, 80], [11, 67], [19, 50], [21, 37], [28, 19], [26, 6]]
  },
  windswept: {
    lit: [[8, 82], [14, 71], [21, 58], [17, 50], [27, 38], [24, 28], [31, 15], [22, 6]],
    shaded: [[3, 86], [5, 73], [8, 60], [7, 50], [12, 38], [10, 27], [16, 13], [14, 5]]
  },
  bare: {
    lit: [[4, 86], [7, 76], [6, 69], [12, 56], [5, 47], [14, 38], [6, 28]],
    shaded: [[5, 80], [8, 70], [13, 63], [6, 53], [11, 42], [15, 31], [5, 24]]
  },
  young: {
    lit: [[8, 74], [15, 50], [21, 27], [24, 6]],
    shaded: [[9, 68], [14, 47], [22, 22], [21, 5]]
  }
}

const notch = ([reach, height]) => [reach * 0.42, height + 2.5]
const at = (side, [reach, height]) => tenth(side * reach) + ' ' + tenth(-height)

function outline(boughs, side) {
  let from = [0, 100], path = ''
  for (const bough of boughs) {
    const bend = [from[0] + (bough[0] - from[0]) * 0.4, bough[1] + (from[1] - bough[1]) * 0.3]
    path += `Q${at(side, bend)} ${at(side, bough)}L${at(side, notch(bough))}`
    from = notch(bough)
  }
  return path
}

function litBoughs(boughs) {
  let from = [0, 100], path = ''
  for (const bough of boughs) {
    const bend = [from[0] + (bough[0] - from[0]) * 0.4, bough[1] + (from[1] - bough[1]) * 0.3]
    path += `M${at(1, from)}Q${at(1, bend)} ${at(1, bough)}L${at(1, [bough[0] * 0.1, bough[1] + (from[1] - bough[1]) * 0.42])}Z`
    from = notch(bough)
  }
  return path
}

export const firShapes = () => Object.entries(FIRS).map(([name, { lit, shaded }]) =>
  `<g id="fir-${name}"><path d="M-2 3H2L1-32H-1Z"/><path d="M0-100${outline(lit, 1)}L0-3L0-100${outline(shaded, -1)}L0-3Z"/><path d="${litBoughs(lit)}" fill="currentColor"/></g>`).join('')

export const fir = (kind, x, y, height, lightFrom, width = 1) =>
  `<use href="#fir-${kind}" transform="translate(${tenth(x)} ${tenth(y)})scale(${Math.round(height * width * lightFrom) / 100} ${Math.round(height) / 100})"/>`

export const wood = (firs, dark, light) => `<g fill="{${dark}}" color="{${light}}">${firs.join('')}</g>`

export function treeline(from, to, tallest, random) {
  let path = `M${from} 641`, x = from, clump = 0.5
  while (x < to) {
    if (random() < 0.24) clump = 0.45 + random() * 0.6
    const height = tallest(x) * clump * (0.6 + random() * 0.55), width = 3.5 + height * 0.3 + random() * 3, foot = height * (0.25 + random() * 0.2), rise = height - foot
    const step = ([across, up]) => `l${tenth(width * across)} ${tenth(-rise * up)}`
    path += `L${tenth(x)} ${tenth(641 - foot)}` + [[0.34, 0.42], [-0.14, 0.03], [0.3, 0.55], [0.24, -0.5], [-0.1, -0.03]].map(step).join('')
    x += width * (0.55 + random() * 0.4)
  }
  return path + `L${tenth(to)} 641Z`
}
