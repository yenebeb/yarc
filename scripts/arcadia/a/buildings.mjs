import { tenth } from '../../fjord/draw.mjs'
import { archPoints, curve, face, flat, GATE, recede, reveal, shape, windows } from './stone.mjs'

const named = (plane, material) => (plane ? plane + material[0].toUpperCase() + material.slice(1) : material)
const SIDES = [[-3, 1, 2], undefined, [3, 1, 2]]
const frontAt = (x) => [x < GATE[0] ? -2 : 1, 2, 4]
const CORNER = 0.27

/** Three sides of an octagon, seen from the front. */
function prism(material, x, top, bottom, topWidth, bottomWidth) {
  const edge = (y, width) => [-0.5, CORNER - 0.5, 0.5 - CORNER, 0.5].map((share) => [x + share * width, y])
  const [upper, lower] = [edge(top, topWidth), edge(bottom, bottomWidth)]
  return SIDES.map((direction, side) => face(material, direction ?? frontAt(x), [upper[side], [upper[side + 1][0] + (side < 2 ? 0.4 : 0), upper[side + 1][1]], [lower[side + 1][0] + (side < 2 ? 0.4 : 0), lower[side + 1][1]], lower[side]])).join('')
}

const BELL = [[0, 1], [0.08, 0.93], [0.34, 0.74], [0.62, 0.45], [0.84, 0.2], [1, 0.12]]
const ROOF_SIDES = (x) => [[-3, 2, 2], [x < GATE[0] ? -1 : 1, 3, 4], [3, 2, 2]]

/** The one roof of Arcadia: a copper bell with eight sides. */
function bell(material, x, eave, width, height) {
  const edges = [-0.5, CORNER - 0.5, 0.5 - CORNER, 0.5].map((share) => BELL.map(([up, out]) => [x + share * out * width, eave - up * height]))
  return ROOF_SIDES(x).map((direction, side) => face(material, direction, [...edges[side], ...edges[side + 1].toReversed()])).join('')
}

export const spike = (x, foot, width, height) => curve('gilt', `M${tenth(x - width)} ${tenth(foot)}L${tenth(x)} ${tenth(foot - height)}L${tenth(x + width)} ${tenth(foot)}Z`)

const slits = (x, foot, width, height, rows) => Array.from({ length: rows }, (_row, index) => [x - width * 0.07, foot - height * (0.16 + 0.66 * index / Math.max(1, rows - 0.4)), width * 0.14, width * 0.4])

const lampCap = (stone, copper, x, foot, width) => face(stone, frontAt(x), [[x - width / 2, foot - width], [x + width / 2, foot - width], [x + width / 2, foot + width * 0.3], [x - width / 2, foot + width * 0.3]]) +
  face(copper, frontAt(x), [[x - width * 0.75, foot - width], [x - width * 0.1, foot - width * 2.3], [x + width * 0.1, foot - width * 2.3], [x + width * 0.75, foot - width]])

/** A harbour light: a shaft that narrows upward, a wide lamp room on brackets, a copper bell and a small lamp on top. Height is measured to the eaves. */
export function tower({ x, foot, width, height, plane = '', rows = 2, slim = 0.74 }) {
  const stone = named(plane, 'stone'), copper = named(plane, 'copper')
  const room = width * 0.82, eave = foot - height, floor = eave + room, neck = floor + width * 0.34
  const opening = (share, size) => [x + share * width - size * width / 2, floor - width * 0.05, size * width, room * 0.78]
  const lamps = [opening(0, 0.34), opening(-0.375, 0.13), opening(0.375, 0.13)]
  const slit = slits(x, foot, width, height - room - width * 0.5, rows)
  const fine = width > 26, roofTop = eave - width * 0.72, cap = width * 0.24
  return prism(stone, x, neck - 0.6, foot, width * slim, width) +
    windows(slit, slit.filter((_slit, index) => index % 2), plane) +
    prism(stone, x, floor, neck, width * 1.04, width * slim) +
    prism(stone, x, eave, floor, width * 1.04, width * 1.04) +
    windows(lamps, lamps, plane, 'lit') +
    (fine ? prism(stone, x, floor - width * 0.05, floor + width * 0.06, width * 1.16, width * 1.12) + prism(stone, x, eave - width * 0.06, eave + width * 0.05, width * 1.18, width * 1.06) : '') +
    spike(x, roofTop - cap * 1.9, width * 0.035, width * 0.5) +
    bell(copper, x, eave - width * 0.06, width * 1.18, width * 0.7) +
    (fine ? prism(stone, x, roofTop - cap, roofTop + cap * 0.3, cap, cap) + bell(copper, x, roofTop - cap, cap * 1.5, cap * 1.3) : lampCap(stone, copper, x, roofTop, cap))
}

/** A plain house: a front and the side that looks at the gate. */
export function house({ x, foot, width, height, depth = 0.05, roof = 0, plane = '', openings = [], dark = [] }) {
  const stone = named(plane, 'stone')
  const inward = x + width / 2 < GATE[0] ? 1 : -1
  const near = inward > 0 ? x + width : x, far = inward > 0 ? x : x + width
  const top = foot - height, lip = Math.max(1.4, height * 0.05)
  const quad = (fromX, upper, lower) => [[fromX, upper], recede([fromX, upper], depth), recede([fromX, lower], depth), [fromX, lower]]
  const front = face(stone, frontAt(x), [[near, top], [far, top], [far, foot], [near, foot]])
  const side = face(stone, [3 * inward, 1, 2], quad(near, top, foot))
  const coping = face(stone, [0, 3, 1], [[near + inward * lip, top - lip], [far - inward * lip, top - lip], [far - inward * lip, top + lip * 0.4], [near + inward * lip, top + lip * 0.4]]) +
    face(stone, [3 * inward, 3, 1], quad(near + inward * lip, top - lip * 1.3, top + lip * 0.4))
  const list = openings.map(([share, up, wide, tall]) => [x + share * width, foot - up * height, wide * width, tall * height])
  return side + front + windows(list, list.filter((_opening, index) => !dark.includes(index)), plane) + coping + (roof ? hip({ near, far, eave: top - lip + 0.7, rise: roof, depth, plane, lip }) : '')
}

function hip({ near, far, eave, rise, depth, plane, lip }) {
  const copper = named(plane, 'copper'), inward = Math.sign(near - far), width = Math.abs(near - far)
  const corner = [near + inward * lip * 1.6, eave], back = recede(corner, depth), outer = [far - inward * lip * 1.6, eave]
  const ridge = [[near - inward * width * 0.2, eave - rise], [far + inward * width * 0.3, eave - rise]].map((point) => recede(point, depth / 2))
  return face(copper, [3 * inward, 3, 1], [corner, back, ridge[0]]) + face(copper, [-inward, 4, 3], [corner, ridge[0], ridge[1], outer])
}

/** A round hall under a dome of the same copper, standing on an open ring of columns. */
export function rotunda({ x, foot, width, height, plane = '', open = false, bays = 5 }) {
  const stone = named(plane, 'stone')
  const drumTop = foot - height, radius = width / 2
  const shares = Array.from({ length: bays + 1 }, (_bay, index) => -Math.cos(Math.PI * index / bays))
  const bay = shares.slice(1).map((share, index) => ({ left: x + shares[index] * radius, right: x + share * radius, turn: (share + shares[index]) / 2 }))
  const wall = (top, bottom, grow) => bay.map(({ left, right, turn }) => face(stone, [Math.round(turn * 4), 1, 2], [[x + (left - x) * grow, top], [x + (right - x) * grow + 0.3, top], [x + (right - x) * grow + 0.3, bottom], [x + (left - x) * grow, bottom]])).join('')
  const doors = bay.map(({ left, right }) => [left + (right - left) * 0.2, foot - height * 0.06, (right - left) * 0.6, height * 0.74])
  const beam = height * 0.2
  const columns = bay.flatMap(({ left, right, turn }, index) => {
    const thick = width * 0.055
    return [...(index ? [] : [left + thick / 2]), right - (index === bays - 1 ? thick / 2 : 0)].map((middle) => face(stone, [Math.round(turn * 4), 1, 2], [[middle - thick / 2, drumTop + beam * 0.8], [middle + thick / 2, drumTop + beam * 0.8], [middle + thick / 2, foot], [middle - thick / 2, foot]]))
  }).join('')
  const body = open ? columns + wall(drumTop, drumTop + beam, 1.03) + wall(foot - height * 0.07, foot, 1.1) : wall(drumTop, foot, 1) + windows(doors, doors.slice(1, 3), plane) + wall(drumTop - height * 0.06, drumTop + height * 0.08, 1.06)
  return body + dome(x, drumTop - (open ? 0 : height * 0.06), width * 1.06, plane)
}

function dome(x, foot, width, plane) {
  const radius = width / 2, rise = radius * 0.8, ribs = [-1, -0.78, -0.36, 0.14, 0.62, 1], lamp = width * 0.16, top = foot - rise
  const line = (share) => Array.from({ length: 7 }, (_step, index) => {
    const turn = index / 6 * Math.PI / 2
    return [x + share * radius * Math.cos(turn) ** 0.9, foot - rise * Math.sin(turn)]
  })
  const copper = named(plane, 'copper'), stone = named(plane, 'stone')
  const shells = ribs.slice(1).map((share, index) => face(copper, [[-5, 2, 2], [-3, 3, 3], [0, 3, 3], [3, 3, 3], [5, 2, 2]][index], [...line(ribs[index]), ...line(share).toReversed()])).join('')
  const light = [[x - lamp * 0.2, top + lamp * 0.1, lamp * 0.4, lamp * 0.72]]
  return shells + spike(x, top - lamp * 1.7, width * 0.01, width * 0.14) + prism(stone, x, top - lamp * 0.9, top + lamp * 0.25, lamp, lamp * 1.1) + windows(light, light, plane, 'lit') + bell(copper, x, top - lamp * 0.9, lamp * 1.5, lamp)
}

/** A long wall of arches that runs away from us to a point on the waterline, arches and all. */
export function arcade({ from, height, vanish, until, bays, thick = 0.05, plane = '', open = true, share = 0.66, tall = 0.74, rail = 0.07, lift = 0, lit = [] }) {
  const stone = named(plane, 'stone'), HORIZON = GATE[1]
  const last = (from - vanish) / (until - vanish) - 1
  const at = (bay, up) => {
    const scale = 1 / (1 + last * bay / bays)
    return [vanish + (from - vanish) * scale, HORIZON - (lift + up * height) * scale]
  }
  const inward = Math.sign(vanish - from)
  const archAt = (bay) => {
    const left = bay + (1 - share) / 2, radius = Math.abs(at(left + share, 0)[0] - at(left, 0)[0]) / 2
    const spring = tall - radius / (HORIZON - at(bay + 0.5, 1)[1])
    const points = archPoints(0, 0, 1, 1).map(([across, up]) => at(left + across * share, up === 0 ? 0 : spring - (up + 0.5) * 2 * (tall - spring)))
    return inward > 0 ? points : points.toReversed()
  }
  const fronts = Array.from({ length: bays }, (_bay, index) => archAt(index))
  const wall = face(stone, [inward, 2, 4], [at(0, 1), at(bays, 1), at(bays, 0), at(0, 0)])
  const holes = fronts.map((points) => shape(points)).join('')
  const pierced = open ? wall.replace('<path ', '<path fill-rule="evenodd" ').replace('z"', `z${holes}"`) : wall + flat('pane', fronts) + flat('window', lit.map((bay) => fronts[bay]), '{late}')
  const reveals = fronts.map((front) => face(stone, [4 * inward, 0, 1], reveal(front, front.map((point) => recede(point, thick)), inward))).join('')
  const strip = (upper, lower, tilt) => face(stone, tilt, [at(0, upper), at(bays, upper), at(bays, lower), at(0, lower)])
  return { at, drawing: pierced + reveals + strip(1, 1 - rail, [inward, 4, 1]) + strip(1 - rail, 1 - rail * 1.45, [0, -2, 1]) + strip(0.05, 0, [inward, 3, 2]), fronts }
}
