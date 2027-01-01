import { city } from './city.mjs'
import { farCoast } from './far.mjs'
import { headland } from './headland.mjs'
import { landing } from './landing.mjs'
import { ship } from './ship.mjs'

export { draw as sky } from '../../fjord/sky.mjs'
export { clouds } from './clouds.mjs'
export { water } from './water.mjs'
export { LOOKS } from './looks.mjs'
export { BOAT_BOX, boatAt } from './ship.mjs'

export const mountains = () => farCoast() + headland()
export const shores = () => city()
export const near = () => landing()
export const boat = () => ship()
export const CAPTAIN = { x: 1190, y: 726, width: 182 }
