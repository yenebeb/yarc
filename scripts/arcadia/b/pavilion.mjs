import { face, flat, frontOf, outline, path, recede, SIDES, token } from './stone.mjs'
import { prism, roof } from './towers.mjs'

const CENTRE = 1476, FLOOR = 776
const WIDTH = 186, TOP = 486, CORNERS = [-0.5, -0.21, 0.21, 0.5]

const ring = (width, top, floor, back) => CORNERS.map((corner) => {
  const away = Math.abs(corner) === 0.5 ? 1 : back ? 2.4 : 0
  return { x: CENTRE + corner * width * (1 - away * 0.025), top: top + recede(top, WIDTH) * away, floor: floor + recede(floor, WIDTH) * away }
})

function opening(from, to, pier, crown) {
  const at = (share, up) => {
    const top = from.top + (to.top - from.top) * share, floor = from.floor + (to.floor - from.floor) * share
    return [from.x + (to.x - from.x) * share, floor + (top - floor) * up]
  }
  const start = pier / 0.42 / WIDTH, half = 0.5 - start, springing = crown - 0.125
  const curve = Array.from({ length: 11 }, (_step, index) => at(0.5 - Math.cos(Math.PI * index / 10) * half, springing + Math.sin(Math.PI * index / 10) * 0.125))
  return outline([at(start, 0), ...curve, at(1 - start, 0)])
}

function arches(corners, directions, pier, crown) {
  return corners.slice(1).map((to, index) => {
    const from = corners[index]
    return `<path fill="${token('marble', directions[index], (from.x + to.x) / 2, 600)}" fill-rule="evenodd" d="${outline([[from.x, from.top], [to.x, to.top], [to.x, to.floor], [from.x, from.floor]])}${opening(from, to, pier, crown)}"/>`
  }).join('')
}

function step(width, top, height) {
  const back = ring(width, 0, top, true), front = ring(width, 0, top, false)
  const points = [...back.map(({ x, floor }) => [x, floor]), ...[...front].reverse().slice(1, -1).map(({ x, floor }) => [x, floor])]
  return prism('marble', CENTRE, top, top + height, width) + face('marble', [-1, 2, 1], points)
}

const INWARD = [[2, 0, 1], [0, 0, 1], [-2, 0, 1]]
const lamp = () => path('pine1', `M${CENTRE - 0.7} 520h1.4V590h-1.4ZM${CENTRE - 9} 594L${CENTRE} 584 ${CENTRE + 9} 594V620L${CENTRE} 628 ${CENTRE - 9} 620Z`) +
  path('glass', `M${CENTRE - 6} 596H${CENTRE + 6}V618H${CENTRE - 6}Z`) + path('window', `M${CENTRE - 6} 596H${CENTRE + 6}V618H${CENTRE - 6}Z`, '{lampS}') +
  `<circle cx="${CENTRE}" cy="607" r="120" fill="url(#terrace-lamp)" opacity="{lampS}"/><ellipse cx="${CENTRE}" cy="${FLOOR + 6}" rx="150" ry="34" fill="url(#terrace-lamp)" opacity="{lampS}"/>`

export function pavilion() {
  const front = ring(WIDTH, TOP, FLOOR, false), back = ring(WIDTH, TOP, FLOOR, true), inner = ring(WIDTH * 0.93, TOP, FLOOR - 4, false)
  return step(WIDTH * 1.28, FLOOR + 12, 9) + step(WIDTH * 1.12, FLOOR + 3, 9) +
    arches(back, INWARD, 12, 0.86) + lamp() + arches(inner, INWARD, 9, 0.86) + arches(front, [SIDES.left, frontOf(CENTRE), SIDES.right], 12, 0.87) +
    prism('marble', CENTRE, TOP - 30, TOP, WIDTH * 0.88) + prism('marble', CENTRE, TOP - 10, TOP + 6, WIDTH * 1.07) + flat('marble1', [[[CENTRE - 39, TOP + 6], [CENTRE + 39, TOP + 6], [CENTRE + 39, TOP + 11], [CENTRE - 39, TOP + 11]]], 0.5) +
    roof('copper', 'dome', CENTRE, TOP - 10, WIDTH * 0.97, 88, [-0.5, -0.4, -0.15, 0.15, 0.4, 0.5]) +
    path('copper1', `M${CENTRE - 5} 392L${CENTRE} 362 ${CENTRE + 5} 392Z`)
}
