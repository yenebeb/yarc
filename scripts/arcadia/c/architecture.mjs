import { HORIZON } from '../../fjord/draw.mjs'
import { between, face, facePaint, fill, mixed, outline, short } from './paint.mjs'

const EYE_DISTANCE = 3000
const CANVAS_EDGE = 1590
const radians = (degrees) => degrees * Math.PI / 180

/** Every building stands on a circle with corners at some angles; 0 is nearest to us. Above the eye a nearer corner stands higher. */
const onRim = ({ centre, radius }, level, angle) =>
  [centre + radius * Math.sin(radians(angle)), level - radius * (HORIZON - level) / EYE_DISTANCE * Math.cos(radians(angle))]

export const round = (centre, radius, sides, from = -90, to = 90) =>
  ({ centre, radius, corners: Array.from({ length: sides + 1 }, (_corner, index) => mixed(from, to, index / sides)) })
export const square = (centre, radius, nearCorner = 18) => ({ centre, radius, corners: [nearCorner - 90, nearCorner, nearCorner + 90] })
export const widened = (plan, reach) => ({ ...plan, radius: plan.radius + reach })

const sidesOf = ({ corners }) => corners.slice(1).map((right, index) => {
  const left = corners[index], turned = radians((left + right) / 2)
  return { left, right, direction: [3 * Math.sin(turned), 0, 3 * Math.cos(turned)] }
})
const panel = (plan, { left, right }, top, bottom) => [onRim(plan, top, left), onRim(plan, top, right), onRim(plan, bottom, right), onRim(plan, bottom, left)]
const inView = (points) => points.some(([x]) => x < CANVAS_EDGE)
const facingUp = ([right, , near], up) => [right, up, near]

export const wall = (plan, top, bottom, { stone = 'stone', up = 0 } = {}) => sidesOf(plan).map((side) => {
  const points = panel(plan, side, top, bottom)
  return inView(points) ? face(stone, facingUp(side.direction, up), points) : ''
}).join('')

export function ledge(plan, level, { thickness = 5, reach = 3, shade = 5, stone } = {}) {
  const shadow = sidesOf(plan).map((side) => panel(plan, side, level + thickness, level + thickness + shade)).filter(inView)
  return fill('recess', shadow.map(outline).join(''), 0.28) + wall(widened(plan, reach), level, level + thickness, { stone, up: 2.2 })
}

/** The one arch of the city: a half circle on straight sides. */
export const archPath = ([left, foot], [right, rightFoot], height) => {
  const half = (right - left) / 2, straight = Math.max(0, height - half)
  return `M${short(left)} ${short(foot)}V${short(foot - straight)}A${short(half)} ${short(Math.min(height, half))} 0 0 1 ${short(right)} ${short(rightFoot - straight)}V${short(rightFoot)}Z`
}
export const jamb = ([left, foot], [right, rightFoot], height, depth, onRight) => {
  const half = (right - left) / 2, straight = Math.max(0, height - half), edge = onRight ? right : left, ground = onRight ? rightFoot : foot
  const inward = onRight ? edge - depth : edge + depth, top = ground - straight - Math.sqrt(depth * (2 * half - depth)) * Math.min(1, height / half)
  return `M${short(inward)} ${short(ground)}H${short(edge)}V${short(ground - straight)}A${short(half)} ${short(Math.min(height, half))} 0 0 ${onRight ? 0 : 1} ${short(inward)} ${short(top)}Z`
}

/** Openings of one height along the sides; `bays` is how many a side has, `open` how much of each is opening. */
export function arcade(plan, { sill, height, bays, open = 0.66, lit = [1], paint = 'recess', strength, reveal = 0.13 }) {
  let holes = '', glowing = '', jambs = '', count = 0
  sidesOf(plan).forEach((side, sideIndex) => {
    const amount = Array.isArray(bays) ? bays[sideIndex] : bays
    const start = onRim(plan, sill, side.left), end = onRim(plan, sill, side.right)
    if (!amount || start[0] > CANVAS_EDGE || end[0] - start[0] < amount * 2) return
    let edges = ''
    for (let bay = 0; bay < amount; bay++) {
      const left = between(start, end, (bay + 0.5 - open / 2) / amount), right = between(start, end, (bay + 0.5 + open / 2) / amount)
      const opening = archPath(left, right, height), width = right[0] - left[0]
      holes += opening
      if (lit[count++ % lit.length]) glowing += opening
      if (reveal && width > 6) edges += jamb(left, right, height, width * reveal, side.direction[0] > 0)
    }
    if (edges) jambs += `<path fill="${facePaint('stone', [side.direction[0] > 0 ? -2 : 2, 0, 1], start[0], sill)}" d="${edges}"/>`
  })
  return fill(paint, holes, strength) + (glowing && `<g opacity="{lit}">${fill('window', glowing)}</g>`) + jambs
}

const SPIRE = [[1.2, 0], [0.86, 0.34], [0.5, 1.24], [0, 3.1]]
const DOME = [[1, 0], [0.985, 0.24], [0.9, 0.5], [0.74, 0.72], [0.5, 0.9], [0.24, 1]]

function copperRoof(plan, foot, profile, height, leans) {
  const at = ([wide, high], angle) => onRim(widened(plan, plan.radius * (wide - 1)), foot - high * plan.radius * height, angle)
  return sidesOf(plan).flatMap(({ left, right, direction }) => leans.map(([from, to, up]) => {
    const rows = profile.slice(from, to + 1)
    return face('copper', facingUp(direction, up), [...rows.map((row) => at(row, left)), ...rows.toReversed().map((row) => at(row, right))])
  })).join('')
}
const needle = (centre, tip, length) => fill('gilt', `M${short(centre - length * 0.09)} ${short(tip + length * 0.3)}L${short(centre)} ${short(tip - length * 0.7)}L${short(centre + length * 0.09)} ${short(tip + length * 0.3)}Z`)

export const spire = (plan, foot, height = 1) => copperRoof(plan, foot, SPIRE, height, [[0, 1, 2.2], [1, 3, 0.8]]) + needle(plan.centre, foot - 3.1 * plan.radius * height, plan.radius * 0.8 * Math.min(1, height + 0.15))

/** The one tower: a plain shaft, an open room with arches under a copper spire. */
export function tower({ centre, radius, foot, top, corner = 18, roof = 1, room = 2, slits = [], lit = [1] }) {
  const shaft = square(centre, radius, corner), lookout = widened(shaft, radius * 0.1), trim = Math.max(1.4, radius * 0.13)
  const eaves = top + 3.1 * radius * roof, floor = eaves + radius * room
  return wall(shaft, floor, foot) +
    slits.map((level) => arcade(shaft, { sill: level, height: radius * 0.85, bays: 1, open: 0.2, reveal: 0, lit })).join('') +
    wall(lookout, eaves, floor) + ledge(lookout, floor, { thickness: trim * 1.3, reach: trim * 1.2, shade: trim * 2 }) +
    arcade(lookout, { sill: floor, height: radius * room * 0.78, bays: [2, 1], open: 0.68, reveal: radius > 14 ? 0.16 : 0 }) +
    ledge(lookout, eaves - trim, { thickness: trim, reach: trim, shade: trim }) + spire(lookout, eaves - trim, roof)
}

export function domedHall({ centre, radius, foot, eaves, sides = 6, bays = 1, open = 0.5, height = 1, lit, cupola = 1 }) {
  const plan = round(centre, radius, sides), tall = foot - eaves, top = eaves - radius * height
  const little = round(centre, radius * 0.2, 3)
  return wall(little, top - radius * 0.34, top + radius * 0.1) + arcade(little, { sill: top, height: radius * 0.26, bays: 1, open: 0.55, reveal: 0 }) + spire(little, top - radius * 0.32, cupola) +
    wall(plan, eaves, foot) + arcade(plan, { sill: foot - tall * 0.16, height: tall * 0.6, bays, open, lit }) +
    copperRoof(plan, eaves + 1, DOME, height, [[0, 2, 0.5], [2, 5, 3]]) + ledge(plan, eaves, { thickness: Math.max(2, radius * 0.07), reach: radius * 0.05, shade: radius * 0.06 })
}
