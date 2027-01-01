import { bridge } from './bridge.mjs'
import { city, gateTowers } from './city.mjs'
import { farCliffs, gateCrags, HAZE } from './cliffs.mjs'
import { pavilion } from './pavilion.mjs'
import { pine } from './pine.mjs'
import { LAMPLIGHT, terrace } from './terrace.mjs'

export { draw as sky } from '../../fjord/sky.mjs'
export { draw as clouds } from './clouds.mjs'
export { LOOKS } from './looks.mjs'
export { ship as boat } from './ship.mjs'
export { water } from './water.mjs'

export const mountains = () => HAZE + farCliffs() + bridge()
export const shores = () => gateCrags() + gateTowers() + city()
export const near = () => LAMPLIGHT + terrace() + pine() + pavilion()

export const BOAT_BOX = [12, 4, 184, 250]
export const CAPTAIN = { x: 1190, y: 726, width: 182 }

const WATERLINE = 231 / 184, AT_ANCHOR = { x: 764, y: 846, width: 166 }, IN_THE_LIGHT = { x: 822, y: 645, width: 5 }

/** By day the ship lies at anchor; an hour and a half before sunset it sets sail for the gate and is gone soon after the sun. */
export function boatAt(hours, { sunrise, sunset }) {
  const departure = sunset - 1.5, gone = sunset + 0.25
  if (hours < sunrise - 1 || hours > gone) return undefined
  const sailed = Math.max(0, (hours - departure) / (gone - departure)) ** 1.85
  const on = (name) => AT_ANCHOR[name] + (IN_THE_LIGHT[name] - AT_ANCHOR[name]) * sailed
  const width = on('width')
  return { x: on('x') - width / 2, y: on('y') - width * WATERLINE, width }
}
