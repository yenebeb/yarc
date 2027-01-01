import { seeded } from '../../fjord/draw.mjs'
import { face, flat } from './stone.mjs'

const vary = (random, least, most) => least + (most - least) * random()

/** A tuft of needles: its lit side, its darker side, and below them nothing but the shade of the cushion. */
function tuft(x, y, width, height, random) {
  const rim = [180, 148, 116, 86, 56, 26, 0].map((degrees, index) => {
    const turn = degrees * Math.PI / 180, out = vary(random, 0.93, 1.07)
    return [x + Math.cos(turn) * width / 2 * out, y - Math.sin(turn) * height * out - (index === 0 ? height * 0.1 : 0)]
  })
  const fold = [x + width * vary(random, 0, 0.1), y - height * vary(random, 0.3, 0.45)], low = [x - width * vary(random, 0.12, 0.2), y - height * vary(random, 0.12, 0.3)]
  const cleft = [x + width * vary(random, 0.24, 0.3), y - height * vary(random, 0.2, 0.3)]
  return flat('pine1', [[...rim, [x + width * 0.3, y + height * 0.3], [x - width * 0.3, y + height * 0.3]]]) +
    face('pine', [-2, 2, 1], [rim[0], rim[1], rim[2], rim[3], fold, low]) + face('pine', [1, 2, 0.5], [rim[3], rim[4], rim[5], cleft, fold])
}

/** One flat cushion of the crown, from tufts of different sizes side by side. */
function cushion(x, y, width, height, random) {
  const belly = [[-0.5, -0.12], [-0.36, 0.1], [-0.2, 0.05], [-0.04, 0.17], [0.14, 0.07], [0.3, 0.15], [0.46, 0.02], [0.5, -0.12], [0.3, -0.5], [-0.3, -0.5]]
  const count = Math.round(width / 62), places = Array.from({ length: count }, (_tuft, index) => (index + 0.5) / count * 2 - 1)
  const tufts = places.map((place, index) => tuft(x + place * width * 0.42 + vary(random, -6, 6), y - height * (0.5 * (1 - place ** 2) + (index % 2 ? 0.14 : 0)), width / count * vary(random, 1.35, 1.7), height * vary(random, 0.42, 0.54), random))
  const backFirst = tufts.map((drawing, index) => [index % 2 ? 0 : 1, drawing]).sort(([one], [other]) => one - other).map(([, drawing]) => drawing)
  return flat('pine1', [belly.map(([across, down]) => [x + across * width, y + down * height])]) + backFirst.join('')
}

const trunk = () => face('bark', [-3, 1, 1], [[1612, 640], [1572, 470], [1526, 350], [1470, 262], [1478, 256], [1540, 344], [1588, 466], [1626, 640]]) +
  flat('bark1', [[[1626, 640], [1588, 466], [1540, 344], [1500, 290], [1511, 286], [1556, 340], [1606, 462], [1642, 640]], [[1520, 344], [1420, 262], [1372, 226], [1384, 222], [1430, 254], [1532, 330]], [[1548, 372], [1552, 290], [1566, 230], [1576, 232], [1562, 300], [1566, 400]]])

export function pine() {
  const random = seeded(23)
  return trunk() + cushion(1562, 282, 210, 62, random) + cushion(1286, 232, 190, 62, random) + cushion(1540, 190, 290, 112, random) + cushion(1390, 212, 320, 106, random)
}
