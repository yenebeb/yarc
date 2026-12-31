// The YARC ship, drawn for the Fjord: flat facets in the scene's own colours (@tokens), origin on the waterline amidships, bow to the left.
const n1 = (value) => Math.round(value * 10) / 10
const line = (points) => points.map(([x, y], index) => (index ? 'L' : 'M') + n1(x) + ' ' + n1(y)).join('')
const steps = (count) => Array.from({ length: count + 1 }, (_, index) => index / count)

/** A sail as a surface: across (0 luff, 1 leech) and down (0 yard, 1 foot), bellied by the wind and seen as part of a cylinder. */
function cloth({ tl, tr, bl, br, arch, belly }) {
  const round = (across) => 0.5 + Math.sin((across - 0.5) * 1.6) / (2 * Math.sin(0.8))
  return (across, down) => {
    const turned = round(across)
    const topX = tl[0] + (tr[0] - tl[0]) * turned, topY = tl[1] + (tr[1] - tl[1]) * turned
    const footX = bl[0] + (br[0] - bl[0]) * turned, footY = bl[1] + (br[1] - bl[1]) * turned - arch * Math.sin(Math.PI * turned)
    return [topX + (footX - topX) * down - belly * Math.sin(Math.PI * down), topY + (footY - topY) * down]
  }
}

function region(at, fromAcross, toAcross, fromDown = 0, toDown = 1) {
  const across = (amount) => fromAcross + (toAcross - fromAcross) * amount, down = (amount) => fromDown + (toDown - fromDown) * amount
  const edge = steps(10)
  return line([
    ...edge.map((amount) => at(across(amount), fromDown)),
    ...edge.slice(1).map((amount) => at(toAcross, down(amount))),
    ...edge.slice(1).map((amount) => at(across(1 - amount), toDown)),
    ...edge.slice(1, -1).map((amount) => at(fromAcross, down(1 - amount)))
  ]) + 'Z'
}

const SHADE_FROM = 0.63

function sail(shape, seams) {
  const at = cloth(shape)
  let drawn = `<path d="${region(at, 0, 1)}" fill="{sail0}"/><path d="${region(at, SHADE_FROM, 1)}" fill="{sail1}"/><path d="${region(at, 0, 1, 0.87, 1)}" fill="{sail1}" opacity="0.5"/>`
  return { at, drawn, seams: steps(seams + 1).slice(1, -1).map((across) => `<path d="${line(steps(8).map((down) => at(across, down)))}"/>`).join(''), yard: `<path d="${line([at(-0.035, 0), at(1.035, 0)])}"/>` }
}

const cubic = (start, first, second, end) => steps(10).map((along) => {
  const back = 1 - along
  return [0, 1].map((axis) => back ** 3 * start[axis] + 3 * back * back * along * first[axis] + 3 * back * along * along * second[axis] + along ** 3 * end[axis])
})
const arc = (centerX, centerY, radius, from, to, count) => steps(count).map((along) => {
  const angle = (from + (to - from) * along) * Math.PI / 180
  return [centerX + radius * Math.cos(angle), centerY + radius * Math.sin(angle)]
})
const straight = (from, to) => steps(6).map((along) => [from[0] + (to[0] - from[0]) * along, from[1] + (to[1] - from[1]) * along])

/** The wordmark's strokes in its own units: 254 wide from x 19, 64 tall from y 19. */
const WORD = [
  [...cubic([19, 19], [31, 44], [37, 54], [50, 58]), ...cubic([50, 58], [63, 54], [69, 44], [81, 19]).slice(1)],
  straight([50, 59], [50, 83]),
  arc(123, 59, 24, 0, 360, 28),
  straight([147, 35], [147, 83]),
  straight([180, 35], [180, 83]),
  cubic([180, 61.4], [180, 44.1], [191.1, 35], [206.4, 35]),
  arc(256.36, 59, 24, -46.1, -313.9, 22)
]
const DOT = [59, 24]

function lettering(at, { left, right, top, bottom, stroke }) {
  const place = ([x, y]) => at(left + (x - 19) / 254 * (right - left), top + (y - 19) / 64 * (bottom - top))
  const strokes = WORD.map((points) => `<path d="${line(points.map(place))}"/>`).join('')
  const [dotX, dotY] = place(DOT)
  return `<clipPath id="sailshade"><path d="${region(at, SHADE_FROM, 1)}"/></clipPath>` +
    `<g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="${stroke}" opacity="0.96"><g stroke="{mark0}">${strokes}</g><g stroke="{mark1}" clip-path="url(#sailshade)">${strokes}</g></g>` +
    `<circle cx="${n1(dotX)}" cy="${n1(dotY)}" r="${n1(stroke * 0.62)}" fill="{dot}"/>`
}

const mast = (x, foot, top) => `<path d="M${x - 2.6} ${foot}L${x - 1.2} ${top}h2.4L${x + 2.6} ${foot}Z"/>`
const HULL = 'M-158-58L-150-62L-96-54L-94-40Q-30-30 36-40L38-58L96-64L98-80L150-90Q146-50 128 8L-118 8Q-146-18-158-58Z'

function rail(fromX, fromY, toX, toY) {
  const posts = steps(3).map((along) => `M${n1(fromX + (toX - fromX) * along)} ${n1(fromY + (toY - fromY) * along)}v-8`).join('')
  return `<path d="M${fromX} ${fromY - 8}L${toX} ${toY - 8}${posts}"/>`
}

export function draw() {
  const mizzenTop = sail({ tl: [56, -194], tr: [116, -198], bl: [48, -154], br: [124, -159], arch: 6, belly: 7 }, 2)
  const mizzen = sail({ tl: [46, -150], tr: [126, -155], bl: [40, -106], br: [134, -112], arch: 6, belly: 7 }, 2)
  const foreTop = sail({ tl: [-120, -202], tr: [-50, -206], bl: [-132, -156], br: [-44, -161], arch: 7, belly: 8 }, 2)
  const fore = sail({ tl: [-134, -148], tr: [-42, -153], bl: [-146, -76], br: [-34, -82], arch: 9, belly: 10 }, 3)
  const mainTop = sail({ tl: [-50, -240], tr: [60, -246], bl: [-66, -180], br: [74, -188], arch: 8, belly: 9 }, 3)
  const main = sail({ tl: [-70, -170], tr: [78, -178], bl: [-84, -64], br: [86, -72], arch: 12, belly: 12 }, 4)
  const back = [mizzenTop, mizzen], front = [foreTop, fore, mainTop, main], all = [...back, ...front]
  const seams = (sails) => `<g fill="none" stroke="{sail1}" stroke-width="1" opacity="0.5">${sails.map((each) => each.seams).join('')}</g>`
  const portholes = [0.3, 0.39, 0.48, 0.57].map((along) => {
    const back = 1 - along, x = back * back * -180 + 2 * back * along * -20 + along * along * 170, y = back * back * -35.5 + 2 * back * along * -7.5 + along * along * -43.5
    return `<rect x="${n1(x - 3.5)}" y="${n1(y - 3)}" width="7" height="6"/>`
  }).join('')

  return `<g id="ship"><clipPath id="hull"><path d="${HULL}"/></clipPath>` +
    `<g fill="none" stroke="{mast}" stroke-width="1" opacity="0.55"><path d="M-82-214L-236-96M6-266L-82-214M6-266L86-204L150-92M6-180L-26-36M6-180L-10-36M6-180L22-38M6-180L38-40M-82-150L-104-56M-82-150L-62-40M86-150L64-62M86-150L108-82"/></g>` +
    `<g fill="{mast}">${mast(-82, -50, -214)}${mast(6, -32, -270)}${mast(86, -60, -204)}<path d="M-146-64L-236-97L-235-94L-146-57Z"/><path d="M-3-252H15L12-246H0Z"/></g>` +
    back.map((each) => each.drawn).join('') + seams(back) +
    `<path d="M-232-96L-88-206Q-124-140-102-80Z" fill="{sail0}"/><path d="M-88-206Q-124-140-102-80L-140-106Z" fill="{sail1}" opacity="0.75"/>` +
    front.map((each) => each.drawn).join('') +
    lettering(main.at, { left: 0.1, right: 0.9, top: 0.36, bottom: 0.665, stroke: 10.4 }) + seams(front) +
    `<g fill="none" stroke="{mast}" stroke-width="3.2" stroke-linecap="round">${all.map((each) => each.yard).join('')}</g>` +
    `<path d="M6-268Q-2-272-10-268T-26-268V-255Q-18-251-10-255T6-255Z" fill="{mast}"/><path d="M-14-265l4 4 4-4m-4 4v4" fill="none" stroke="{gilt}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${HULL}" fill="{ship0}"/>` +
    `<g clip-path="url(#hull)"><path d="M-180-14Q-20 0 170-22V12H-180Z" fill="{ship1}"/><path d="M-180-42Q-20-14 170-50V-37Q-20-1-180-29Z" fill="{band}"/>` +
    `<path d="M116-110H170V12H104Z" fill="{ship1}" opacity="0.55"/>` +
    `<g fill="none" stroke="{gilt}"><path d="M-180-42Q-20-14 170-50" stroke-width="2"/><path d="M-180-29Q-20-1 170-37" stroke-width="1.3" opacity="0.8"/></g>` +
    `<g fill="{window}">${portholes}<rect x="50" y="-53" width="7" height="7"/><rect x="65" y="-54" width="7" height="7"/><rect x="80" y="-55" width="7" height="7"/><rect x="108" y="-71" width="8" height="8"/><rect x="124" y="-73" width="8" height="8"/></g></g>` +
    `<g fill="none" stroke="{gilt}" stroke-width="1.4" stroke-linecap="round">${rail(-150, -62, -96, -54)}${rail(38, -58, 96, -64)}${rail(98, -80, 150, -90)}</g>` +
    `<path d="M150-98V-108" fill="none" stroke="{mast}" stroke-width="1.6"/><circle cx="150" cy="-111" r="3.4" fill="{window}"/></g>`
}
