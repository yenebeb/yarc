import { arch, face, flat, frontOf, NOTCH, outline, path, recede, sealed, SIDES, windows } from './stone.mjs'

/** A square block standing plumb: its front, and the side that looks at the gate. `deep` is the share of its width the side takes. */
function squared(x, width, deep) {
  const toGate = x < NOTCH ? 1 : -1
  const near = x - toGate * width / 2, corner = near + toGate * width * (1 - deep), far = near + toGate * width
  const sideways = toGate > 0 ? SIDES.right : SIDES.left
  const layer = (name, top, foot, grow = 0) => {
    const [out, back] = [near - toGate * grow, far + toGate * grow], edge = corner + toGate * grow * 0.4
    return face(name, sideways, [[edge, top], [back, top + recede(top, width)], [back, foot + recede(foot, width)], [edge, foot]]) + face(name, frontOf(x), [[out, top], [edge, top], [edge, foot], [out, foot]])
  }
  /** What a ledge keeps in the shade just below it. */
  const shade = (name, top, height) => flat(name + '1', [[[near, top], [corner, top], [far, top + recede(top, width)], [far, top + recede(top, width) + height], [corner, top + height], [near, top + height]]], 0.55)
  const onFront = (share) => near + (corner - near) * share, onSide = (share) => corner + (far - corner) * share
  return { toGate, near, corner, far, layer, shade, onFront, onSide, sideways }
}

/** The city's one tower: a square shaft, an open storey under a cornice, and a low copper pyramid. */
export function tower({ x, foot, top, width, plane = 'city', slits = 2 }) {
  const { toGate, near, far, corner, layer, shade, onFront, onSide, sideways } = squared(x, width, 0.36)
  const eaves = top + width * 0.72, sill = eaves + width * 1.3, band = width * 0.1, grow = width * 0.07
  const wide = width * 0.19, tall = width * 0.84, sideDrop = (y) => recede(y, width) * 0.5
  const belfry = [arch(onFront(0.28), sill - band, wide, tall), arch(onFront(0.72), sill - band, wide, tall), arch(onSide(0.5), sill - band + sideDrop(sill), wide * 0.72, tall)]
  const climbing = Array.from({ length: slits }, (_slit, index) => arch(onFront(0.5), sill + (foot - sill) * (index + 0.72) / (slits + 0.35), width * 0.13, width * 0.4))
  const lean = recede(eaves, width)
  return layer(plane, sill, foot) + windows(climbing, () => false) + shade(plane, sill + band, band * 1.2) + layer(plane, sill, sill + band, grow) +
    layer(plane, eaves, sill) + windows(belfry, () => true, 'arcade') + shade(plane, eaves + band, band) + layer(plane, eaves, eaves + band, grow) +
    face('copper', sideways.map((value, axis) => (axis === 1 ? 2 : value)), [[corner + toGate * grow, eaves + 0.5], [far + toGate * grow * 1.6, eaves + lean + 0.5], [x, top]]) +
    face('copper', [-toGate, 2, 2], [[near - toGate * grow * 1.6, eaves + 0.5], [corner + toGate * grow, eaves + 0.5], [x, top]])
}

/** A plain house, its windows always the size that suits its distance. */
export function house({ x, foot, width, height, size, plane = 'city', tiled = true, rows = 1 }) {
  const { toGate, near, corner, far, layer, sideways } = squared(x, width, Math.min(0.34, 30 * size / width))
  const top = foot - height, drop = recede(top, width), ridge = top - 17 * size, eave = toGate * 3 * size
  const across = Math.max(1, Math.round(Math.abs(corner - near) / (25 * size))), pitch = (corner - near) / across
  const openings = Array.from({ length: rows * across }, (_opening, index) => arch(near + pitch * (index % across + 0.5), top + size * (42 + 46 * Math.floor(index / across)), 10 * size, 26 * size))
  const covering = tiled
    ? face('clay', [sideways[0], 2, 0], [[corner + eave * 0.5, top + 1], [corner - eave * 2, ridge], [far + eave, top + drop + 1]]) +
      face('clay', [-toGate, 2, 1], [[near - eave, top + 1], [near + toGate * 16 * size, ridge], [corner - eave * 2, ridge], [corner + eave * 0.5, top + 1]])
    : layer(plane, top - 4 * size, top + 1, 2.5 * size)
  return layer(plane, top, foot) + windows(openings, (_opening, index) => (index + Math.round(x)) % 3 === 0) + covering
}

const CORNERS = [-0.5, -0.21, 0.21, 0.5]
const RIBS = [-0.5, -0.4, -0.15, 0.15, 0.4, 0.5]

/** An eight-sided block standing plumb, of which three sides show. */
function prism(name, x, top, bottom, width) {
  const edges = CORNERS.map((corner) => {
    const away = Math.abs(corner) === 0.5 ? 1 : 0
    return [[x + corner * width, top + recede(top, width) * away], [x + corner * width, bottom + recede(bottom, width) * away]]
  })
  return [SIDES.left, frontOf(x), SIDES.right].map((direction, index) => face(name, direction, [...edges[index], ...edges[index + 1].toReversed()])).join('')
}

const DOME = [[0, 0.97], [0.2, 1], [0.44, 0.92], [0.66, 0.74], [0.82, 0.5], [0.93, 0.26], [1, 0.05]]
function dome(x, base, width, height) {
  const ribs = RIBS.map((corner) => DOME.map(([up, spread]) => [x + corner * width * spread, base - up * height + recede(base, width) * (1 - up) * Math.max(0, (Math.abs(corner) - 0.21) / 0.29)]))
  const lantern = width * 0.13, top = base - height
  return sealed(ribs.slice(1).map((rib, index) => face('copper', [Math.round((RIBS[index] + RIBS[index + 1]) * 32) / 10, 1.5, 1], [...ribs[index], ...rib.toReversed()])).join('')) +
    `<g>${prism('marble', x, top - lantern, top + lantern * 0.3, lantern)}</g>` + sealed(face('copper', [-2, 2, 1], [[x - lantern * 0.66, top - lantern], [x, top - lantern * 1.9], [x + lantern * 0.1, top - lantern]]) + face('copper', [2, 2, 1], [[x + lantern * 0.1, top - lantern], [x, top - lantern * 1.9], [x + lantern * 0.66, top - lantern]]))
}

/** The great hall: an eight-sided house with tall windows, a drum and a wide copper dome. */
export function hall({ x, foot, width, height, plane = 'city' }) {
  const top = foot - height, drum = width * 0.17, round = width * 0.8, line = width * 0.035
  const tall = [-0.13, 0, 0.13].map((place) => arch(x + place * width, top + height * 0.8, width * 0.075, height * 0.56))
  const small = [-0.11, 0, 0.11].map((place) => arch(x + place * width, top - line, width * 0.045, drum * 0.62))
  const shade = (y, wide) => flat(plane + '1', [[[x - wide * 0.21, y], [x + wide * 0.21, y], [x + wide * 0.21, y + line], [x - wide * 0.21, y + line]]], 0.5)
  return sealed(prism(plane, x, top, foot, width)) + windows(tall, () => true) + sealed(prism(plane, x, top - drum, top, round)) + windows(small, () => false) +
    shade(top + line, width) + sealed(prism(plane, x, top, top + line, width * 1.05) + prism(plane, x, top - drum - line, top - drum, round * 1.05)) + dome(x, top - drum - line, round, width * 0.38)
}

const PILLARS = 12
/** A domed hall open on all sides, from the small one on the crag to the great one beside Captain. */
export function pavilion({ x, floor, width, plane = 'marble', hanging = '' }) {
  const top = floor - width * 1.52
  const ring = (wide, lowered, back) => CORNERS.map((corner) => {
    const away = Math.abs(corner) === 0.5 ? 1 : back ? 2.4 : 0
    return { x: x + corner * wide * (1 - away * 0.025), top: top + recede(top, width) * away, floor: floor - lowered + recede(floor, width) * away }
  })
  const opening = (from, to, pillar, crown) => {
    const at = (share, up) => {
      const [high, low] = ['top', 'floor'].map((edge) => from[edge] + (to[edge] - from[edge]) * share)
      return [from.x + (to.x - from.x) * share, low + (high - low) * up]
    }
    const start = pillar / 0.42 / 186, half = 0.5 - start
    return outline([at(start, 0), ...Array.from({ length: 11 }, (_step, index) => at(0.5 - Math.cos(Math.PI * index / 10) * half, crown - 0.125 + Math.sin(Math.PI * index / 10) * 0.125)), at(1 - start, 0)])
  }
  const arches = (corners, directions, pillar, crown) => corners.slice(1).map((to, index) => {
    const from = corners[index]
    return face(plane, directions[index], [[from.x, from.top], [to.x, to.top], [to.x, to.floor], [from.x, from.floor]], opening(from, to, pillar, crown))
  }).join('')
  const step = (wide, height, high) => {
    const back = ring(wide, 0, true), front = ring(wide, 0, false), down = (corner) => [corner.x, corner.floor + high]
    return prism(plane, x, floor + high, floor + high + height, wide) + face(plane, [-1, 2, 1], [...back.map(down), ...front.toReversed().slice(1, -1).map(down)])
  }
  const inward = [[2, 0, 1], [0, 0, 1], [-2, 0, 1]], unit = width / 186
  return step(width * 1.28, 9 * unit, 12 * unit) + step(width * 1.12, 9 * unit, 3 * unit) + arches(ring(width, 0, true), inward, PILLARS, 0.86) + hanging +
    arches(ring(width * 0.93, 4 * unit, false), inward, 9, 0.86) + arches(ring(width, 0, false), [SIDES.left, frontOf(x), SIDES.right], PILLARS, 0.87) +
    sealed(prism(plane, x, top - 10 * unit, top + 6 * unit, width * 1.07)) + path(plane + '1', outline([[x - 39 * unit, top + 6 * unit], [x + 39 * unit, top + 6 * unit], [x + 39 * unit, top + 11 * unit], [x - 39 * unit, top + 11 * unit]]), 0.5) +
    dome(x, top - 10 * unit, width * 0.97, width * 0.46)
}
