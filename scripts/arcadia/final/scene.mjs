import { HORIZON } from '../../fjord/draw.mjs'
import { bridge } from './bridge.mjs'
import { city } from './city.mjs'
import { farLand, gate, HAZE } from './gate.mjs'
import { pine } from './pine.mjs'
import { porch } from './porch.mjs'
import { LAMPLIGHT, terrace } from './terrace.mjs'

export { draw as sky } from '../../fjord/sky.mjs'
export { draw as clouds } from './clouds.mjs'
export { LOOKS } from './looks.mjs'
export { ship as boat } from './ship.mjs'
export { water } from './water.mjs'

export const mountains = () => HAZE + farLand() + bridge()
export const shores = () => gate() + city()
export const near = () => LAMPLIGHT + terrace() + pine() + porch()

export const BOAT_BOX = [12, 4, 184, 250]
export const CAPTAIN = { x: 1190, y: 726, width: 182 }

const FOOT = 220 / 184, LOW = 1.2

/** Two hours before sunset the ship comes in from the left; it turns into the light, sails for the gate and is gone soon after the sun. */
export function boatAt(hours, { sunset }) {
  const sailed = (hours - sunset + 2) / 2.25
  if (sailed < 0 || sailed > 1) return undefined
  const width = 168 - 163 * sailed ** 2.25, turning = Math.max(0, 1 - sailed / 0.62) ** 2
  const centre = 804 + 18 * sailed ** 4 - 920 * turning
  return { x: centre - width / 2, y: HORIZON + width * (LOW - FOOT), width }
}
