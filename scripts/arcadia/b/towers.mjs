import { arch, face, flat, frontOf, NOTCH, recede, SIDES, windows } from './stone.mjs'

const CORNERS = [-0.5, -0.21, 0.21, 0.5]
const FIVE_RIBS = [-0.5, -0.4, -0.15, 0.15, 0.4, 0.5]

/** An eight-sided block standing plumb, of which three sides show. */
export function prism(name, x, top, bottom, width, footWidth = width) {
  const drop = recede(top, width), rise = recede(bottom, width)
  const [farLeft, left, right, farRight] = CORNERS.map((corner) => [[x + corner * width, top], [x + corner * footWidth, bottom]])
  const lowered = ([upper, lower]) => [[upper[0], top + drop], [lower[0], bottom + rise]]
  const side = (direction, [fromTop, fromFoot], [toTop, toFoot]) => face(name, direction, [fromTop, toTop, toFoot, fromFoot])
  return side(SIDES.left, lowered(farLeft), left) + side(frontOf(x), left, right) + side(SIDES.right, right, lowered(farRight))
}

const shadow = (name, x, top, width, height) => flat(name + '1', [[[x - width / 2, top], [x + width / 2, top], [x + width / 2, top + height], [x - width / 2, top + height]]], 0.7)

const PROFILES = {
  spire: [[0, 1], [0.07, 0.84], [0.24, 0.6], [0.52, 0.34], [0.8, 0.13], [1, 0.015]],
  dome: [[0, 0.97], [0.2, 1], [0.44, 0.92], [0.66, 0.74], [0.82, 0.5], [0.93, 0.26], [1, 0.05]]
}

export function roof(name, kind, x, base, width, height, corners = CORNERS) {
  const edges = corners.map((corner) => PROFILES[kind].map(([up, spread]) => [x + corner * width * spread, base - up * height + (Math.abs(corner) === 0.5 ? recede(base, width) * (1 - up) : 0)]))
  return edges.slice(1).map((edge, index) => face(name, [Math.round((corners[index] + corners[index + 1]) * 32) / 10, 1.5, 1], [...edges[index], ...[...edge].reverse()])).join('')
}

const finial = (name, x, top, size) => flat(name + '1', [[[x - size * 0.09, top + size], [x, top], [x + size * 0.09, top + size]]])

/** The city's one tower: a tapering shaft, a wider open storey of tall arches, and a swept copper roof. */
export function tower({ x, foot, top, width, plane = 'city', slits = 2 }) {
  const roofHeight = width * 1.35, tip = width * 0.3, eaves = top + tip * 0.8 + roofHeight
  const sill = eaves + width * 1.25, corbel = sill + width * 0.3, neck = width * 0.8, toGate = x < NOTCH ? 1 : -1
  const sideArch = arch(x + toGate * width * 0.355, sill - width * 0.1, width * 0.15, width * 0.82)
  const shaftWindows = Array.from({ length: Math.min(slits, Math.floor((foot - corbel) / width / 1.5)) }, (_slit, index) => arch(x, corbel + width * (1 + index * 1.7), width * 0.15, width * 0.48))
  return prism(plane, x, corbel, foot, neck, width) + (slits ? windows(shaftWindows) : '') +
    shadow(plane, x, corbel, neck, width * 0.14) + prism(plane, x, sill, corbel, width, neck) + prism(plane, x, eaves, sill, width) +
    windows([arch(x, sill - width * 0.14, width * 0.25, width * 0.9), sideArch]) +
    finial('copper', x, top, tip * 1.3) + roof('copper', 'spire', x, eaves, width * 1.16, roofHeight)
}

/** A plain block of houses, its windows always the size that suits its distance. */
export function block({ x, foot, width, height, size, plane = 'city', tiled = false, rows = 1, seen = 1 }) {
  const toGate = x < NOTCH ? 1 : -1, depth = Math.min(width * 0.34, 30 * size)
  const near = x - toGate * width / 2, far = x + toGate * width / 2, corner = far - toGate * depth
  const top = foot - height, drop = recede(top, depth * 4), ridge = top - (tiled ? 17 * size : 4 * size), eave = toGate * 3 * size
  const across = Math.max(1, Math.floor((width - depth) / (24 * size))), pitch = (corner - near) / across
  const openings = Array.from({ length: rows * across }, (_opening, index) => arch(near + pitch * (index % across + 0.5), top + size * (42 + 46 * Math.floor(index / across)), 10 * size, 26 * size)).filter((_opening, index) => (index * 7 + Math.round(x)) % 10 < seen * 10)
  const covering = tiled
    ? face('clay', [0, 2, 1], [[near - eave, top + 1], [near + toGate * 14 * size, ridge], [corner - eave, ridge], [corner + eave * 0.3, top + 1]]) +
      face('clay', [3 * toGate, 2, 0], [[corner + eave * 0.3, top + 1], [corner - eave, ridge], [far + eave, top + drop + 1]])
    : face(plane, [0, 3, 1], [[near - eave, ridge], [corner + eave, ridge], [corner + eave, top], [near - eave, top]]) +
      face(plane, [3 * toGate, 2, 0], [[corner + eave, ridge], [far + eave, ridge + drop], [far + eave, top + drop + 2.5 * size], [corner + eave, top + 2.5 * size]])
  return face(plane, frontOf(x), [[near, top], [corner, top], [corner, foot], [near, foot]]) +
    face(plane, toGate > 0 ? SIDES.right : SIDES.left, [[corner, top], [far, top + drop], [far, foot], [corner, foot]]) + windows(openings) + covering
}

/** A domed hall: an eight-sided base with tall windows under a wide copper dome. */
export function domedHall({ x, foot, width, height, plane = 'city' }) {
  const top = foot - height, domeWidth = width * 0.84, drum = width * 0.13, domeHeight = width * 0.4
  const openings = [-0.13, 0, 0.13].map((place) => arch(x + place * width, top + height * 0.74, width * 0.07, height * 0.5))
  const domeTop = top - drum - domeHeight
  return prism(plane, x, top, foot, width) + windows(openings) + prism(plane, x, top - drum, top, domeWidth) + prism(plane, x, top - width * 0.02, top + width * 0.02, width * 1.05) +
    finial('copper', x, domeTop - width * 0.14, width * 0.18) + roof('copper', 'dome', x, top - drum, domeWidth, domeHeight, FIVE_RIBS)
}
