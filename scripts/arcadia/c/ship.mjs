import { HORIZON, lens } from '../../fjord/draw.mjs'
import { fill, flat, mixed } from './paint.mjs'

const WIDTH = 130, HEIGHT = 196, WATERLINE = 172
export const BOAT_BOX = [0, 0, WIDTH, HEIGHT]

const MAST = 'M63.4 146L66 4L68.6 146Z'
const MAINSAIL = ['M65 12C52 46 30 84 17 124L30 128C40 88 55 48 65 12Z', 'M65 12C55 48 40 88 30 128L47 131C52 92 60 50 65 12Z', 'M65 12C60 50 52 92 47 131L63 132Z']
const JIB = ['M69 26L70 130L88 130C84 94 77 58 69 26Z', 'M69 26C77 58 84 94 88 130L113 124C100 90 84 54 69 26Z']
const gore = (path, strength) => fill(`sail0/sail1/${strength}`, path)

const sails = () => [72, 40, 14].map((strength, index) => gore(MAINSAIL[index], strength)).join('') + [26, 62].map((strength, index) => gore(JIB[index], strength)).join('') +
  fill('mast', 'M14 124L64 133V135.4L14 126Z') + fill('sail1', 'M26 101Q42 107 64 107V109Q42 109 25 103.6ZM39 67Q50 72 64.5 72V74Q50 74 38 69.6Z', 0.45)

const hull = () =>
  fill('hull1', 'M31 138Q44 143 59 142L57 170Q46 173 38 168Q32 154 31 138Z') +
  fill('hull0', 'M59 142Q88 141 116 129Q113 152 92 169Q74 174 57 170Z') +
  fill('hull0/hull1/55', 'M58 156Q88 157 113.5 143Q108 157 92 169Q74 174 57 170Z') +
  fill('gilt', 'M31 138Q44 143 59 142Q88 141 116 129L115.6 133Q88 145 59 146Q44 147 31.4 142Z') +
  flat('hull1', [[[60, 142], [72, 141.4], [71, 134], [61, 134]]]) + fill('window', 'M40 151h5v6h-4.6ZM48 152h5v6h-4.8Z', '{lit}')

const wake = () => `<g fill="{deep}">${[[20, 171, 98, 5, 0.5], [34, 178, 66, 4, 0.4], [44, 185, 44, 3, 0.3]].map((ripple) => lens(...ripple)).join('')}</g>` +
  `<g fill="{rip0}">${[[4, 173, 34, 2, 0.8], [88, 172, 36, 2, 0.8], [24, 181, 30, 1.6, 0.6], [74, 183, 34, 1.6, 0.5]].map((ripple) => lens(...ripple)).join('')}</g>`

export const ship = () => wake() + hull() + fill('mast', MAST) + sails()

// Hours from sunset, where the ship is across, and how wide.
const COURSE = [[-2.3, -130, 200], [-1.5, 420, 138], [-0.6, 772, 98], [0, 817, 44], [0.3, 822, 11]]
const LOW = 0.74

export function boatAt(hours, { sunset }) {
  const since = hours - sunset
  if (since < COURSE[0][0] || since >= COURSE.at(-1)[0]) return undefined
  const leg = COURSE.findIndex(([start]) => start > since), [fromTime, fromX, fromWidth] = COURSE[leg - 1], [toTime, toX, toWidth] = COURSE[leg]
  const along = (since - fromTime) / (toTime - fromTime)
  const width = fromWidth * (toWidth / fromWidth) ** along
  return { x: mixed(fromX, toX, along) - width / 2, y: HORIZON + LOW * width - width * WATERLINE / WIDTH, width }
}
