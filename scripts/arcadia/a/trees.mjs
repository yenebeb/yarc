import { face } from './stone.mjs'

const leafOf = (plane) => (plane ? plane + 'Leaf' : 'leaf')

/** A cypress: a slim flame with a sunny and a shaded side. */
export function cypress(x, foot, height, plane = '') {
  const width = height * 0.2
  const line = (side) => [[0, 1], [0.28, 0.82], [0.44, 0.55], [0.5, 0.28], [0.3, 0.06], [0.08, 0]].map(([out, up]) => [x + side * out * width, foot - up * height])
  const spine = [[0, 1], [0.1, 0.7], [-0.08, 0.45], [0.1, 0.2], [0, 0]].map(([out, up]) => [x + out * width, foot - up * height])
  return face(leafOf(plane), [-3, 1, 1], [...line(-1), ...spine.toReversed()]) + face(leafOf(plane), [3, 1, 1], [...line(1), ...spine.toReversed()])
}

const CANOPY = [[-0.5, 0.02], [-0.47, -0.1], [-0.33, -0.2], [-0.12, -0.27], [0.14, -0.26], [0.36, -0.18], [0.5, -0.06], [0.44, 0.04], [0.2, 0.08], [-0.1, 0.06], [-0.3, 0.09]]
const SUNNY = [[-0.47, -0.1], [-0.33, -0.2], [-0.12, -0.27], [0.14, -0.26], [0.36, -0.18], [0.5, -0.06], [0.28, -0.07], [0.1, -0.13], [-0.12, -0.08], [-0.3, -0.1]]

/** A stone pine: a leaning trunk and a flat crown. */
export function pine(x, foot, height, lean = 0.12, plane = '') {
  const leaf = leafOf(plane), width = height * 1.05, top = [x + lean * height, foot - height * 0.74]
  const crown = (points, [centreX, centreY], size) => points.map(([across, down]) => [centreX + across * size, centreY + down * size])
  const limb = (toX, toY, thick) => [[x - thick, foot], [x + thick, foot], [toX + thick * 0.5, toY], [toX - thick * 0.5, toY]]
  const side = [top[0] + width * 0.3, top[1] + height * 0.14]
  return face(leaf, [0, -1, 1], limb(top[0], top[1], height * 0.032)) + face(leaf, [0, -1, 1], [[x + lean * height * 0.45, foot - height * 0.36], [x + lean * height * 0.55, foot - height * 0.42], [side[0], side[1]], [side[0] - height * 0.03, side[1]]]) +
    face(leaf, [0, -1, 2], crown(CANOPY, side, width * 0.5)) + face(leaf, [0, 5, 1], crown(SUNNY, side, width * 0.5)) +
    face(leaf, [0, -1, 2], crown(CANOPY, top, width)) + face(leaf, [0, 5, 1], crown(SUNNY, top, width))
}
