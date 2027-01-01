import { lerp, stop } from '../../fjord/draw.mjs'
import { face, flat, path, sealed } from './stone.mjs'

const BACK = [[1228, 798], [1640, 738]], FRONT = [[1252, 838], [1690, 886]]
const floorAt = (out, across) => lerp(lerp(...BACK, out), lerp(...FRONT, out), across)
const lowered = ([x, y], drop) => [x, y + drop]
const line = (points) => 'M' + points.map((point) => point.map(Math.round).join(' ')).join('L')

const JOINTS = [0.13, 0.27, 0.42, 0.58, 0.76]
const joints = () => `<path fill="none" stroke="{marble1}" stroke-width="1.3" opacity=".45" d="${JOINTS.map((out) => line([floorAt(out, 0), floorAt(out + 0.015, 1)])).join('')}${line([floorAt(0, 0.48), floorAt(1, 0.48)])}"/>`

export const LAMPLIGHT = `<defs><radialGradient id="terrace-lamp">${stop(0, '#ffce62', 0.75)}${stop(0.3, '#ffce62', 0.35)}${stop(1, '#ffce62', 0)}</radialGradient></defs>`

const WALL = 74
/** A low arch in the quay wall, where the water runs in. */
function waterArch() {
  const at = (out, up) => lowered(floorAt(out, 1), WALL * (1 + out * 0.5) * (1 - up))
  const curve = Array.from({ length: 13 }, (_step, index) => at(0.4 - Math.cos(Math.PI * index / 12) * 0.075, 0.24 + Math.sin(Math.PI * index / 12) * 0.44))
  const jamb = [...curve.slice(7), at(0.475, 0)], inward = ([x, y]) => [x - 11, y - 2]
  return flat('marble1/deep/75', [[at(0.325, 0), ...curve, at(0.475, 0)]]) + flat('marble1/marble0/30', [[...jamb, ...jamb.map(inward).reverse()]])
}

export function terrace() {
  const edge = (from, to) => [lowered(floorAt(0, 1), from), lowered(floorAt(1, 1), from * 1.5), lowered(floorAt(1, 1), to * 1.5), lowered(floorAt(0, 1), to)]
  const side = (from, to) => [lowered(floorAt(0, 0), from * 0.85), lowered(floorAt(0, 1), from), lowered(floorAt(0, 1), to), lowered(floorAt(0, 0), to * 0.85)]
  return path('deep', 'M1226 860L1586 950V992H1452L1474 984 1392 978 1420 971 1318 962 1352 954 1262 942 1296 934 1216 920 1250 912 1198 898 1228 890 1206 876Z', 0.5) +
    face('marble', [-3, 0, 1], side(5, 74)) + face('marble', [1, 0, 2], edge(5, 74)) +
    flat('marble1', [edge(8, 15)], 0.8) + flat('marble1/deep/35', [edge(62, 74), side(62, 74)], 0.7) +
    waterArch() +
    face('marble', [-2, 2, 1], [floorAt(0, 0), floorAt(1, 0), floorAt(1, 1), floorAt(0, 1)]) + joints() +
    flat('marble1', [[floorAt(0.3, 0), floorAt(1, 0), floorAt(1, 1), floorAt(0.62, 1), floorAt(0.52, 0.8), floorAt(0.4, 0.72), floorAt(0.36, 0.42), floorAt(0.27, 0.3)]], 0.55) +
    sealed(face('marble', [-3, 1, 1], side(0, 9)) + face('marble', [-1, 2, 2], edge(0, 9)))
}
