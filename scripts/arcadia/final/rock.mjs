import { lerp, seeded } from '../../fjord/draw.mjs'
import { face, sealed } from './stone.mjs'

function onRidge(ridge, y) {
  const next = Math.max(1, ridge.findIndex((point) => point[1] >= y))
  const [[fromX, fromY], [toX, toY]] = [ridge[next - 1], ridge[next]]
  return [fromX + (toX - fromX) * Math.min(1, Math.max(0, (y - fromY) / (toY - fromY || 1))), y]
}
const between = (ridge, from, to) => ridge.filter(([, y]) => y > from + 2 && y < to - 2)

/**
 * Sunny limestone: ridges run from the top to the water, and the wall between two of them turns as `turns` says.
 * A ledge [first wall, last wall, height, tilt] is a bright shelf across several walls.
 */
export function crag(name, { ridges, turns, ledges, seed, lip = 6 }) {
  const random = seeded(seed)
  const levelAt = ([first, last, y, tilt], x) => {
    const [fromX, toX] = [onRidge(ridges[first], y)[0], onRidge(ridges[last + 1], y)[0]]
    return y + tilt * ((x - fromX) / (toX - fromX) - 0.5)
  }
  const meet = (ledge, ridge) => onRidge(ridge, levelAt(ledge, onRidge(ridge, ledge[2])[0]))
  let walls = '', shelves = ''
  ridges.slice(1).forEach((right, index) => {
    const left = ridges[index], turn = turns[index]
    const crossing = ledges.filter(([first, last]) => index >= first && index <= last).map((ledge) => ({ ledge, edge: [meet(ledge, left), meet(ledge, right)] })).sort((one, other) => one.edge[0][1] - other.edge[0][1])
    const levels = [{ edge: [left[0], right[0]] }, ...crossing, { edge: [left.at(-1), right.at(-1)] }]
    levels.slice(1).forEach(({ edge: [lowLeft, lowRight] }, level) => {
      const { ledge, edge: [highLeft, highRight] } = levels[level], lean = level % 2
      const rightSide = [highRight, ...between(right, highRight[1], lowRight[1]), lowRight]
      const leftSide = [highLeft, ...between(left, highLeft[1], lowLeft[1]), lowLeft]
      walls += face(name, [turn, 1 + lean, 2], [...rightSide, ...leftSide.toReversed()])
      if (lowLeft[1] - highLeft[1] > 50 && highRight[0] - highLeft[0] > 26) {
        const split = 0.3 + random() * 0.4, top = lerp(highLeft, highRight, split + (random() - 0.5) * 0.3), foot = lerp(lowLeft, lowRight, split)
        const knee = lerp(top, foot, 0.45 + random() * 0.25)
        knee[0] += (random() - 0.5) * (highRight[0] - highLeft[0]) * 0.3
        walls += face(name, [turn + (turn > 0 ? 2 : -2), lean, 2], turn > 0 ? [top, ...rightSide, foot, knee] : [top, knee, foot, ...leftSide.toReversed()])
      }
      if (!ledge) return
      const deep = lip * (0.75 + random() * 0.5), middle = lerp(highLeft, highRight, 0.3 + random() * 0.4)
      const [first, last] = ledge
      shelves += face(name, [Math.sign(turn), 6, 1], [highLeft, highRight, [highRight[0], highRight[1] + (index === last ? 0.5 : lip * 0.8)], [middle[0], middle[1] + deep], [highLeft[0], highLeft[1] + (index === first ? 0.5 : lip * 0.8)]])
    })
  })
  return sealed(walls + shelves)
}
