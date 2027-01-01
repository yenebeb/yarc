import { HORIZON, seeded, lerp } from '../../fjord/draw.mjs'
import { face } from './stone.mjs'

function onRidge(line, y) {
  const next = Math.max(1, line.findIndex((point) => point[1] >= y))
  const [[fromX, fromY], [toX, toY]] = [line[next - 1], line[next]]
  return [fromX + (toX - fromX) * Math.min(1, Math.max(0, (y - fromY) / (toY - fromY || 1))), y]
}
const between = (line, from, to) => line.filter(([, y]) => y > from + 2 && y < to - 2)

const BUSH = [[-0.5, 0], [-0.46, -0.3], [-0.24, -0.52], [0.08, -0.56], [0.36, -0.38], [0.5, 0]]

/** Low round scrub along a ledge. */
function scrub(from, to, leaf, random, size) {
  const count = Math.max(2, Math.round((to[0] - from[0]) / size))
  return Array.from({ length: count }, (_bush, index) => {
    const [x, y] = lerp(from, to, (index + 0.5) / count), wide = size * (1 + random() * 0.9), tall = size * (0.7 + random() * 0.8)
    const bush = BUSH.map(([across, up]) => [x + across * wide, y + 1 + up * tall])
    return face(leaf, [1, 1, 2], bush) + face(leaf, [0, 5, 1], [...bush.slice(1, 5), [x + wide * 0.12, y - tall * 0.34], [x - wide * 0.2, y - tall * 0.28]])
  }).join('')
}

/**
 * Sunny limestone. Ridges run from the top to the water and the facets between them turn with `turns`;
 * a bench [first strip, last strip, height, tilt, green] is a bright ledge across several facets.
 */
export function crag({ ridges, turns, benches, plane = '', seed, lip = 7, leafSize = 9 }) {
  const random = seeded(seed), rock = plane ? plane + 'Rock' : 'rock', leaf = plane ? plane + 'Leaf' : 'leaf'
  const levelAt = ([first, last, y, tilt], x) => {
    const [fromX, toX] = [onRidge(ridges[first], y)[0], onRidge(ridges[last + 1], y)[0]]
    return y + tilt * ((x - fromX) / (toX - fromX) - 0.5)
  }
  const meet = (bench, line) => onRidge(line, levelAt(bench, onRidge(line, bench[2])[0]))
  let walls = '', shelves = '', green = ''
  ridges.slice(1).forEach((right, strip) => {
    const left = ridges[strip], turn = turns[strip]
    const crossing = benches.filter(([first, last]) => strip >= first && strip <= last).map((bench) => ({ bench, edge: [meet(bench, left), meet(bench, right)] }))
      .filter(({ edge }) => edge[0][1] > left[0][1] + 8 && edge[1][1] > right[0][1] + 8).sort((one, other) => one.edge[0][1] - other.edge[0][1])
    const edges = [{ edge: [left[0], right[0]] }, ...crossing, { edge: [left.at(-1), right.at(-1)] }]
    edges.slice(1).forEach(({ edge: [lowLeft, lowRight] }, index) => {
      const { bench, edge: [highLeft, highRight] } = edges[index]
      const rightSide = [highRight, ...between(right, highRight[1], lowRight[1]), lowRight]
      const leftSide = [highLeft, ...between(left, highLeft[1], lowLeft[1]), lowLeft]
      const lean = index % 2 ? 1 : 0
      walls += face(rock, [turn, 1 + lean, 2], [...rightSide.map(([x, y]) => [x + 0.5, y]), ...leftSide.toReversed()])
      if (lowLeft[1] - highLeft[1] > 34 && random() < 0.75) {
        const split = 0.25 + random() * 0.5, sway = 0.15 + random() * 0.35, foot = lerp(lowLeft, lowRight, split), top = lerp(highLeft, highRight, split + (random() < 0.5 ? sway : -sway) * 0.6)
        const knee = lerp(top, foot, 0.5 + random() * 0.2)
        knee[0] += (random() - 0.5) * (highRight[0] - highLeft[0]) * 0.3
        walls += face(rock, [turn + (turn > 0 ? 2 : -2), lean, 2], turn > 0 ? [top, ...rightSide, foot, knee] : [top, knee, foot, ...leftSide.toReversed()])
      }
      if (!bench) return
      const [first, last, , , grown] = bench, deep = lip * (0.75 + random() * 0.5), middle = lerp(highLeft, highRight, 0.3 + random() * 0.4)
      shelves += face(rock, [Math.sign(turn), 6, 1], [highLeft, highRight, [highRight[0], highRight[1] + (strip === last ? 0.5 : deep * 0.8)], [middle[0], middle[1] + deep], [highLeft[0], highLeft[1] + (strip === first ? 0.5 : deep * 0.8)]])
      if (grown && random() < grown) green += scrub(lerp(highLeft, highRight, 0.08), lerp(highLeft, highRight, 0.55 + random() * 0.4), leaf, random, leafSize)
    })
  })
  return face(rock, [0, 1, 2], [...ridges.map(([top]) => top), ...ridges.at(-1).slice(1), ...ridges[0].slice(1).toReversed()]) + walls + shelves + green
}

/** Distant land: one soft outline with a few sunlit slopes. */
export const hills = (outline, slopes, plane = 'far') => face(plane + 'Rock', [0, 1, 2], outline) + slopes.map(([turn, points]) => face(plane + 'Rock', [turn, 3, 1], points)).join('')
