import { angular, fill, HORIZON, stop, worn } from './draw.mjs'

const FOOT = HORIZON + 40
const DEFS = `<defs><radialGradient id="shores-glow">${stop(0, '#ffcf73', 0.28)}${stop(0.45, '#ffcf73', 0.09)}${stop(1, '#ffcf73', 0)}</radialGradient>` +
  '<path id="fir" d="M0-100L9-70L4.5-72L15-38L7.5-40L20-4Q0 4-20-4L-7.5-40L-15-38L-4.5-72L-9-70Z"/></defs>'

const firs = (trees) => `<g fill="{tree}">${trees.map(([x, y, height]) => `<use href="#fir" transform="translate(${x} ${y})scale(${height / 100})"/>`).join('')}</g>`
const glow = (x, y, radius, lamp) => `<circle cx="${x}" cy="${y}" r="${radius}" fill="url(#shores-glow)" opacity="{${lamp}}"/>`
const panes = (outline, lamp = 'lit') => fill('pane', outline) + fill('window', outline, ` opacity="{${lamp}}"`)

/** Seen on its corner: the gable to the left, the long wall and the roof running off to the right. */
function house(x, y, { gable = 22, long = 30, wall = 20, rise = 13, paint = 'cabin', lamp = 'lit' }) {
  const eaves = y - wall, ridge = eaves - rise, middle = x + gable / 2, corner = x + gable, end = corner + long
  return fill(paint, angular([[x, y], [x, eaves], [middle, ridge], [corner, eaves], [corner, y]])) +
    fill(paint + '/tree/30', angular([[corner, y], [corner, eaves], [end, eaves], [end, y]])) +
    fill('roof', angular([[x - 2.5, eaves + 2], [middle, ridge - 2.5], [end - gable / 2 + 3, ridge - 2.5], [end + 2.5, eaves + 1.5], [corner + 1, eaves + 1.5], [middle, ridge + 1.5]])) +
    glow(corner + long / 2, y - wall / 2, 34, lamp) + panes([0.24, 0.62].map((share) => `M${corner + long * share} ${y - wall * 0.72}h5v7h-5Z`).join(''), lamp)
}

const church = (x, y) => fill('trim', angular([[x, y], [x, y - 42], [x + 14, y - 42], [x + 14, y]])) +
  fill('trim/roof/22', angular([[x + 14, y], [x + 14, y - 22], [x + 50, y - 22], [x + 50, y]])) +
  fill('roof', angular([[x + 14, y - 21], [x + 14, y - 36], [x + 44, y - 36], [x + 52, y - 21]]) + angular([[x - 2, y - 41], [x + 7, y - 78], [x + 16, y - 41]])) +
  panes(`M${x + 23} ${y - 16}h4v9h-4ZM${x + 36} ${y - 16}h4v9h-4Z`)

const hills = () => fill('grass', worn([[1040, FOOT], [1200, 616], [1290, 590], [1384, 574], [1470, 548], [1600, 520], [1600, FOOT]], 30)) +
  fill('shore', worn([[1060, FOOT], [1230, 630], [1330, 624], [1460, 626], [1600, 610], [1600, FOOT]], 10))

const settlement = () => firs([[1456, 560, 72], [1566, 536, 84]]) + church(1486, 566) +
  house(1296, 625, { gable: 20, long: 26, wall: 17, rise: 11 }) + house(1366, 612, { long: 36, paint: 'trim' }) + house(1420, 627, { gable: 26, long: 40, wall: 23 }) + house(1524, 616, {})

const headland = () => firs([[20, 580, 96], [62, 588, 138], [150, 608, 108]]) +
  fill('shore', worn([[-20, 570], [60, 584], [130, 598], [210, 621], [290, 630], [430, FOOT], [-20, FOOT]], 24)) + house(214, 627, { gable: 17, long: 22, wall: 14, rise: 10, lamp: 'lampS' })

export const draw = () => DEFS + headland() + hills() + settlement()
