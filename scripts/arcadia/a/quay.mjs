import { pointList, seeded, tenth } from '../../fjord/draw.mjs'
import { brokenReflection, stroke, tongue } from '../../fjord/strokes.mjs'
import { curve, face, flat, merged, shape } from './stone.mjs'

const CENTRE = [1650, 806], ACROSS = 404, DEEP = 88
const onRing = (turn, size = 1, drop = 0) => [CENTRE[0] - Math.cos(turn) * ACROSS * size, CENTRE[1] + Math.sin(turn) * DEEP * size + drop]
const arc = (from, to, size, drop = () => 0, steps = 22) => Array.from({ length: steps + 1 }, (_step, index) => {
  const turn = from + (to - from) * index / steps
  return onRing(turn, size, drop(turn))
})
const BACK = -1.5, FRONT = 1.5, STEPS_FROM = 0.86
const wallHeight = (turn) => (onRing(turn)[1] - 640) * 0.25

const RINGS = [1, 0.92, 0.67, 0.42, 0.17]
const joints = () => RINGS.slice(1).map((inner, ring) => {
  const every = [0.11, 0.2, 0.28, 0.5][ring], count = Math.ceil((FRONT - BACK) / every)
  return Array.from({ length: count }, (_joint, index) => BACK + (index + (ring % 2 ? 0.25 : 0.75)) * every).map((turn) => shape([onRing(turn, RINGS[ring]), onRing(turn, inner)]).replace('z', '')).join('')
}).join('')

const surface = () => face('paving', [-1, 5, 2], [...arc(BACK, FRONT, 1), [1700, 900], [1700, 720]]) +
  face('paving', [-1, 7, 1], [...arc(BACK, FRONT, 1), ...arc(FRONT, BACK, RINGS[1])]) +
  stroke('paving1', 1, RINGS.slice(1, -1).map((ring) => 'M' + pointList(arc(BACK, FRONT, ring, undefined, 16))).join('') + joints(), 0.32)

function wall() {
  const facets = 9, from = -0.25, to = STEPS_FROM + 0.05
  return Array.from({ length: facets }, (_facet, index) => {
    const [start, end] = [from + (to - from) * index / facets, from + (to - from) * (index + 1) / facets]
    const side = (top, bottom) => [onRing(start, 1, wallHeight(start) * top), onRing(end, 1, wallHeight(end) * top), onRing(end, 1, wallHeight(end) * bottom), onRing(start, 1, wallHeight(start) * bottom)]
    const turn = [Math.round(-4 * Math.cos((start + end) / 2)), 0, Math.round(4 * Math.max(0, Math.sin((start + end) / 2)))]
    return face('paving', turn, side(0, 1.02)) + face('paving', [turn[0], 2, turn[2]], side(0, 0.2)) + flat('paving1/deep/45', [side(0.2, 0.27), side(0.84, 1.04)], 0.7)
  }).join('')
}

const STAIRS = 3
function steps() {
  const at = (step) => ({ size: 1 + 0.1 * step, drop: (turn) => wallHeight(turn) * step / STAIRS })
  return Array.from({ length: STAIRS + 1 }, (_step, index) => STAIRS - index).map((step) => {
    const { size, drop } = at(step), below = at(step + 1).drop
    const edge = arc(STEPS_FROM, FRONT, size, drop, 10), riser = arc(FRONT, STEPS_FROM, size, below, 10)
    const tread = step ? face('paving', [-1, 6, 1], [...edge, ...arc(FRONT, STEPS_FROM, at(step - 1).size, drop, 10)]) : ''
    return face('paving', [1, 0, 2], [...edge, ...riser]) + tread
  }).join('')
}

function cheek() {
  const [far, near, out] = [STEPS_FROM - 0.055, STEPS_FROM + 0.015, 1.36], end = (turn) => wallHeight(turn) * 0.98
  const [inFar, inNear, outNear, outFar] = [onRing(far, 0.99, -3), onRing(near, 0.99, -3), onRing(near, out, end(near) - 8), onRing(far, out, end(far) - 8)]
  const down = ([x, y], drop) => [x, y + drop]
  return face('paving', [-1, 5, 2], [inFar, inNear, outNear, outFar]) + face('paving', [2, 0, 2], [inNear, outNear, down(outNear, 24), down(inNear, 30)]) +
    face('paving', [-1, 0, 2], [outFar, outNear, down(outNear, 24), down(outFar, 24)]) + stroke('rip0', 1.5, 'M' + pointList([down(outFar, 25), down(outNear, 25)]), 0.6)
}

const BALUSTER = [[0.1, 0], [0.16, 0.12], [0.1, 0.24], [0.26, 0.5], [0.16, 0.8], [0.22, 1]]
function baluster([x, y], height) {
  const line = (side) => BALUSTER.map(([out, down]) => [x + side * out * height * 0.62, y - height * (1 - down)])
  return [line(-1), line(1)]
}

function pedestal([x, y], width, height) {
  const block = (wide, top, bottom, tone) => face('paving', [-3, 1, 1], [[x - wide / 2, y - top], [x - wide * 0.12, y - top + wide * 0.06], [x - wide * 0.12, y - bottom + wide * 0.06], [x - wide / 2, y - bottom]]) +
    face('paving', tone, [[x - wide * 0.12, y - top + wide * 0.06], [x + wide / 2, y - top], [x + wide / 2, y - bottom], [x - wide * 0.12, y - bottom + wide * 0.06]])
  const cap = height * 0.14
  return block(width, height, 0, [1, 0, 3]) + block(width * 1.24, height * 0.14, -height * 0.02, [1, 1, 3]) + block(width * 1.28, height + cap, height, [1, 1, 3]) +
    face('paving', [0, 6, 1], [[x - width * 0.64, y - height - cap], [x - width * 0.1, y - height - cap - width * 0.16], [x + width * 0.64, y - height - cap], [x - width * 0.14, y - height - cap + width * 0.08]])
}

const POSTS = [-0.72, -0.98, -1.2, -1.42]
const railHeight = (turn) => (onRing(turn)[1] - 640) * 0.36
function balustrade() {
  const size = 0.965
  const strip = (from, to, upper, lower, tone) => face('paving', tone, [...[0, 0.33, 0.66, 1].map((share) => from + (to - from) * share).map((turn) => onRing(turn, size, -railHeight(turn) * upper)), ...[1, 0.66, 0.33, 0].map((share) => from + (to - from) * share).map((turn) => onRing(turn, size, -railHeight(turn) * lower))])
  return POSTS.slice(1).map((to, index) => {
    const from = POSTS[index], count = [5, 6, 8][index]
    const list = Array.from({ length: count }, (_baluster, number) => {
      const turn = from + (to - from) * (number + 1) / (count + 1)
      return baluster(onRing(turn, size, -railHeight(turn) * 0.1), railHeight(turn) * 0.72)
    })
    return list.map(([dark, bright]) => face('paving', [2, 0, 2], [...dark, ...bright.toReversed()]) + face('paving', [-3, 1, 1], [...dark, ...bright.toReversed().map(([x, y], index) => [dark[dark.length - 1 - index][0] * 0.45 + x * 0.55, y])])).join('') +
      strip(from, to, 0.14, 0, [0, 1, 3]) + strip(from, to, 1, 0.8, [0, 1, 3]) + strip(from, to, 1.06, 0.96, [-1, 6, 1])
  }).join('') + POSTS.map((turn) => pedestal(onRing(turn, size), railHeight(turn) * 0.42, railHeight(turn) * 1.02)).join('')
}

const GLOW = `<defs><radialGradient id="quay-lamp"><stop offset="0" stop-color="#ffce62" stop-opacity="0.85"/><stop offset="0.35" stop-color="#ffce62" stop-opacity="0.4"/><stop offset="1" stop-color="#ffce62" stop-opacity="0"/></radialGradient></defs>`

/** A lamp in the shape of the towers' lamp rooms. */
function lamp([x, y], width) {
  const box = (left, right, top, bottom) => [[x + left * width, y - top * width], [x + right * width, y - top * width], [x + right * width, y - bottom * width], [x + left * width, y - bottom * width]]
  return face('copper', [0, 1, 2], box(-0.5, 0.5, 0.18, 0)) + flat('glass', [box(-0.36, 0.36, 1.2, 0.18)]) + flat('window', [box(-0.36, 0.36, 1.2, 0.18)], '{lampS}') +
    face('copper', [-2, 0, 2], [...box(-0.46, -0.32, 1.2, 0.1)]) + face('copper', [2, 0, 2], box(0.32, 0.46, 1.2, 0.1)) + face('copper', [0, 0, 2], box(-0.06, 0.06, 1.2, 0.1)) +
    face('copper', [-2, 3, 2], [[x - 0.66 * width, y - 1.18 * width], [x - 0.3 * width, y - 1.5 * width], [x, y - 1.86 * width], [x, y - 1.18 * width]]) + face('copper', [3, 2, 2], [[x + 0.66 * width, y - 1.18 * width], [x + 0.3 * width, y - 1.5 * width], [x, y - 1.86 * width], [x, y - 1.18 * width]]) +
    curve('gilt', `M${tenth(x - width * 0.07)} ${tenth(y - 1.8 * width)}L${tenth(x)} ${tenth(y - 2.2 * width)}L${tenth(x + width * 0.07)} ${tenth(y - 1.8 * width)}Z`)
}

function shade() {
  const random = seeded(23), foot = (turn) => wallHeight(turn) * 1.02
  return curve('deep', 'M' + pointList([...arc(-0.2, STEPS_FROM, 1, foot), [1480, 992], [1330, 992], [1290, 960], [1262, 930], [1244, 900]]) + 'Z', 0.45) +
    curve('deep', tongue(1196, 888, 60, 3) + tongue(1216, 918, 54, 3.4) + tongue(1240, 950, 64, 4) + brokenReflection(1300, 960, 70, 26, random), 0.42)
}

const foam = () => stroke('rip0', 1.5, 'M' + pointList(arc(STEPS_FROM + 0.03, FRONT, 1.305, (turn) => wallHeight(turn) * 1.35, 10)) + 'M' + pointList(arc(-0.05, STEPS_FROM - 0.1, 1.004, (turn) => wallHeight(turn) * 1.04)), 0.6)

export function draw() {
  const post = onRing(STEPS_FROM - 0.02, 0.95), lampFoot = [post[0], post[1] - 46]
  return GLOW + merged(shade() + wall() + steps() + foam() + surface() + cheek() + balustrade()) +
    `<ellipse cx="${tenth(post[0] - 6)}" cy="${tenth(post[1] - 14)}" rx="136" ry="42" fill="url(#quay-lamp)" opacity="{lampS}"/>` + pedestal(post, 34, 40) + `<circle cx="${tenth(lampFoot[0])}" cy="${tenth(lampFoot[1] - 14)}" r="84" fill="url(#quay-lamp)" opacity="{lampS}"/>` + lamp(lampFoot, 20)
}

export const CAPTAIN = { x: 1194, y: 700, width: 182 }
