import { pavilion } from './buildings.mjs'
import { path } from './stone.mjs'

const X = 1502, FLOOR = 772, WIDTH = 168
const lamp = () => path('pine1', `M${X - 0.7} 530h1.4V594h-1.4ZM${X - 9} 598L${X} 588 ${X + 9} 598V624L${X} 632 ${X - 9} 624Z`) +
  path('glass', `M${X - 6} 600H${X + 6}V622H${X - 6}Z`) + path('window', `M${X - 6} 600H${X + 6}V622H${X - 6}Z`, '{lampS}') +
  `<g opacity="{dark}"><circle cx="${X}" cy="611" r="110" fill="url(#terrace-lamp)"/><ellipse cx="${X}" cy="${FLOOR + 6}" rx="136" ry="31" fill="url(#terrace-lamp)"/></g>`

/** The open hall on Captain's quay, a lantern hanging in it. */
export const porch = () => pavilion({ x: X, floor: FLOOR, width: WIDTH, hanging: lamp() })
