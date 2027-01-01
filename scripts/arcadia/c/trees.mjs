import { face, flat } from './paint.mjs'

const SPINDLE = [[0, -1], [0.42, -0.74], [0.82, -0.44], [1, -0.2], [0.72, 0]]

export function cypress(x, foot, height, width = height * 0.12) {
  const side = (toward) => SPINDLE.toReversed().map(([wide, high]) => [x + toward * wide * width, foot + high * height])
  const waist = [[x + width * 0.3, foot - height * 0.3], [x + width * 0.1, foot]]
  return face('leaf', [-2, 1, 1], [...side(-1), ...waist]) + face('leaf', [3, 0, 1], [...side(1), ...waist])
}
export const cypresses = (list) => list.map((tree) => cypress(...tree)).join('')

const CROWN = [[-1, 0], [-0.9, -0.22], [-0.64, -0.36], [-0.44, -0.36], [-0.22, -0.52], [0.12, -0.55], [0.36, -0.42], [0.6, -0.42], [0.88, -0.24], [1, 0.02], [0.72, 0.1], [0.34, 0.06], [-0.06, 0.13], [-0.5, 0.07], [-0.8, 0.1]]
const SUNLIT = [[-1, 0], [-0.9, -0.22], [-0.64, -0.36], [-0.44, -0.36], [-0.22, -0.52], [0.12, -0.55], [0.3, -0.45], [0.02, -0.34], [-0.16, -0.2], [-0.5, -0.17], [-0.7, -0.03]]
const SUNLIT_LOBE = [[0.36, -0.42], [0.6, -0.42], [0.88, -0.24], [0.6, -0.18], [0.3, -0.24]]

/** A stone pine: a tall bare trunk that forks under a wide, flat crown. */
export function pine(x, foot, height, spread, lean = 0) {
  const under = foot - height + spread * 0.55, fork = under + (foot - under) * 0.42, thick = Math.max(1.1, spread * 0.032)
  const at = ([wide, high]) => [x + lean + wide * spread, under + high * spread * 1.3]
  const limb = (toX, toY, wide) => [[x + lean * 0.5 - thick, fork], [x + lean + toX * spread - wide, under + toY * spread], [x + lean + toX * spread + wide, under + toY * spread], [x + lean * 0.5 + thick, fork]]
  return flat('bark', [[[x - thick * 1.7, foot], ...[limb(0, 0, 0)[0]], limb(0, 0, 0)[3], [x + thick * 1.5, foot]], limb(-0.42, 0, 0.6), limb(0.1, 0, 0.8), limb(0.5, 0, 0.6)]) +
    face('leaf', [2, 0, 1], CROWN.map(at)) + face('leaf', [-1, 3, 1], SUNLIT.map(at)) + face('leaf', [1, 3, 1], SUNLIT_LOBE.map(at))
}
