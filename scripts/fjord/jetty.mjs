import { lerp, n1, P, seeded } from './draw.mjs'
import { brokenReflection, facets, fill, placed, stroke, tongue } from './strokes.mjs'

const BACK = [[1222, 803], [1590, 741]]
const FRONT = [[1252, 838], [1690, 886]]
const deckAt = (out, across) => lerp(lerp(...BACK, out), lerp(...FRONT, out), across)
const down = ([x, y], drop) => [x, y + drop]

const PLANK_WIDTHS = [15, 17, 14, 18, 17, 20, 16, 21, 22, 19, 24, 21, 26, 25, 23, 28, 27, 30]
const PLANK_TONES = ['deck', 'deck/lip/22', 'deck/plank/14', 'deck', 'deck/plank/26', 'deck/lip/12', 'deck', 'deck/plank/18', 'deck/lip/26', 'deck/plank/8', 'deck', 'deck/plank/30', 'deck/lip/16', 'deck/plank/12', 'deck', 'deck/lip/20', 'deck/plank/20', 'deck']
const PLANK_ENDS = [0, 0.02, -0.01, 0.03, 0, 0.015, -0.02, 0.02, 0, 0.03, 0.01, -0.015, 0.02, 0, 0.025, -0.01, 0.02, 0]

function planks() {
  const whole = PLANK_WIDTHS.reduce((sum, width) => sum + width, 0)
  let reached = 0
  return PLANK_WIDTHS.map((width, index) => {
    const from = reached / whole + 0.0018, to = (reached += width) / whole - 0.0018, end = 1 + PLANK_ENDS[index]
    return { from, to, end, tone: PLANK_TONES[index], thickness: 6 + 5 * from }
  })
}

function deck() {
  const boards = planks(), tones = new Map()
  for (const { from, to, end, tone } of boards) tones.set(tone, [...(tones.get(tone) ?? []), [deckAt(from, 0), deckAt(to, 0), deckAt(to, end), deckAt(from, end)]])
  const grain = boards.filter((_board, index) => index % 3 !== 1).map(({ from, to }, index) => {
    const middle = from + (to - from) * (0.3 + 0.4 * (index % 2)), start = 0.18 + 0.13 * (index % 4)
    return 'M' + P([deckAt(middle, start), deckAt(middle + 0.002, start + 0.34)])
  }).join('')
  const nails = boards.flatMap(({ from, to }) => [0.1, 0.9].flatMap((across) => [0.28, 0.72].map((share) => deckAt(from + (to - from) * share, across)))).map(([x, y]) => `M${n1(x)} ${n1(y)}h.1`).join('')
  const under = [deckAt(0, 0), deckAt(1, 0), down(deckAt(1, 1), 11), down(deckAt(0, 1), 6)]
  return facets('plank/post/35', [under]) +
    [...tones].map(([tone, shapes]) => facets(tone, shapes)).join('') +
    stroke('plank', 0.9, grain, 0.4) + stroke('plank/post/40', 2, nails, 0.75) +
    facets('lip', boards.map(({ from, to, end, thickness }) => [deckAt(from, end), deckAt(to, end), down(deckAt(to, end), thickness), down(deckAt(from, end), thickness)])) +
    facets('lip/sail0/25', [[deckAt(0, 0), deckAt(0, 1), down(deckAt(0, 1), 6), down(deckAt(0, 0), 5)]])
}

function kerb() {
  const inside = [deckAt(0.1, 0.03), deckAt(1, 0.035)], outside = [deckAt(0.1, 0), deckAt(1, 0)]
  return facets('plank', [[inside[0], inside[1], down(inside[1], 5), down(inside[0], 4)]], 0.6) +
    facets('deck/plank/55', [[down(outside[0], -3), down(outside[1], -5), inside[1], inside[0]]]) +
    facets('lip', [[down(outside[0], -5), down(outside[1], -8), down(outside[1], -4), down(outside[0], -2.5)]])
}

function beam() {
  const from = down(deckAt(0, 1), 6), to = down(deckAt(1, 1), 11)
  const strip = (above, below) => [down(from, above * 0.62), down(to, above), down(to, below), down(from, below * 0.62)]
  return facets('side/postHi/45', [[down(deckAt(0, 0), 5), from, down(from, 20), down(deckAt(0, 0), 20)]]) +
    facets('side', [strip(0, 36)]) + facets('post', [strip(0, 9), strip(31, 36)]) +
    facets('side/postHi/40', [strip(9, 12)])
}

/** A pile: dark with a lit left side, a worn light top, and rope around its neck. */
function pile(x, top, foot, width, { lashed = 0, wet = 0 } = {}) {
  const left = x - width / 2, right = x + width / 2, rise = width * 0.17
  const body = (from, to) => `M${n1(left + width * from)} ${top}V${foot}H${n1(left + width * to)}V${top}Z`
  let drawing = fill('post', `M${n1(left)} ${top}V${foot}Q${x} ${n1(foot + rise * 1.6)} ${n1(right)} ${foot}V${top}Z`) +
    fill('post/postHi/60', body(0.05, 0.42)) + fill('postHi/lip/30', body(0.06, 0.17))
  if (wet) drawing += fill('post/deep/50', `M${n1(left)} ${foot - wet}L${n1(right)} ${foot - wet + 3}V${foot}Q${x} ${n1(foot + rise * 1.6)} ${n1(left)} ${foot}Z`, 0.8)
  drawing += `<ellipse cx="${x}" cy="${top}" rx="${n1(width / 2)}" ry="${n1(rise)}" fill="{deck/plank/30}"/><ellipse cx="${n1(x - width * 0.04)}" cy="${n1(top - rise * 0.2)}" rx="${n1(width * 0.4)}" ry="${n1(rise * 0.7)}" fill="{lip}"/>`
  const turns = Array.from({ length: lashed }, (_turn, index) => top + width * 0.55 + index * width * 0.13)
  if (lashed) {
    const wound = turns.map((height) => `M${n1(left - 0.6)} ${n1(height)}Q${x} ${n1(height + rise * 1.7)} ${n1(right + 0.6)} ${n1(height - 1)}`).join('')
    drawing += stroke('plank/post/50', n1(width * 0.15), wound) + stroke('lip/plank/45', n1(width * 0.085), wound)
  }
  return drawing
}

const foam = (x, y, width) => stroke('rip0', 1.6, `M${n1(x - width * 0.95)} ${y - 1}Q${n1(x - width * 0.3)} ${n1(y + width * 0.34)} ${n1(x + width * 0.75)} ${n1(y + width * 0.12)}`, 0.7) +
  stroke('rip0', 1.1, `M${n1(x - width * 1.5)} ${n1(y + 4)}h${n1(width * 0.7)}M${n1(x + width * 0.5)} ${n1(y + width * 0.42)}h${n1(width * 0.9)}`, 0.45)

const FEET = [[1274, 893, 17], [1446, 932, 26], [1553, 962, 36]]

function shade() {
  const random = seeded(58)
  const water = 'M1252 880L1586 924V992H1440L1492 981 1404 972 1462 962 1352 949 1402 940 1296 926 1340 917 1238 903 1276 895 1232 888Z'
  const tongues = tongue(1196, 899, 58, 3) + tongue(1262, 934, 60, 3.4) + tongue(1310, 957, 74, 4) + tongue(1356, 981, 88, 4)
  return fill('deep', water + tongues, 0.42) + fill('deep/post/30', 'M1252 866L1586 904V950L1553 946 1500 943 1446 931 1398 928 1350 916 1310 911 1274 896 1258 890Z', 0.72) +
    fill('deep', FEET.map(([x, y, width]) => brokenReflection(x, y, width, width * 2.6, random)).join(''), 0.55)
}

const braces = () => stroke('post', 7, 'M1286 868L1432 924M1462 884L1534 944') + stroke('side/postHi/35', 2, 'M1286 865.5L1432 921.5M1462 881.5L1534 941.5')

function ladder() {
  const rungs = [874, 889, 904, 918]
  return stroke('post', 4.4, `M1337 836V926M1360 839V929`) + stroke('postHi/lip/25', 1.4, 'M1336 836V922M1359 839V925') +
    stroke('post', 4.2, rungs.map((y) => `M1337 ${y}L1360 ${y + 3}`).join('')) + stroke('postHi/lip/45', 1.5, rungs.map((y) => `M1338 ${y - 1}L1359 ${y + 2}`).join('')) +
    stroke('rip0', 1.4, 'M1328 927q10 4 20 1M1352 931q8 3 18 0', 0.6)
}

const mooring = () => stroke('post', 2.6, 'M1262 868a4.5 4.5 0 1 0 5 1') +
  stroke('plank/post/40', 2.8, 'M1262 877Q1244 900 1206 906') + stroke('lip/plank/35', 1.5, 'M1262 877Q1244 900 1206 906') +
  stroke('rip0', 1.2, 'M1196 907h18M1202 911h7', 0.6)

const lantern = () => placed(1404, 820, 1,
  fill('post', 'M-26 2Q-8-3 14 1Q4 6-10 5Z', 0.45) +
  stroke('post', 2.4, 'M-9-27Q-11-50 0-49T9-27') +
  fill('post', 'M-12-27L-5-35H5L12-27H8.5V-7L13-1V2H-13V-1L-8.5-7V-27ZM-3-38H3V-34H-3Z') +
  fill('glass', 'M-6-25H6V-8H-6Z') + fill('sail0', 'M-6-25H0L-6-14Z', 0.4) +
  fill('sunC', 'M0-22Q4-15 2.5-10H-2.5Q-4-15 0-22Z', '{lampS}') +
  stroke('lip', 1.6, 'M-11-27H11M-9-5H9M-4-34.5H4'))

const coil = () => placed(1498, 846, 1,
  fill('post', 'M-24 5Q2-4 32 4Q14 13-14 11Z', 0.4) +
  stroke('plank/post/35', 15, 'M-13 1Q0 7 13 1') + stroke('plank/post/35', 11, 'M-15-1a15 5.5 0 1 0 30 0a15 5.5 0 1 0-30 0') +
  stroke('lip/plank/30', 3, 'M-17 3.5Q0 14 17 3.5M-17.5-1Q0 9.5 17.5-1M-15-4.5a15 5 0 1 0 30 0a15 5 0 1 0-30 0') +
  stroke('lip/plank/55', 2.2, 'M-9-4a9 2.6 0 1 0 18 0a9 2.6 0 1 0-18 0') +
  stroke('plank/post/35', 4, 'M18 2Q30 8 38-4') + stroke('lip/plank/30', 2.6, 'M18 2Q30 8 38-4'))

const float = (x, y, size) => `<circle cx="${x}" cy="${y}" r="${size}" fill="{water1/tree1/30}"/>` +
  fill('water1/trim/45', `M${x - size} ${y}a${size} ${size} 0 0 1 ${size} ${-size}q${n1(size * 0.3)} ${n1(size * 1.1)} ${-size} ${size}Z`) +
  stroke('lip/plank/40', 1.2, `M${x - size} ${y + 1}q${size} ${n1(size * 0.8)} ${size * 2}-2M${x} ${y - size}q${n1(-size * 0.7)} ${size} 0 ${size * 2}M${x} ${y - size}q${size} ${size} ${n1(size * 0.4)} ${n1(size * 1.8)}`)

function crate() {
  const slats = 'M-20-24L15-21V-14L-20-16.5ZM-20-14L15-11.5V-4.5L-20-6.5ZM-20-4L15-2V5L-20 3.5Z'
  return placed(1508, 806, 1,
    fill('post', 'M-20 3L16 6 34 0 40-1 28 10-6 9Z', 0.4) +
    fill('post/plank/40', 'M-20-24L-6-29 27-26 15-21ZM-20-24L15-21V6L-20 3Z') + float(-6, -30, 9.5) + float(12, -29, 7.5) +
    fill('post/plank/40', 'M-20-24L15-21V6L-20 3Z') + fill('post', 'M15-21L27-26V0L15 6Z') +
    fill('deck/lip/20', slats) + fill('plank', 'M15-21L27-26V-19.5L15-14ZM15-11.5L27-17V-10.5L15-4.5ZM15-2L27-8V-1.5L15 5Z') +
    fill('lip', 'M-20-24H-15.5V4L-20 3.5ZM11-21.3L15-21V6L11 5.5Z') + stroke('lip', 1.5, 'M-20-24.5L15-21.5'))
}

const rod = () => fill('post', 'M1462 838Q1474 834 1492 838 1478 842 1462 838Z', 0.35) + fill('lip/plank/45', 'M1467 838L1470.2 839 1524 655 1523.2 654.7Z') + stroke('post', 2.4, 'M1488.5 770l.4-1.4M1503 720l.4-1.4') +
  stroke('plank/post/45', 4.6, 'M1469 837L1479 807') + stroke('lip/plank/25', 1.8, 'M1468.5 835.5L1478 807.5') +
  `<circle cx="1484" cy="809" r="4.2" fill="{post}"/><circle cx="1483.4" cy="808.4" r="1.8" fill="{lip}"/>` +
  stroke('rip0', 0.7, 'M1523.7 655Q1519 720 1485 806', 0.6)

const thermos = () => placed(1362, 833, 1,
  fill('post', 'M-6 1Q8-3 26 1Q14 5 0 4Z', 0.4) +
  fill('tree1/trim/22', 'M-5-22H5V1Q0 3.5-5 1Z') + fill('tree1', 'M1.5-22H5V1L1.5 2.2Z') + fill('trim', 'M-5-15H5V-12H-5Z') + fill('trim/side/35', 'M-4-28H4V-22H-4Z') + fill('trim', 'M-4-28H0V-22H-4Z') +
  fill('trim', 'M10-7H19V1Q14.5 3 10 1Z') + fill('trim/side/35', 'M15.5-7H19V1L15.5 2Z') + stroke('trim', 1.5, 'M19-5q4 1 0 4.5') + fill('plank/post/40', 'M10-7a4.5 1.4 0 1 0 9 0a4.5 1.4 0 1 0-9 0Z'))

const gull = () => placed(1372, 746, 1,
  stroke('beak', 1.5, 'M-1 0V-7M3 0V-7') +
  fill('trim', 'M22-14L10-12Q5-13 1-13Q-4-13-5-18Q-7-26-13-24Q-19-22-17-15Q-14-6-5-4.5Q5-2 11-8Z') + fill('trim/side/30', 'M-15.5-11Q-12-6-5-4.5Q5-2 11-8Q0-6-7-9Z') +
  fill('wall0', 'M24-15L6-14.5Q0-14-4-10.5Q3-6.5 11-9Z') + fill('post', 'M26-15.5L14-14 16-11Z') +
  fill('beak', 'M-17-20.5L-25-17-16.5-16.5Z') + `<circle cx="-13.5" cy="-20" r="1.3" fill="{post}"/>`)

/** The sides that face the lantern, once it burns. */
const lampLight = () => fill('window/plank/25', 'M1378.5 757H1380.5V779L1378.5 779.5ZM1365.5 811H1367V834L1365.5 834.5ZM1379.5 826.5H1381V833.5L1379.5 834.2ZM1488 790L1489.8 789.9V808.5H1488Z', '{lampS}')
const lampOnPile = () => fill('window/plank/25', 'M1433 832H1434.8V862H1433Z', '{lampS}')

const lampGlow = () => `<ellipse cx="1404" cy="826" rx="118" ry="38" fill="url(#near-lamp)" opacity="{lampS}" clip-path="url(#near-deck)"/><circle cx="1404" cy="802" r="74" fill="url(#near-lamp)" opacity="{lampS}"/>`

const DEFS = `<defs><radialGradient id="near-lamp"><stop offset="0" stop-color="#ffce62" stop-opacity="0.9"/><stop offset="0.35" stop-color="#ffce62" stop-opacity="0.45"/><stop offset="1" stop-color="#ffce62" stop-opacity="0"/></radialGradient>` +
  `<clipPath id="near-deck"><path d="M1222 803L1590 741 1690 897 1252 844Z"/></clipPath></defs>`

export function jetty() {
  const [tipFoot, middleFoot, nearFoot] = FEET
  return DEFS + shade() + braces() + pile(tipFoot[0], 850, tipFoot[1], tipFoot[2], { wet: 9 }) + beam() + deck() + kerb() +
    pile(1372, 746, 780, 17, { lashed: 2 }) + pile(1490, 692, 762, 22, { lashed: 3 }) +
    lampGlow() + gull() + rod() + crate() + lantern() + thermos() + coil() + ladder() + mooring() + lampLight() +
    pile(middleFoot[0], 806, middleFoot[1], middleFoot[2], { lashed: 3, wet: 12 }) + lampOnPile() + pile(nearFoot[0], 770, nearFoot[1], nearFoot[2], { lashed: 4, wet: 16 }) +
    FEET.map(([x, y, width]) => foam(x, y, width)).join('')
}
