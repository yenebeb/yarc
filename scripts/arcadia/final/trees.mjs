import { face } from './stone.mjs'

const cypress = (x, foot, height) => {
  const half = height * 0.115
  return face('leaf', [-2, 1, 1], [[x, foot - height], [x - half * 0.55, foot - height * 0.66], [x - half, foot - height * 0.28], [x - half * 0.6, foot], [x + half * 0.1, foot], [x + half * 0.2, foot - height * 0.4]]) +
    face('leaf', [3, 1, 1], [[x, foot - height], [x + half * 0.2, foot - height * 0.4], [x + half * 0.1, foot], [x + half * 0.6, foot], [x + half, foot - height * 0.28], [x + half * 0.6, foot - height * 0.64]])
}
export const cypresses = (x, foot, heights) => heights.map((height, index) => cypress(x + index * height * 0.21, foot + index % 2 * 3, height)).join('')
