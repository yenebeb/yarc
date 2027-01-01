import { seeded } from '../../fjord/draw.mjs'
import { face, flat, sealed } from './stone.mjs'

/** A limb that gets thinner along its bends, its left side in the sun. Each bend is an x, a y and how thick it is there. */
function limb(bends) {
  const edge = (share) => bends.map(([x, y, thick], index) => {
    const [before, after] = [bends[Math.max(0, index - 1)], bends[Math.min(bends.length - 1, index + 1)]]
    const [right, down] = [after[0] - before[0], after[1] - before[1]], long = Math.hypot(right, down)
    return [x + down / long * thick * share, y - right / long * thick * share]
  })
  const [left, middle, right] = [0.5, 0.05, -0.5].map(edge)
  return face('bark', [-3, 1, 1], [...left, ...middle.toReversed()]) + flat('bark1', [[...middle, ...right.toReversed()]])
}

const LIMBS = [
  [[1528, 322, 11], [1470, 268, 9], [1396, 210, 5]],
  [[1566, 410, 17], [1584, 322, 13], [1590, 240, 9]],
  [[1630, 720, 44], [1604, 540, 36], [1566, 400, 27], [1524, 308, 19], [1470, 204, 10]]
]

const TUFT = [[-0.5, 0], [-0.47, -0.42], [-0.28, -0.84], [0.02, -1], [0.3, -0.88], [0.47, -0.46], [0.5, 0]]
/** One flat cushion of needles: dark below, and on it a few tufts, each with a side in the sun and a side that turns away. */
function cushion({ x, y, width, height, tufts, seed }) {
  const random = seeded(seed), vary = (least, most) => least + (most - least) * random()
  const belly = [[-0.5, -0.1], [-0.38, 0.12], [-0.2, 0.06], [-0.02, 0.2], [0.18, 0.1], [0.34, 0.18], [0.48, 0], [0.4, -0.42], [0, -0.6], [-0.4, -0.42]].map(([across, up]) => [x + across * width, y + up * height])
  const drawn = tufts.map(([across, up, wide, tall]) => {
    const rim = TUFT.map(([side, rise]) => [x + (across + side * wide) * width, y - (up - rise * tall * vary(0.94, 1.06)) * height])
    const at = (side, rise) => [x + (across + side * wide) * width, y - (up + rise * tall) * height]
    const fold = at(vary(0.02, 0.12), vary(0.34, 0.46)), low = at(vary(-0.24, -0.16), vary(0.06, 0.18)), notch = at(0.3, 0.3)
    return flat('pine1', [[...rim, at(0.34, -0.2), at(0.06, -0.36), at(-0.3, -0.16)]]) + face('pine', [-2, 2, 1], [...rim.slice(0, 4), fold, low]) + face('pine', [1, 2, 0.5], [...rim.slice(3, 6), notch, fold])
  }).join('')
  return flat('pine1', [belly]) + sealed(drawn)
}

const CROWN = [
  { x: 1590, y: 258, width: 170, height: 56, seed: 3, tufts: [[-0.1, 0.34, 0.5, 0.5], [-0.28, 0.02, 0.44, 0.5]] },
  { x: 1572, y: 170, width: 230, height: 92, seed: 5, tufts: [[0.02, 0.4, 0.5, 0.55], [-0.24, 0.16, 0.5, 0.5]] },
  { x: 1436, y: 222, width: 268, height: 78, seed: 11, tufts: [[0.06, 0.48, 0.42, 0.62], [-0.18, 0.28, 0.38, 0.6], [0.3, 0.22, 0.4, 0.62], [-0.34, -0.02, 0.32, 0.5], [0.08, 0.06, 0.34, 0.52]] }
]
export const pine = () => LIMBS.map(limb).join('') + CROWN.map(cushion).join('')
