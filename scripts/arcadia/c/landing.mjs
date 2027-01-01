import { HORIZON, lerp, seeded } from '../../fjord/draw.mjs'
import { brokenReflection } from '../../fjord/strokes.mjs'
import { archPath, jamb } from './architecture.mjs'
import { nearFace, nearPaint, fill, flat, line, outline, short } from './paint.mjs'

const BACK = [[1222, 803], [1590, 741]], FRONT = [[1252, 838], [1690, 886]]
const TO_WATER = 0.36, LIP = 0.05, STEP = 0.085
const STEPS = [0.5, 0.585, 0.675, 0.77, 1]

/** A place on the landing: how far along, how far to the front, and how high above it, where 1 is the height of our eyes. */
function at(along, across, height = 0) {
  const [x, y] = lerp(lerp(...BACK, along), lerp(...FRONT, along), across)
  return [x, y - (y - HORIZON) * height]
}
const quad = (from, to, near, far, height) => [at(from, far, height), at(to, far, height), at(to, near, height), at(from, near, height)]
const path = (points) => points.map(([x, y], index) => (index ? 'L' : 'M') + short(x) + ' ' + short(y)).join('')

function paving() {
  const seams = [0.1, 0.205, 0.31, 0.41].map((along) => path([at(along, 0), at(along, 1)])).join('') + path([at(0.1, 0.5), at(0.205, 0.5)]) + path([at(0.31, 0.5), at(0.5, 0.5)]) + path([at(0, 0.66), at(0.1, 0.66)]) + path([at(0.205, 0.4), at(0.31, 0.4)])
  return nearFace('pave', [0, 3, 1], quad(0, 0.5, 1, 0, 0)) + nearFace('pave', [-0.3, 3, 0.8], quad(0.1, 0.205, 0.5, 0, 0)) + nearFace('pave', [0.3, 3, 1], quad(0.31, 0.41, 1, 0.5, 0)) + line('pave1', 1.3, seams, 0.55)
}

const stairs = () => STEPS.slice(0, -1).map((along, index) => {
  const low = index * STEP, high = low + STEP, next = STEPS[index + 1]
  return nearFace('pave', [0, 3, 1], quad(along, next, 1, 0, high)) +
    nearFace('pave', [-3, 0.6, 1], [at(along, 0, low), at(along, 0, high), at(along, 1, high), at(along, 1, low)]) +
    flat('pave1', [[at(along, 0, low), at(along, 0, high), at(along, 1, high), at(along, 1, low)]], 0.3)
}).join('')

function walls() {
  const profile = STEPS.slice(0, -1).flatMap((along, index) => [at(along, 1, index * STEP), at(along, 1, (index + 1) * STEP)])
  const front = [at(0, 1), ...profile, at(1, 1, 4 * STEP), at(1, 1, -TO_WATER), at(0, 1, -TO_WATER)]
  const course = (height) => path([at(0, 1, height), at(1, 1, height)])
  const joints = [[0.06, 0.11], [0.15, 0.19], [0.03, 0.27], [0.62, 0.11], [0.72, 0.19], [0.66, 0.02], [0.56, 0.27]].map(([along, depth]) => path([at(along, 1, -depth + 0.06), at(along, 1, -depth - 0.02)])).join('')
  const arch = [at(0.24, 1, -TO_WATER), at(0.5, 1, -TO_WATER)], height = 62
  return nearFace('stone', [-3, 0, 1], [at(0, 0), at(0, 1), at(0, 1, -TO_WATER), at(0, 0, -TO_WATER)]) + nearFace('stone', [0.6, 0, 2], front) +
    line('recess', 1.2, course(-0.13) + course(-0.21) + joints, 0.22) +
    fill('recess/deep/45', archPath(...arch, height)) +
    `<path fill="${nearPaint('stone', [-2, 0, 1])}" d="${jamb(...arch, height, 13, true)}"/>` +
    flat('recess', [[at(0, 1, -LIP), at(0.5, 1, -LIP), at(0.5, 1, -LIP * 1.7), at(0, 1, -LIP * 1.7)]], 0.3) +
    nearFace('pave', [0, 1.2, 2], [at(0, 1), at(0.5, 1), at(0.5, 1, -LIP), at(0, 1, -LIP)]) + nearFace('pave', [-2, 2, 1], [at(0, 0), at(0, 1), at(0, 1, -LIP), at(0, 0, -LIP)])
}

function shade() {
  const [left, right] = [at(0, 1, -TO_WATER), at(1, 1, -TO_WATER)]
  return fill('deep', outline([at(0, 0, -TO_WATER), left, right, [1690, 992], [1420, 992], [1330, 962], [1262, 930]]), 0.5) +
    fill('deep', brokenReflection(1262, 912, 70, 62, seeded(4)), 0.5) +
    line('rip0', 1.6, `M1219 863Q1232 886 1250 912Q1330 926 1420 934M1500 950Q1540 956 1590 960M1226 918h26M1300 938h44`, 0.5)
}

const LAMP_FOOT = at(0.43, 0.1)

function lamp() {
  const [x, foot] = LAMP_FOOT
  const shape = (points) => points.map(([right, high]) => [x + right, foot - high])
  const post = (left, corner, right, low, high) => nearFace('pave', [-1.6, 0.2, 2], shape([[left, low], [corner, low - 1], [corner, high - 1], [left, high]])) + nearFace('stone', [2, 0, 1], shape([[corner, low - 1], [right, low], [right, high], [corner, high - 1]]))
  return fill('recess', `M${short(x - 12)} ${short(foot)}L${short(x + 44)} ${short(foot + 8)}L${short(x + 52)} ${short(foot + 3)}L${short(x + 12)} ${short(foot - 4)}Z`, 0.3) +
    post(-13, 4, 13, 0, 10) + post(-9, 3, 9, 9, 62) + post(-13, 4, 13, 61, 66) +
    flat('glass', [shape([[-9, 66], [9, 66], [9, 88], [-9, 88]])]) + fill('sunC', outline(shape([[-3.5, 67], [3.5, 67], [4.5, 74], [0, 84], [-4.5, 74]])), '{lampS}') +
    flat('copper1/recess/40', [[-9.5, -7.5], [2, 4], [7.5, 9.5]].map(([left, right]) => shape([[left, 65], [right, 65], [right, 88], [left, 88]]))) +
    nearFace('copper', [-2, 1, 1], shape([[-14, 88], [4, 86], [0, 122], [-5, 100]])) + nearFace('copper', [3, 0.5, 1], shape([[4, 86], [14, 88], [6, 100], [0, 122]])) +
    flat('gilt', [shape([[-1, 120], [1, 120], [0, 130]])])
}

const glow = () => {
  const [x, foot] = LAMP_FOOT
  return `<ellipse cx="${short(x)}" cy="${short(foot + 8)}" rx="130" ry="36" fill="url(#landing-lamp)" opacity="{lampS}" clip-path="url(#landing-top)"/><circle cx="${short(x)}" cy="${short(foot - 77)}" r="70" fill="url(#landing-lamp)" opacity="{lampS}"/>`
}
const DEFS = '<defs><radialGradient id="landing-lamp"><stop offset="0" stop-color="#ffce62" stop-opacity="0.75"/><stop offset="0.35" stop-color="#ffce62" stop-opacity="0.32"/><stop offset="1" stop-color="#ffce62" stop-opacity="0"/></radialGradient>' +
  `<clipPath id="landing-top"><path d="${outline(quad(0, 0.5, 1, 0, 0))}"/></clipPath></defs>`

export const landing = () => DEFS + shade() + walls() + paving() + stairs() + glow() + lamp()
