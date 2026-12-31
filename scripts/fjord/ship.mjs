// The YARC ship: origin on the waterline amidships, bow to the left, seen a little from astern. The wind is on her far quarter, so canvas, flags and pennants all fill towards the bow and the viewer.
import { lerp, rounded } from './draw.mjs'

const steps = (count, from = 0, to = 1) => Array.from({ length: count + 1 }, (_, index) => from + (to - from) * index / count)
const along = (points, amount) => {
  const place = Math.min(points.length - 2, Math.max(0, points.findLastIndex(([at]) => at <= amount)))
  const [from, start] = points[place], [to, end] = points[place + 1]
  return start + (end - start) * (amount - from) / (to - from)
}

/** Smooth runs that meet in corners, as one short relative path. */
function trace(runs, closed = true) {
  let [penX, penY] = runs[0][0].map(rounded), path = `M${penX} ${penY}`
  const step = ([x, y]) => `${rounded(x - penX)} ${rounded(y - penY)}`
  const move = ([x, y]) => { penX = rounded(penX + rounded(x - penX)); penY = rounded(penY + rounded(y - penY)) }
  runs.forEach((run, order) => {
    const points = order && Math.hypot(run[0][0] - penX, run[0][1] - penY) > 0.15 ? [[penX, penY], run[0], ...run.slice(1)] : run
    if (points !== run) { path += 'l' + step(run[0]); move(run[0]) }
    const loops = Math.hypot(run[0][0] - run.at(-1)[0], run[0][1] - run.at(-1)[1]) < 0.01
    for (let index = 0; index < run.length - 1; index++) {
      const from = run[index], to = run[index + 1], before = run[index - 1] ?? (loops ? run.at(-2) : from), after = run[index + 2] ?? (loops ? run[1] : to)
      if (run.length === 2) path += 'l' + step(to)
      else path += (index ? 's' : 'c') + [...(index ? [] : [[from[0] + (to[0] - before[0]) / 6, from[1] + (to[1] - before[1]) / 6]]), [to[0] - (after[0] - from[0]) / 6, to[1] - (after[1] - from[1]) / 6], to].map(step).join(' ')
      move(to)
    }
  })
  return (path + (closed ? 'z' : '')).replaceAll(' -', '-')
}
const straight = (points, closed = true) => trace(points.slice(1).map((point, index) => [points[index], point]), closed)
const fill = (path, paint, extra = '') => `<path d="${path}" fill="{${paint}}"${extra}/>`
const rule = (path, paint, width, extra = '') => `<path d="${path}" fill="none" stroke="{${paint}}" stroke-width="${width}"${extra}/>`
const clipped = (name, outline, inside) => `<clipPath id="ship-${name}">${outline}</clipPath><g clip-path="url(#ship-${name})">${inside}</g>`
const EVERYWHERE = 'M-260-290h440v310h-440z'
const ROUND = ' stroke-linecap="round" stroke-linejoin="round"'

// ---- Canvas ----

/** A square sail as a surface: across from the far leech (0) to the near one (1), down from the yard (0) to the foot (1). */
function canvas({ head, foot, belly, roach }) {
  const rounded = (across, lean) => Math.sin(Math.PI * Math.max(0, across) ** lean)
  return (across, down) => {
    const top = lerp(...head, across), bottom = lerp(...foot, across)
    const [x, y] = lerp(top, bottom, down)
    return [x - belly * (0.4 + 0.6 * rounded(across, 0.9)) * Math.sin(Math.PI * Math.min(1, down * 0.86) ** 0.85), y - roach * rounded(across, 0.92) * down ** 2.2]
  }
}
const on = (surface, points) => points.map(([across, down]) => surface(across, down))
const area = (points) => points.reduce((sum, [x, y], index) => { const [nextX, nextY] = points[(index + 1) % points.length]; return sum + x * nextY - nextX * y }, 0)
/** Always drawn clockwise, so patches in one path add up instead of cutting holes in each other. */
function patch(surface, runs) {
  const drawn = runs.map((run) => on(surface, run))
  return trace(area(drawn.flat()) < 0 ? drawn.toReversed().map((run) => run.toReversed()) : drawn)
}
const column = (across) => steps(4).map((down) => [across, down])

const wholeSail = (surface) => patch(surface, [steps(3).map((across) => [across, 0]), column(1), steps(6).map((across) => [1 - across, 1]), column(0).reverse()])
const TURNED = [[0.7, 0], [0.665, 0.2], [0.7, 0.45], [0.68, 0.66], [0.57, 0.84], [0.35, 1.04]]
const LEE = [[0.9, 0], [0.86, 0.25], [0.885, 0.55], [0.83, 0.8], [0.74, 1.04]]
const upTo = (edge) => [edge, [[1.2, 1.04], [1.2, 0]]]

/** Folds hang from the yard and reach in from the lower corners, long and thin. */
const HANGING = [[0.1, 0.035, 0.2], [0.24, 0.05, 0.34], [0.43, 0.04, 0.23], [0.57, 0.05, 0.42], [0.8, 0.03, 0.3]]
const hanging = ([across, width, length]) => [[[across - width, 0], [across - width * 0.35, length * 0.5], [across + width * 0.2, length]], [[across + width * 0.2, length], [across + width * 0.5, length * 0.45], [across + width, 0]]]
const CORNERS = [
  [[[0.98, 1.03], [0.8, 0.8], [0.74, 0.5]], [[0.74, 0.5], [0.75, 0.83], [0.86, 1.03]]],
  [[[0.02, 1.03], [0.13, 0.84], [0.2, 0.55]], [[0.2, 0.55], [0.17, 0.88], [0.12, 1.03]]],
  [[[0.12, 1.03], [0.4, 0.86], [0.8, 0.9], [0.98, 1.03]], [[0.98, 1.03], [0.5, 1.1], [0.12, 1.03]]]
]

function squareSail(name, shape, { seams, folds = HANGING, shadow = '', wordmark }) {
  const surface = canvas(shape)
  const soft = [...folds.map(hanging), ...CORNERS, upTo(TURNED)].map((runs) => patch(surface, runs)).join('')
  const deep = [upTo(LEE), hanging([0.71, 0.025, 0.5]), hanging([0.93, 0.03, 0.4])].map((runs) => patch(surface, runs)).join('') + shadow
  const tones = (paints) => `<use href="#ship-${name}-soft" fill="{${paints[0]}}"/><use href="#ship-${name}-deep" fill="{${paints[1]}}"/>`
  const stitches = steps(seams + 1).slice(1, -1).map((across) => trace([on(surface, column(across))], false)).join('') + trace([on(surface, steps(4).map((across) => [across, 0.17]))], false)
  const points = steps(seams * 2).slice(1, -1).map((across) => straight(on(surface, [[across, 0.17], [across - 0.004, 0.225]]), false)).join('')
  const letters = wordmark ? rule(wordmark.ink(surface), 'sail0/snow0/60', 4.2, ROUND + ' id="ship-ink"') + clipped('letters', '<use href="#ship-ink"/>', fill(EVERYWHERE, 'mark0') + tones(['mark0/mark1/50', 'mark1'])) + wordmark.moon(surface) : ''
  return `<defs><path id="ship-${name}-soft" d="${soft}"/><path id="ship-${name}-deep" d="${deep}"/></defs>` +
    clipped(name, `<path d="${wholeSail(surface)}"/>`, fill(EVERYWHERE, 'sail0') + tones(['sail0/sail1/48', 'sail1']) + rule(stitches + points, 'sail1/mast/22', 0.7, ' opacity="0.55"') + letters + rule(trace([on(surface, column(0))], false), 'sail0/snow0/70', 2.4)) +
    rule(trace([on(surface, steps(4).map((across) => [across, 1]))], false), 'sail0/snow0/50', 1.1, ROUND)
}

function yard({ head: [far, near] }, thick) {
  const [from, to] = [lerp(far, near, -0.045), lerp(far, near, 1.045)], middle = lerp(from, to, 0.5)
  const under = trace([[[from[0], from[1] - 0.8], [middle[0], middle[1] - thick * 0.62], [to[0], to[1] - 1.1]], [[to[0], to[1] + 1.1], [middle[0], middle[1] + thick * 0.62], [from[0], from[1] + 0.8]]])
  return fill(under, 'mast') + rule(trace([[[from[0], from[1] - 0.6], [middle[0], middle[1] - thick * 0.45], [to[0], to[1] - 0.8]]], false), 'ship0/gilt/35', 1.1, ROUND)
}

// ---- The wordmark ----

const HALF_STROKE = 10.6
const turnedBy = (angle, [x, y]) => [x + HALF_STROKE * Math.cos(angle), y + HALF_STROKE * Math.sin(angle)]

/** A round-ended stroke as an outline, so the sail can bend its thickness too. */
function stroked(points) {
  const heading = points.map((_, index) => {
    const before = points[Math.max(0, index - 1)], after = points[Math.min(points.length - 1, index + 1)]
    return Math.atan2(after[1] - before[1], after[0] - before[0])
  })
  const side = (turn) => points.map((point, index) => turnedBy(heading[index] + turn, point))
  const cap = (index, from) => steps(4).slice(1, -1).map((part) => turnedBy(heading[index] + from + part * Math.PI, points[index]))
  const last = points.length - 1
  const right = side(-Math.PI / 2), left = side(Math.PI / 2).reverse()
  return [...right, ...cap(last, -Math.PI / 2), ...left, ...cap(0, Math.PI / 2), right[0]]
}
const arc = (centerX, centerY, radius, from, to, count) => steps(count, from, to).map((degrees) => [centerX + radius * Math.cos(degrees * Math.PI / 180), centerY + radius * Math.sin(degrees * Math.PI / 180)])
const LETTERS = [
  stroked([[19, 19], [25, 31], [31, 42], [39, 52], [50, 58]]),
  stroked([[50, 58], [61, 52], [69, 42], [75, 31], [81, 19]]),
  stroked([[50, 59], [50, 71], [50, 83]]),
  arc(123, 59, 24 + HALF_STROKE, 0, 360, 12),
  arc(123, 59, 24 - HALF_STROKE, 360, 0, 8),
  stroked([[147, 35], [147, 59], [147, 83]]),
  stroked([[180, 35], [180, 59], [180, 83]]),
  stroked([[180, 62], [183, 49], [191, 39], [206, 35]]),
  stroked(arc(256.4, 59, 24, -46, -314, 9))
]

const placed = (surface) => ([x, y]) => surface(0.185 + 0.765 * ((x - 8) / 283) ** 0.93, 0.305 + (y - 8) / 86 * 0.47)
const WORDMARK = {
  ink: (surface) => LETTERS.map((points) => trace([points.map(placed(surface))])).join(''),
  moon: (surface) => { const [x, y] = placed(surface)([50.5, 22]); return `<g transform="translate(${rounded(x)} ${rounded(y)})">` + '<circle r="6.2" fill="{sail0/snow0/60}"/><circle r="4.9" fill="{gilt}"/><circle cx="1.3" cy="-1" r="3.7" fill="{mark1/mast/45}"/></g>' }
}

// ---- Hull ----

const STEM = [[0, -133], [0.25, -141], [0.6, -152], [1, -163], [1.5, -172]]
const CORNER = [[0, 145], [0.2, 140], [0.42, 136], [0.7, 138.5], [1, 142.5], [1.7, 151]]
const sheer = (length) => length < 0.42 ? -37 - 17 * ((0.42 - length) / 0.42) ** 2 : -37 - 29 * ((length - 0.42) / 0.58) ** 1.8
const CASTLE_HEIGHT = 54
const keel = (length) => 3 + 3.5 * Math.sin(Math.PI * length * 0.8)
/** The near side: length from stem (0) to stern (1), height from the water (0) to the sheer line (1) and on up the castles. */
const hull = (length, height) => [along(STEM, height) + (along(CORNER, height) - along(STEM, height)) * (length + 0.035 * Math.sin(Math.PI * length)), keel(length) + (sheer(length) - keel(length)) * Math.min(1, height) - Math.max(0, height - 1) * CASTLE_HEIGHT]
const strake = (height, from = 0, to = 1, count = 5) => steps(count, from, to).map((length) => [length, height])
const plank = (low, high, from = 0, to = 1, count = 5) => patch(hull, [strake(high, from, to, count), strake(low, to, from, count)])

const CASTLES = [[0, 0.235, 1.34], [0.6, 1, 1.32], [0.795, 1, 1.62]]
const SIDE = trace([[0, 0.3, 0.7, 1, 1.34].map((height) => hull(0, height)), on(hull, strake(1.34, 0, 0.235, 3)), on(hull, strake(1, 0.235, 0.6, 3)), on(hull, strake(1.32, 0.6, 0.795, 2)), on(hull, strake(1.62, 0.795, 1, 2)), [1.62, 1.3, 1, 0.7, 0.42, 0.2, 0].map((height) => hull(1, height)), on(hull, strake(0, 1, 0))])
const BUTTS = [[0.12, 0.13, 0.27], [0.35, 0.02, 0.13], [0.33, 0.27, 0.42], [0.52, 0.13, 0.27], [0.71, 0.27, 0.42], [0.86, 0.13, 0.27], [0.66, 0.02, 0.13], [0.09, 0.98, 1.14], [0.15, 1.14, 1.3], [0.7, 1, 1.14], [0.42, 0.88, 1], [0.27, 0.88, 1], [0.56, 0.88, 1]]
const PALE_PLANKS = [[0.13, 0.27, 0.12, 0.33], [0.27, 0.42, 0.33, 0.45], [0.02, 0.13, 0.35, 0.5], [1.14, 1.32, 0.03, 0.15], [0.88, 1, 0.27, 0.42], [1.14, 1.3, 0.62, 0.7]]

/** Windows stand upright, whatever the planks around them do; only their sills follow the sheer. */
function windows(places) {
  const box = ([length, height, wide, tall], left, right, top, bottom) => {
    const [x, y] = hull(length, height), slope = (hull(length + 0.02, height)[1] - hull(length - 0.02, height)[1]) / (hull(length + 0.02, height)[0] - hull(length - 0.02, height)[0])
    return straight([[left, top], [right, top], [right, bottom], [left, bottom]].map(([across, down]) => [x + across * wide, y + across * wide * slope + down * tall]))
  }
  const all = (...sides) => places.map((place) => box(place, ...sides)).join('')
  return fill(all(-1.3, 1.3, -1.3, 1.3), 'mast') + fill(all(-1.5, 1.45, -1.85, -1.25), 'gilt/ship0/30') + fill(all(-1, 1, -1, 1), 'window') + fill(all(0, 1, -1, 0), 'window/snow0/45') +
    fill(all(-0.11, 0.11, -1, 1) + all(-1, 1, -0.1, 0.1), 'mast')
}
const PORTS = [0.225, 0.33, 0.435, 0.54, 0.645, 0.75].map((length, index) => [length, 0.74, 3.5 + index * 0.13, 3.4 + index * 0.1])

/** Turned posts under a gilt handrail that keeps to the sheer. */
function rail(from, to, height, count) {
  const posts = steps(count, from, to).map((length) => { const [x, y] = hull(length, height); return `M${rounded(x)} ${rounded(y)}v-6.4` }).join('')
  const top = on(hull, strake(height, from, to, 3)).map(([x, y]) => [x, y - 6.6])
  return rule(posts, 'ship1/gilt/45', 1.1) + rule(trace([top], false), 'gilt', 1.7, ROUND)
}

/** Spare rope, coiled and hung along the rail. */
const coils = () => rule([0.3, 0.345, 0.5, 0.545].map((length) => { const [x, y] = hull(length, 1); return `M${rounded(x)} ${rounded(y - 6)}q-3 4-.6 7t2.8-1-1-6` }).join(''), 'sail1/gilt/45', 1.2)

function side() {
  const seams = [0.13, 0.27, 0.34, 0.95].map((height) => trace([on(hull, strake(height))], false)).join('') + [[1.14, 0, 0.235], [1.24, 0, 0.235], [1.14, 0.6, 1], [1.24, 0.6, 1], [1.42, 0.795, 1], [1.52, 0.795, 1]].map(([height, from, to]) => trace([on(hull, strake(height, from, to, 3))], false)).join('') +
    BUTTS.map(([length, low, high]) => straight(on(hull, [[length, low], [length, high]]), false)).join('')
  const mouldings = [0.88, 0.6].map((height) => trace([on(hull, strake(height))], false)).join('')
  const caps = CASTLES.map(([from, to, height]) => trace([on(hull, strake(height, from, to, 3))], false)).join('') + trace([on(hull, strake(1.01, 0.235, 0.6, 4))], false)
  return clipped('side', `<path d="${SIDE}"/>`, fill(EVERYWHERE, 'ship0') +
    fill(plank(0, 0.42), 'ship0/ship1/52') + fill(PALE_PLANKS.map(([low, high, from, to]) => plank(low, high, from, to, 2)).join(''), 'ship0/gilt/22', ' opacity="0.7"') +
    fill(plank(0.6, 0.88), 'band') + fill(plank(0.6, 0.88, 0, 0.16, 3), 'band/sail0/16') + fill(plank(0.6, 0.88, 0.8, 1, 3) + plank(0.6, 0.655), 'band/mast/38') +
    fill(plank(0.42, 0.52), 'ship1') + fill(plank(-0.2, 0.1), 'ship1/mast/50') +
    fill(patch(hull, [[[0.86, 0], [0.84, 0.3], [0.87, 0.58]], [[1.1, 0.58], [1.1, 0]]]) + patch(hull, [[[0.885, 0.88], [0.9, 1.2], [0.89, 1.7]], [[1.1, 1.7], [1.1, 0.88]]]) + plank(0.93, 1, 0, 1), 'ship1', ' opacity="0.5"') +
    rule(seams, 'ship1/mast/30', 0.7, ' opacity="0.7"') + rule(trace([on(hull, strake(0.56))], false), 'gilt/ship0/45', 1.2) + rule(mouldings, 'gilt', 1.7) + rule(trace([STEM.map(([height]) => hull(0.004, height))], false), 'gilt/ship0/35', 3)) +
    windows(PORTS) + windows([[0.65, 1.13, 3, 3.3], [0.705, 1.13, 3, 3.3], [0.76, 1.13, 3, 3.3]]) + rule(caps, 'gilt', 1.9, ROUND)
}

// ---- Stern ----

const FAR_CORNER = [[0, 151], [0.42, 169], [0.7, 174.5], [1, 175], [1.7, 171.5]]
/** The transom: across from the near corner (0) to the far one (1); farther away is nearer to eye level. */
const transom = (across, height) => {
  const [nearX, nearY] = hull(1, height), farX = along(FAR_CORNER, height), farY = -76 + (nearY + 76) * 0.88
  return lerp([nearX, nearY], [farX, farY], across)
}
const board = (low, high, from = 0, to = 1) => straight(on(transom, [[from, high], [to, high], [to, low], [from, low]]))

function stern() {
  const heights = [0.42, 0.7, 1, 1.35, 1.62]
  const plate = trace([heights.map((height) => transom(0, height)), on(transom, [[0, 1.62], [1, 1.62]]), heights.toReversed().map((height) => transom(1, height))])
  const counter = trace([[transom(0, 0.42), transom(1, 0.42)], [transom(1, 0.42), [163, -14], [151, 5]], [[151, 5], [130, 5]], [[130, 5], [130, -30]]])
  const panes = [[0.76, 0.95], [1.12, 1.36]].flatMap(([low, high]) => [[0.3, 0.47], [0.54, 0.71], [0.78, 0.94]].map(([from, to]) => board(low, high, from, to))).join('')
  const crown = 'M150-98C152-107 156-107 158-113Q162-118 166-112C168-106 171-105 172.5-96Z'
  return fill('M148-26L158-27 156 6 149 6Z', 'mast') + fill(counter, 'ship1/mast/35') + fill(crown, 'band/mast/30') + rule(crown, 'gilt', 1.5, ROUND) + fill(plate, 'ship1') + fill(board(0.42, 0.56) + board(1, 1.06), 'ship1/mast/45') + fill(board(0.6, 0.72), 'band/mast/45') +
    fill(panes, 'window') + rule(panes, 'gilt/ship1/35', 0.9) + rule([0.58, 0.73, 1, 1.07, 1.44].map((height) => straight(on(transom, [[0, height], [1, height]]), false)).join(''), 'gilt/ship1/20', 1.2) + rule(straight(on(transom, [[0, 1.62], [1, 1.62]]), false), 'gilt', 1.8) +
    fill('M160.5-110.5a4 4 0 1 0 4.5 4.5a3.5 3.5 0 0 1-4.5-4.5Z', 'gilt')
}

/** The gallery wraps the near corner: three lights under a swept roof, on carved corbels. */
function gallery() {
  const panes = [118.5, 128.3, 138.1].map((x, index) => `M${x} ${-73.5 - index * 1.1}v-14.5q4-3.5 7.8-.8v14.4Z`).join('')
  const bars = [122.4, 132.2, 142].map((x, index) => `M${x} ${-74 - index * 1.1}v-16`).join('') + 'M118.5-83L145.9-86.2'
  const roof = 'M112-91.5Q121-94 124-102L147-105.5Q148-98 154.5-96.5Z', sill = 'M113.5-73.5L151-78 149-69Q132-62 116.5-66Z'
  const corbels = [[118.5, -67.5], [129, -65.5], [140, -67.5]].map(([x, y]) => `M${x} ${y}h7.5q-.5 4.5-3.5 5.5l-1 3.5-1-3.5q-2-1.5-2-5.5Z`).join('')
  return fill(corbels, 'gilt/ship0/30') + fill('M115.5-71L115-93 150-97.5 150-75Z', 'ship0/ship1/30') + fill(roof, 'band') + fill('M138-104.2L147-105.5Q148-98 154.5-96.5L141-95Q140-99 138-104.2Z', 'band/mast/38') + fill(sill, 'band') + fill('M137-76.4L151-78 149-69Q143-66.6 137-65.5Z', 'band/mast/38') +
    fill(panes, 'window') + rule(panes, 'gilt', 1) + rule(bars, 'gilt/ship1/30', 0.6) + rule('M111.5-91.3Q132-92.5 155-96.6M113-73.3L151.5-78M116-65.8Q132-61.8 149.5-69M123-102.3L148-106', 'gilt', 1.7, ROUND)
}

const deckLantern = () => rule('M12-68L23-63V-59', 'mast', 1) + fill('M20.2-59.5h5.6l-.8 7.5h-4Z', 'mast') + fill('M21.2-58.5h3.6l-.6 5.5h-2.4Z', 'window')
const LANTERNS = [[153, -109, 1], [162, -120, 1.25], [171.5, -107, 0.95]]
const lanterns = () => LANTERNS.map(([x, y, size]) => `<g transform="translate(${x} ${y}) scale(${size})">` + rule('M0 9V0', 'mast', 1.5) + fill('M-2.6 0H2.6L4-9.5H-4Z', 'mast') + fill('M-1.6-1H1.6L2.9-8.7H-2.9Z', 'window') + fill('M-4.8-9Q-2-11-.8-14.5H.8Q2-11 4.8-9Z', 'gilt') + '</g>').join('')
const glows = () => `<radialGradient id="ship-glow"><stop stop-color="{window}" stop-opacity="0.55"/><stop offset="1" stop-color="{window}" stop-opacity="0"/></radialGradient><g fill="url(#ship-glow)" opacity="{lampS}"><circle cx="161" cy="-122" r="19"/><circle cx="132" cy="-82" r="22"/><circle cx="23" cy="-56" r="32"/></g>`

// ---- Bow ----

const SPRIT = [[-140, -60], [-250, -107]]
function bow() {
  const [heel, tip] = SPRIT
  return fill(straight([[heel[0], heel[1] - 4], [tip[0], tip[1] - 1.6], [tip[0], tip[1] + 1.4], [heel[0], heel[1] + 4.5]]), 'mast') + rule(straight([[heel[0], heel[1] - 3], [tip[0], tip[1] - 1]], false), 'ship0/gilt/35', 1.5) +
    `<circle cx="${tip[0]}" cy="${tip[1]}" r="2.8" fill="{gilt}"/>`
}
function beakhead() {
  const knee = 'M-136-8Q-146-38-160-50T-184-60Q-178-67-166-66L-154-69Z'
  return fill(knee, 'ship1') + rule('M-159-66.5Q-170-62-182-62M-151-46Q-164-53-180-60', 'gilt', 1.3, ROUND) +
    '<g transform="translate(-187 -72) scale(1.2)">' + fill('M3.5-10.5a10.5 10.5 0 1 0 9.5 14.5a9 9 0 0 1-9.5-14.5Z', 'gilt') + fill('M-2.5-7.5a10.5 10.5 0 0 0 3.5 16.2a13 13 0 0 1-3.5-16.2Z', 'gilt/snow0/45') + fill('M9.5-9.5l1.3 3.7 3.7 1.3-3.7 1.3-1.3 3.7-1.3-3.7-3.7-1.3 3.7-1.3Z', 'gilt/snow0/60') + '</g>'
}
/** Catted: it hangs from a beam that points straight at the viewer. */
function anchor() {
  const [x, y] = hull(0.13, 1.1)
  return `<g transform="translate(${rounded(x)} ${rounded(y)})">` + rule('M0 0V8', 'mast', 1.2) + fill('M-3-3L3-2.4V3.4L-3 2.8Z', 'mast') + '<circle cy=".2" r="1.3" fill="{gilt/ship0/30}"/>' + '<g transform="translate(0 3) rotate(6)">' + rule('M0 8V27M-5.5 11.5H5.5M-9.5 19.5q1.5 8 9.5 8.5 8-.5 9.5-8.5', 'mast', 2.3, ROUND) + fill('M-12.5 21L-9.7 15-5.8 20ZM12.5 21L9.7 15 5.8 20Z', 'mast') + '<circle cy="6" r="2.1" fill="none" stroke="{mast}" stroke-width="1.3"/>' + rule('M-.7 9V25', 'sail1', 0.6) + '</g></g>'
}

// ---- Rigging ----

const MASTS = [[-96, -50, -232], [10, -30, -286], [101, -60, -224]]
const masts = () => MASTS.map(([x, foot, top]) => fill(`M${x - 3} ${foot}L${x + 1} ${top}h2.2L${x + 5} ${foot}Z`, 'mast') + rule(`M${x - 2} ${foot}L${x + 1.5} ${top}`, 'ship0/gilt/20', 1.3)).join('')

/** Shrouds run from the side of the hull up to the masthead, with ratlines tied across them. */
function shrouds([headX, headY], from, to, height, count, spacing) {
  const feet = steps(count, from, to).map((length) => hull(length, height)), first = feet[0], last = feet[count]
  const ropes = feet.map((foot) => straight([foot, [headX, headY]], false)).join('')
  const rungs = steps(Math.floor((first[1] - headY) / spacing)).slice(1, -4).map((amount) => straight([lerp(first, [headX, headY], amount), lerp(last, [headX, headY], amount)], false)).join('')
  const eyes = feet.map(([x, y]) => `<circle cx="${rounded(x)}" cy="${rounded(y)}" r="1.2"/>`).join('')
  return rule(ropes, 'mast', 0.9) + rule(rungs, 'mast', 0.6) + `<g fill="{mast}">${eyes}</g>` + rule(straight(on(hull, [[from - 0.012, height - 0.04], [to + 0.012, height - 0.04]]), false), 'ship1/gilt/30', 2)
}

const STAYS = 'M12-272L-94-222M-94-226L-250-107M12-262L101-214M101-222L150-136M-244-105L-140-11M-206-89L-140-11'
const TACKLE = 'M-94-226L-134-203M-94-226L-64-208M12-272L-50-236M12-272L62-243M101-222L70-203M101-222L130-206'

const JIBS = [
  { head: [-97, -218], tack: [-243, -108], clew: [-152, -104], belly: 13 },
  { head: [-98, -190], tack: [-207, -91], clew: [-138, -80], belly: 11 }
]
function jib({ head, tack, clew, belly }, order) {
  const between = (from, to, push, sag = 0) => steps(4).map((amount) => { const [x, y] = lerp(from, to, amount), swell = Math.sin(Math.PI * amount); return [x - swell * push, y + swell * sag] })
  const luff = between(tack, head, 1), leech = between(head, clew, belly), whole = trace([luff, leech, between(clew, tack, 0, 6)])
  const fold = (foot, push) => trace([between(head, lerp(tack, clew, foot), push, 0), [lerp(tack, clew, foot), [clew[0], clew[1] + 12]], [[clew[0] + 30, clew[1]], [head[0] + 30, head[1]]]])
  const seam = (amount) => trace([[lerp(tack, head, amount), lerp(lerp(tack, head, amount), lerp(clew, head, amount), 0.5).map((value) => value + 2.5), lerp(clew, head, amount)]], false)
  return clipped('jib' + order, `<path d="${whole}"/>`, fill(EVERYWHERE, 'sail0') + fill(fold(0.5, 4), 'sail0/sail1/48') + fill(fold(0.8, 9), 'sail1') +
    rule([0.3, 0.55, 0.78].map(seam).join(''), 'sail1/mast/22', 0.7, ' opacity="0.55"')) + rule(trace([luff], false), 'sail0/snow0/60', 1.4)
}

function spanker() {
  const whole = 'M104-168L143-193C144-172 150-150 149-133Q128-126 103-102C98-124 99-146 104-168Z'
  return clipped('spanker', `<path d="${whole}"/>`, fill(EVERYWHERE, 'sail0/sail1/40') + fill('M94-200H128Q116-150 126-100H94Z', 'sail1') + fill('M139-200Q130-160 146-110H190V-210Z', 'sail1', ' opacity="0.65"') + rule('M122-182Q112-140 122-104M134-190Q126-146 137-110M98-150Q125-160 160-154', 'sail1/mast/22', 0.7, ' opacity="0.55"')) +
    rule('M101-166L147-196M100-100L155-136', 'mast', 2.2, ROUND)
}

const BLACK_FLAG = 'M10-284c-8-3-14 1-22-1s-12-3-18-1v19c6-2 11-1 18 1s14-2 22 1Z'
const flags = () => fill(BLACK_FLAG, 'mast') + fill('M-2-284.6c-4 .6-6 .2-10-.4v19c4 .6 6 .8 10 .4Z', 'mast/band/30') + rule(BLACK_FLAG, 'gilt', 1.1) + rule('M-14.5-280.5l4.5 5 4.5-5.2M-10-275.5v5', 'band/sail0/45', 2.3, ROUND) + '<circle cx="-9.8" cy="-280.3" r="1.5" fill="{gilt}"/><circle cx="12" cy="-286.5" r="2" fill="{gilt}"/>' +
  fill('M-94-234c-12-5-20 3-32-1s-18-1-30 3l9 1-7 5c12-5 18-5 28-2s20-4 32 0Z', 'band') + fill('M-104-235.5c-5 .6-9 1.5-14 .5l1 6c5 1.5 9 .5 13-.8Z', 'band/mast/38') +
  fill('M102-226c-9-4-14 2-22 0s-12 0-19 3l6 .6-4 3.4c8-3 12-3 18-1.5s14-2.5 21 .5Z', 'band')

const nest = () => fill('M1-251H24L21-240H4Z', 'ship1') + fill('M1-251H11L10.5-240H4Z', 'ship0') + rule('M0-251.5H25', 'gilt', 1.8, ROUND) + rule('M3.5-244.5H22', 'mast', 1)

/** The crew, thirteen units tall, feet at the origin. */
const POSES = {
  lookout: 'M-2 0L-1.5-5-2-9.5-6.5-11.5-6-12.8-1-11.5 1-11.3 2.3-9 2-5 2.6 0H.8L.2-4.5-.4 0Z',
  helmsman: 'M-2 0L-1.6-5-2.2-9-5.5-7.5-5.8-8.8-1.5-11.5 1-11.3 2.3-9 1.9-5 2.6 0H.8L.2-4.5-.4 0Z',
  waving: 'M-2 0L-1.5-5-2-9-4.5-15-3.3-15.5-.8-11.5 1-11.3 3.3-8.5 2.3-6 2 -5 2.6 0H.8L.2-4.5-.4 0Z',
  climber: 'M-1.5 0L-2.5-3.5-.5-6-2.2-9.5-4.5-14-3.3-14.5-.5-11 1.5-10.5 3.5-14.5 4.6-14 3-9.3 2.2-5.5 3.2-2 2 0 1.5-2.5.5-4-.8-3Z'
}
const sailor = (pose, x, y, hat) => `<g transform="translate(${rounded(x)} ${rounded(y)})">` + fill(POSES[pose], 'mast') + '<circle cx="-.2" cy="-13.3" r="1.9" fill="{mast}"/>' + (hat ? fill('M-4-14.2Q-.2-18.5 3.8-14.2Z', 'mast') : rule('M-2-13.9H1.7', 'cabin', 1.2)) + '</g>'
const crew = () => sailor('lookout', ...hull(0.1, 1.34), true) + sailor('helmsman', ...hull(0.7, 1.32), false) + sailor('waving', ...hull(0.46, 1), false) + sailor('climber', -65, -50, false)
const wheel = () => { const [x, y] = hull(0.675, 1.32); return `<circle cx="${rounded(x)}" cy="${rounded(y - 6)}" r="3.6" fill="none" stroke="{mast}" stroke-width="1"/>` + rule(`M${rounded(x)} ${rounded(y)}v-11M${rounded(x - 5)} ${rounded(y - 6)}h10`, 'mast', 0.8) }

const SAILS = {
  mizzen: { head: [[70, -205], [132, -210]], foot: [[62, -168], [138, -172]], belly: 8, roach: 6 },
  topgallant: { head: [[-50, -234], [64, -243]], foot: [[-66, -182], [84, -190]], belly: 11, roach: 10 },
  main: { head: [[-66, -170], [86, -181]], foot: [[-78, -66], [94, -66]], belly: 17, roach: 12 },
  foretop: { head: [[-134, -202], [-64, -208]], foot: [[-144, -157], [-57, -163]], belly: 9, roach: 8 },
  fore: { head: [[-150, -147], [-54, -154]], foot: [[-143, -80], [-52, -74]], belly: 12, roach: 9 }
}

export function draw() {
  const onMain = canvas(SAILS.main), onTop = canvas(SAILS.topgallant), onFore = canvas(SAILS.fore)
  const foreShadow = patch(onMain, [[[-0.1, 0.1], [0.03, 0.15], [0.105, 0.36], [0.115, 0.6], [0.16, 0.95]], [[0.16, 0.95], [-0.1, 0.95]]])
  const topShadow = patch(onTop, [[[-0.1, 0.34], [0.05, 0.5], [0.1, 0.75], [0.17, 1.04]], [[0.17, 1.04], [-0.1, 1.04]]])
  const jibShadow = patch(onFore, [[[-0.1, 0], [0.2, 0], [0.13, 0.5], [0.2, 1.05]], [[0.2, 1.05], [-0.1, 1.05]]])
  return '<g id="ship">' + rule(STAYS, 'mast', 0.9) + stern() + masts() + rule(TACKLE, 'mast', 0.7) +
    shrouds([-92, -152], 0.245, 0.335, 1.02, 3, 7) + shrouds([14, -178], 0.555, 0.665, 1.02, 3, 7) + shrouds([103, -170], 0.83, 0.9, 1.62, 2, 7) +
    spanker() + squareSail('mizzen', SAILS.mizzen, { seams: 3, folds: HANGING.slice(2) }) + yard(SAILS.mizzen, 3.2) +
    squareSail('topgallant', SAILS.topgallant, { seams: 4, shadow: topShadow }) + yard(SAILS.topgallant, 4) + nest() + sailor('lookout', 17, -249, true) +
    squareSail('main', SAILS.main, { seams: 5, shadow: foreShadow, wordmark: WORDMARK }) + yard(SAILS.main, 5.2) +
    squareSail('foretop', SAILS.foretop, { seams: 3, folds: HANGING.slice(1, 4) }) + yard(SAILS.foretop, 3.6) + squareSail('fore', SAILS.fore, { seams: 4, shadow: jibShadow }) + yard(SAILS.fore, 4.4) +
    bow() + JIBS.map(jib).join('') + wheel() + crew() + deckLantern() + rail(0.01, 0.225, 1.34, 7) + rail(0.25, 0.59, 1, 10) + rail(0.61, 0.785, 1.32, 6) + rail(0.805, 0.985, 1.62, 6) +
    beakhead() + side() + coils() + anchor() + gallery() + lanterns() + flags() + glows() + '</g>'
}
