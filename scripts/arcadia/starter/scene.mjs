export { draw as sky } from '../../fjord/sky.mjs'
export { draw as clouds } from '../../fjord/clouds.mjs'
export { draw as mountains } from '../../fjord/mountains.mjs'
export { draw as shores } from '../../fjord/shores.mjs'
export { draw as water } from '../../fjord/water.mjs'
export { draw as near } from '../../fjord/near.mjs'
export { draw as boat } from '../../fjord/boat.mjs'

export const LOOKS = {}
export const BOAT_BOX = [0, 0, 210, 110]
export const CAPTAIN = { x: 1190, y: 726, width: 182 }
export const boatAt = () => ({ x: 760, y: 700, width: 120 })
