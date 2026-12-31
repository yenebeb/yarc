// The YARC ship, sailing to the left: origin on the waterline amidships, the wind behind her.
import { angular, fill, lerp, line, rounded, stop } from './draw.mjs'

const steps = (count, from = 0, to = 1) => Array.from({ length: count + 1 }, (_step, index) => from + (to - from) * index / count)

const moved = ([x, y], [right, down], amount) => [x + right * amount, y + down * amount]

/** One relative path out of smooth runs that meet in corners. */
function trace(runs, end = 'z') {
  let pen = runs[0][0].map(rounded), path = 'M' + pen.join(' ')
  const step = (point) => point.map((value, axis) => rounded(value - pen[axis])).join(' ')
  for (const run of runs) for (let index = 0; index < run.length - 1; index++) {
    const from = run[index], to = run[index + 1], before = run[index - 1] ?? from, after = run[index + 2] ?? to
    const third = Math.hypot(to[0] - from[0], to[1] - from[1]) / 3
    const heading = (start, end) => start.map((value, axis) => (end[axis] - value) / Math.hypot(end[0] - start[0], end[1] - start[1]) * third)
    const leaving = moved(from, heading(before, to), 1), arriving = moved(to, heading(from, after), -1)
    path += 'c' + [leaving, arriving, to].map(step).join(' ')
    pen = to.map(rounded)
  }
  return (path + end).replaceAll(' -', '-')
}

/** A square sail as a surface: across from its left edge (0) to its right (1), down from the yard (0) to the foot (1). */
const billow = ({ head, foot, belly, roach }) => (across, down) => {
  const [x, y] = lerp(lerp(...head, across), lerp(...foot, across), down), full = Math.sin(Math.PI * across)
  return [x - belly * (0.55 + 0.45 * full) * Math.sin(Math.PI * down * 0.88), y - roach * full * down ** 1.4]
}
const patch = (surface, runs) => trace(runs.map((run) => run.map((point) => surface(...point))))
const HEM = steps(4).map((down) => [1, down])
const WHOLE = [steps(2).map((across) => [across, 0]), HEM, steps(4, 1, 0).map((across) => [across, 1]), steps(4, 1, 0).map((down) => [0, down])]
const SHADED = [[[0.74, 0], [1, 0]], HEM, steps(3, 1, 0.25).map((across) => [across, 1]), [[0.25, 1], [0.56, 0.8], [0.72, 0.45], [0.74, 0]]]

const shade = (outline) => fill('mark', outline, ' opacity="0.2"')

function squareSail(shape, painted = () => '') {
  const surface = billow(shape), [left, right] = shape.head
  const yard = [lerp(left, right, -0.05), lerp(left, right, 1.05)].map((end) => end.map(rounded).join(' ')).join('L')
  return fill('sail', patch(surface, WHOLE)) + painted(surface) + shade(patch(surface, SHADED)) + line('mast', 3, 'M' + yard)
}

const arc = (x, y, radius, from, to, count) => steps(count, from, to).map((angle) => [x + radius * Math.cos(angle * Math.PI), y + radius * Math.sin(angle * Math.PI)])
const LETTERS = [
  [[19, 19], [31, 42], [50, 58], [69, 42], [81, 19]],
  [[50, 58], [50, 83]],
  arc(123, 59, 24, 0, 2, 12),
  [[147, 35], [147, 83]],
  [[180, 35], [180, 83]],
  [[183, 55], [191, 42], [207, 36]],
  arc(256, 59, 24, -0.25, -1.75, 9)
]
/** The strokes of the word follow the sail, so that it looks painted on. */
const wordmark = (surface) => line('mark', 7.4, LETTERS.map((points) => trace([points.map(([x, y]) => surface(0.095 + x / 290 * 0.84, 0.3 + y / 86 * 0.36))], '')).join(''))

const MASTS = [[-88, -202], [8, -256], [98, -188]]
const masts = () => fill('mast', MASTS.map(([x, top]) => angular([[x - 3, -36], [x - 1.2, top], [x + 1.2, top], [x + 3, -36]])).join(''))

const JIB = 'M-220-97Q-162-136-122-177Q-144-130-150-84Q-186-82-220-97Z'
const SPANKER = 'M100-166L142-185Q131-145 146-108Q122-112 100-94Q90-132 100-166Z'
const SPANKER_SHADE = 'M128-178.7L142-185Q131-145 146-108Q134-110 122-106Q132-140 128-178.7Z'

const SAILS = {
  foretop: { head: [[-114, -189], [-57, -189]], foot: [[-121, -145], [-50, -145]], belly: 9, roach: 8 },
  fore: { head: [[-123, -136], [-49, -136]], foot: [[-128, -67], [-45, -67]], belly: 11, roach: 11 },
  maintop: { head: [[-34, -240], [50, -240]], foot: [[-44, -181], [60, -181]], belly: 11, roach: 10 },
  main: { head: [[-54, -171], [70, -171]], foot: [[-61, -61], [77, -61]], belly: 16, roach: 15 }
}

const HULL = 'M-164-68Q-96-44-14-42Q46-41 86-49Q92-68 104-70Q132-74 158-88Q157-36 134 5H-116Q-128-38-164-68Z'
const BAND = 'M-164-59Q-96-34-14-32Q80-32 164-60V-44Q80-17-14-17Q-96-18-164-44Z'
const hull = () => `<clipPath id="ship-hull"><path d="${HULL}"/></clipPath><g clip-path="url(#ship-hull)">` + fill('ship0', HULL) + fill('ship1', 'M-164-24Q-20 4 164-26V9H-164Z', ' opacity="0.6"') + fill('band', BAND) + '</g>' +
  line('gilt', 2.4, 'M-164-68Q-96-44-14-42Q46-41 86-49Q92-68 104-70Q132-74 158-88')

const arched = (x, y, width, height) => `M${x} ${y}v${-height}q${width / 2}-${width / 2} ${width} 0v${height}Z`
const WINDOWS = arched(110, -55, 9, 7) + arched(127, -59, 9, 7) + [-74, -34, 6, 46].map((x) => arched(x, rounded(-21 - (x + 14) ** 2 / 800), 6, 5)).join('')
const windows = () => fill('gilt', WINDOWS) + fill('window', WINDOWS, ' opacity="{lit}"')

const GLOW = `<radialGradient id="ship-glow">${stop(0, '#ffcf73', 0.5)}${stop(0.45, '#ffcf73', 0.14)}${stop(1, '#ffcf73', 0)}</radialGradient>`
const PANE = 'M147-103H153L152-93H148Z'
const lantern = () => line('mast', 2, 'M150-84V-91') + fill('mast', 'M144-104Q150-112 156-104L154-91H146Z') + fill('gilt', PANE) + fill('window', PANE, ' opacity="{lampS}"') +
  '<circle cx="150" cy="-98" r="30" fill="url(#ship-glow)" opacity="{lampS}"/>'

const FLAG = 'M8-273Q-5-277-17-272T-42-271V-257Q-29-254-17-257T8-256Z'

export const draw = () => GLOW + line('mast', 1.2, 'M-232-104L-88-202L8-254') + masts() + line('mast', 5, 'M-140-60L-232-104') +
  fill('sail', SPANKER) + shade(SPANKER_SHADE) + line('mast', 2.6, 'M97-164.5L147-187.5') +
  Object.entries(SAILS).map(([name, shape]) => squareSail(shape, name === 'main' ? wordmark : undefined)).join('') +
  fill('sail', JIB) + fill('band', FLAG) + line('mast', 2.4, 'M8-250V-274') + hull() + windows() + lantern()
