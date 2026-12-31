import { lerp, tenth, pointList, seeded } from './draw.mjs'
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
    return 'M' + pointList([deckAt(middle, start), deckAt(middle + 0.002, start + 0.34)])
  }).join('')
  const nails = boards.flatMap(({ from, to }) => [0.1, 0.9].flatMap((across) => [0.28, 0.72].map((share) => deckAt(from + (to - from) * share, across)))).map(([x, y]) => `M${tenth(x)} ${tenth(y)}h.1`).join('')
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

function pile(x, top, foot, width, { lashed = 0, wet = 0 } = {}) {
  const left = x - width / 2, right = x + width / 2, rise = width * 0.17
  const body = (from, to) => `M${tenth(left + width * from)} ${top}V${foot}H${tenth(left + width * to)}V${top}Z`
  let drawing = fill('post', `M${tenth(left)} ${top}V${foot}Q${x} ${tenth(foot + rise * 1.6)} ${tenth(right)} ${foot}V${top}Z`) +
    fill('post/postHi/60', body(0.05, 0.42)) + fill('postHi/lip/30', body(0.06, 0.17))
  if (wet) drawing += fill('post/deep/50', `M${tenth(left)} ${foot - wet}L${tenth(right)} ${foot - wet + 3}V${foot}Q${x} ${tenth(foot + rise * 1.6)} ${tenth(left)} ${foot}Z`, 0.8)
  drawing += `<ellipse cx="${x}" cy="${top}" rx="${tenth(width / 2)}" ry="${tenth(rise)}" fill="{deck/plank/30}"/><ellipse cx="${tenth(x - width * 0.04)}" cy="${tenth(top - rise * 0.2)}" rx="${tenth(width * 0.4)}" ry="${tenth(rise * 0.7)}" fill="{lip}"/>`
  const turns = Array.from({ length: lashed }, (_turn, index) => top + width * 0.55 + index * width * 0.13)
  if (lashed) {
    const wound = turns.map((height) => `M${tenth(left - 0.6)} ${tenth(height)}Q${x} ${tenth(height + rise * 1.7)} ${tenth(right + 0.6)} ${tenth(height - 1)}`).join('')
    drawing += stroke('plank/post/50', tenth(width * 0.15), wound) + stroke('lip/plank/45', tenth(width * 0.085), wound)
  }
  return drawing
}

const foam = (x, y, width) => stroke('rip0', 1.6, `M${tenth(x - width * 0.95)} ${y - 1}Q${tenth(x - width * 0.3)} ${tenth(y + width * 0.34)} ${tenth(x + width * 0.75)} ${tenth(y + width * 0.12)}`, 0.7) +
  stroke('rip0', 1.1, `M${tenth(x - width * 1.5)} ${tenth(y + 4)}h${tenth(width * 0.7)}M${tenth(x + width * 0.5)} ${tenth(y + width * 0.42)}h${tenth(width * 0.9)}`, 0.45)

const FEET = [[1274, 893, 17], [1446, 932, 26], [1553, 962, 36]]

function shade() {
  const random = seeded(58)
  const water = 'M1252 880L1586 924V992H1440L1492 981 1404 972 1462 962 1352 949 1402 940 1296 926 1340 917 1238 903 1276 895 1232 888Z'
  const tongues = tongue(1196, 899, 58, 3) + tongue(1262, 934, 60, 3.4) + tongue(1310, 957, 74, 4) + tongue(1356, 981, 88, 4)
  return fill('deep', water + tongues, 0.42) + fill('deep/post/30', 'M1252 866L1586 904V950L1553 946 1500 943 1446 931 1398 928 1350 916 1310 911 1274 896 1258 890Z', 0.72) +
    fill('deep', FEET.map(([x, y, width]) => brokenReflection(x, y, width, width * 2.6, random)).join(''), 0.55)
}

const braces = () => stroke('post', 7, 'M1286 868L1432 924M1462 884L1534 944') + stroke('side/postHi/35', 2, 'M1286 865.5L1432 921.5M1462 881.5L1534 941.5')

const lantern = () => placed(1404, 820, 1,
  fill('post', 'M-26 2Q-8-3 14 1Q4 6-10 5Z', 0.45) +
  stroke('post', 2.4, 'M-9-27Q-11-50 0-49T9-27') +
  fill('post', 'M-12-27L-5-35H5L12-27H8.5V-7L13-1V2H-13V-1L-8.5-7V-27ZM-3-38H3V-34H-3Z') +
  fill('glass', 'M-6-25H6V-8H-6Z') + fill('sail0', 'M-6-25H0L-6-14Z', 0.4) +
  fill('sunC', 'M0-22Q4-15 2.5-10H-2.5Q-4-15 0-22Z', '{lampS}') +
  stroke('lip', 1.6, 'M-11-27H11M-9-5H9M-4-34.5H4'))

const gull = () => placed(1372, 746, 1,
  stroke('beak', 1.5, 'M-1 0V-7M3 0V-7') +
  fill('trim', 'M22-14L10-12Q5-13 1-13Q-4-13-5-18Q-7-26-13-24Q-19-22-17-15Q-14-6-5-4.5Q5-2 11-8Z') + fill('trim/side/30', 'M-15.5-11Q-12-6-5-4.5Q5-2 11-8Q0-6-7-9Z') +
  fill('wall0', 'M24-15L6-14.5Q0-14-4-10.5Q3-6.5 11-9Z') + fill('post', 'M26-15.5L14-14 16-11Z') +
  fill('beak', 'M-17-20.5L-25-17-16.5-16.5Z') + `<circle cx="-13.5" cy="-20" r="1.3" fill="{post}"/>`)

const lampLight = () => fill('window/plank/25', 'M1378.5 757H1380.5V779L1378.5 779.5Z', '{lampS}')
const lampOnPile = () => fill('window/plank/25', 'M1433 832H1434.8V862H1433Z', '{lampS}')

const lampGlow = () => `<ellipse cx="1404" cy="826" rx="118" ry="38" fill="url(#near-lamp)" opacity="{lampS}" clip-path="url(#near-deck)"/><circle cx="1404" cy="802" r="74" fill="url(#near-lamp)" opacity="{lampS}"/>`

const DEFS = `<defs><radialGradient id="near-lamp"><stop offset="0" stop-color="#ffce62" stop-opacity="0.9"/><stop offset="0.35" stop-color="#ffce62" stop-opacity="0.45"/><stop offset="1" stop-color="#ffce62" stop-opacity="0"/></radialGradient>` +
  `<clipPath id="near-deck"><path d="M1222 803L1590 741 1690 897 1252 844Z"/></clipPath></defs>`

export function jetty() {
  const [tipFoot, middleFoot, nearFoot] = FEET
  return DEFS + shade() + braces() + pile(tipFoot[0], 850, tipFoot[1], tipFoot[2], { wet: 9 }) + beam() + deck() + kerb() +
    pile(1372, 746, 780, 17, { lashed: 2 }) + pile(1490, 692, 762, 22, { lashed: 3 }) +
    lampGlow() + gull() + lantern() + lampLight() +
    pile(middleFoot[0], 806, middleFoot[1], middleFoot[2], { lashed: 3, wet: 12 }) + lampOnPile() + pile(nearFoot[0], 770, nearFoot[1], nearFoot[2], { lashed: 4, wet: 16 }) +
    FEET.map(([x, y, width]) => foam(x, y, width)).join('')
}
