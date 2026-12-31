import { angular, fill } from './draw.mjs'
import { firs } from './woods.mjs'

const glow = (x, y, radius, lamp) => `<circle cx="${x}" cy="${y}" r="${radius}" fill="url(#shores-glow)" opacity="{${lamp}}"/>`
const boxes = (corners, width, height) => corners.map(([x, y]) => `M${x} ${y}h${width}v${height}h${-width}Z`).join('')
const panes = (corners, lamp, width = 4.4, height = 6.4) => fill('trim', boxes(corners.map(([x, y]) => [x - 1, y - 1]), width + 2, height + 2)) +
  fill('pane', boxes(corners, width, height)) + fill('window', boxes(corners, width, height), ` opacity="{${lamp}}"`)

function house(x, y, { gable = 20, long = 30, wall = 17, rise = 12, paint = 'cabin', lamp = 'lit' }) {
  const eaves = y - wall, ridge = eaves - rise, middle = x + gable / 2, corner = x + gable, end = corner + long
  const windows = Array.from({ length: Math.round(long / 13) }, (_window, index) => [Math.round(corner + 5 + index * 12), eaves + 5])
  return fill('shore', angular([[x - 1, y - 2], [end + 1, y - 2], [end + 1, y + 7], [x - 1, y + 7]])) +
    fill(paint, angular([[x, y], [x, eaves], [middle, ridge], [corner, eaves], [corner, y]])) +
    fill(paint + '/tree/38', angular([[corner, y], [corner, eaves], [end, eaves], [end, y]])) +
    fill('post', boxes([[end - 13, ridge - 6]], 4, 9)) +
    fill('roof', angular([[x - 2.5, eaves + 2], [middle, ridge - 2.5], [end - gable / 2 + 3, ridge - 2.5], [end + 2.5, eaves + 1.5], [corner + 1, eaves + 1.5], [middle, ridge + 1]])) +
    glow(corner + long / 2, y - wall / 2, 34, lamp) + panes(windows, lamp) + panes([[middle - 2, eaves + 1]], lamp, 4, 5)
}

const church = (x, y) => fill('shore', boxes([[x - 1, y - 2]], 54, 8)) +
  fill('trim', angular([[x, y], [x, y - 44], [x + 8, y - 44], [x + 8, y]])) +
  fill('trim/roof/26', angular([[x + 8, y], [x + 8, y - 44], [x + 14, y - 44], [x + 14, y - 22], [x + 52, y - 22], [x + 52, y]])) +
  fill('roof', angular([[x + 14, y - 20], [x + 14, y - 37], [x + 46, y - 37], [x + 54, y - 20]]) + angular([[x - 2, y - 42], [x + 7, y - 82], [x + 16, y - 42]])) +
  fill('pane', boxes([[x + 2.5, y - 38]], 3, 6)) + panes([[x + 21, y - 15], [x + 31, y - 15], [x + 41, y - 15]], 'lit', 3.4, 9)

export const farm = () => house(352, 626, { gable: 12, long: 18, wall: 9, rise: 7, lamp: 'lampS' })

export const village = () => firs([[1428, 572, 60], [1444, 570, 40], [1546, 568, 82], [1566, 572, 54]]) +
  church(1468, 569) + house(1398, 589, { gable: 16, long: 22, wall: 14, rise: 10, paint: 'ochre' }) +
  firs([[1372, 598, 50]]) +
  house(1342, 614, { gable: 17, long: 24, wall: 14, rise: 11, paint: 'trim' }) + house(1284, 629, { gable: 16, long: 22, wall: 13, rise: 10, lamp: 'lampS' }) +
  house(1426, 627, { gable: 22, long: 38, wall: 19, rise: 13 }) + house(1512, 626, { gable: 16, long: 24, wall: 14, rise: 10, lamp: 'lampS' })
