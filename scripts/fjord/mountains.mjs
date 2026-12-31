import { HZ, W, seeded } from './draw.mjs'

const FOOT = HZ + 2
const random = seeded(12)
const vary = (from, to) => from + (to - from) * random()
const tenth = (value) => {
  const text = String(Math.round(value * 10) / 10 || 0)
  return text.replace(/^(-?)0\./, '$1.')
}
const join = (numbers) => numbers.map(tenth).reduce((text, number) => text + (text && !number.startsWith('-') ? ' ' : '') + number, '')

function outline(points) {
  let [penX, penY] = points[0].map((value) => Math.round(value * 10) / 10)
  const moves = []
  for (const [x, y] of points.slice(1)) {
    const stepX = Math.round((x - penX) * 10) / 10, stepY = Math.round((y - penY) * 10) / 10
    if (!stepX && !stepY) continue
    moves.push(stepX, stepY)
    penX += stepX
    penY += stepY
  }
  return `M${join(points[0])}l${join(moves)}z`
}

const middle = (points) => [0, 1].map((axis) => Math.round(points.reduce((sum, point) => sum + point[axis], 0) / points.length))
const face = (colour, direction, points) => `<path fill="{${colour}~${direction.join()},${middle(points).join()}}" d="${outline(points)}"/>`
const flat = (paint, shapes, extra = '') => `<path fill="{${paint}}"${extra} d="${shapes.map(outline).join('')}"/>`

const yAt = (points, x) => {
  const next = points.findIndex(([pointX], index) => index && pointX >= x)
  const [[fromX, fromY], [toX, toY]] = [points[next - 1], points[next]]
  return fromY + (toY - fromY) * (x - fromX) / (toX - fromX || 1)
}
const xAt = (line, y) => {
  const next = Math.max(1, line.findIndex(([, pointY], index) => index && pointY >= y))
  const [[fromX, fromY], [toX, toY]] = [line[next - 1], line[next]]
  return fromX + (toX - fromX) * Math.max(0, y - fromY) / (toY - fromY || 1)
}
const pieceOf = (line, top, bottom) => [[xAt(line, top), top], ...line.filter(([, y]) => y > top + 2 && y < bottom - 2), [xAt(line, bottom), bottom]]

/** An edge that runs along the strata and breaks down or up the fall line, like a ledge. */
function ledge([fromX, fromY], [toX, toY], reach, stride) {
  const points = [[fromX, fromY]]
  let x = fromX + stride * vary(0.2, 1), offset = vary(-0.4, 0.4) * reach
  while (x < toX - stride * 0.4) {
    const along = (x - fromX) / (toX - fromX)
    const level = fromY + (toY - fromY) * along
    const next = Math.max(-1, Math.min(1, offset / reach + (offset > reach * vary(-0.3, 0.5) ? -1 : 1) * vary(0.25, 1.1))) * reach
    points.push([x - 1, level + offset + vary(-1.5, 1.5)], [x + vary(0, reach * 0.22), level + next])
    offset = next * vary(0.6, 1)
    x += stride * vary(0.35, 1.9)
  }
  return [...points, [toX, toY]]
}

/** The top of a ledge, catching light: thickest at the rib it starts from and closing across the face. */
function shelf([fromX, fromY], [toX, toY], thickness) {
  const at = (along, lift) => [fromX + (toX - fromX) * along, fromY + (toY - fromY) * along - thickness * lift]
  const step = vary(0.3, 0.6), reach = vary(0.7, 1)
  return [at(0, 0), at(step, 0.15), at(reach, 0), at(step + 0.04, 0.55), at(step - 0.03, 0.8), at(0, 1)]
}

const nudged = ([right, up, near]) => [right, Math.max(0, up + Math.round(vary(-0.6, 1.4))), Math.max(1, near + Math.round(vary(-0.8, 0.8)))]

const lowered = (points, amount) => points.map(([x, y]) => [x, y + amount])
const widened = (points, amount) => points.map(([x, y]) => [x + amount, y])

/** The ledges that cross one face, from its crest down to the water. */
function strata(top, left, right, { cuts, dip = 0, reach = 2.2, stride = 17 }) {
  const snowEnds = left.snow && right.snow ? Math.min(left.snow, right.snow) : 0
  const highest = Math.max(snowEnds, top[0][1], top.at(-1)[1]) + 16
  const edges = [top]
  for (const cut of cuts) {
    const level = cut + dip * ((left.at + right.at) / 2 - 800) + vary(-15, 15)
    if (level < highest || level > FOOT - 24) continue
    const tilt = dip * (xAt(right.line, level) - xAt(left.line, level)) / 2
    const [fromX, toX] = [xAt(left.line, level - tilt), xAt(right.line, level + tilt)]
    if (toX - fromX >= 6) edges.push(ledge([fromX, level - tilt], [toX, level + tilt], reach, stride * 1.6))
  }
  return [...edges, [[xAt(left.line, FOOT), FOOT], [xAt(right.line, FOOT), FOOT]]]
}

/** Each band overlaps the one below and the face to its right a little, so no seam shows. */
function band(above, below, left, right) {
  const down = pieceOf(right.line, above.at(-1)[1], below.at(-1)[1]).slice(1, -1), up = pieceOf(left.line, above[0][1], below[0][1]).slice(1, -1)
  return [...above, ...widened(down, 0.7), ...below.toReversed().map(([x, y]) => [x, Math.min(FOOT, y + 0.7)]), ...up.toReversed()]
}

/** Snow from the crest down to a ragged hem, running out in a point where a gully carries it lower. */
function snowfield(top, left, right, { tongue = 17, stride = 17 }) {
  const [leftEnd, rightEnd] = [left.snow + left.runs, right.snow + right.runs]
  const hem = ledge([xAt(left.line, left.snow) + (left.runs && vary(3, 6)), left.snow], [xAt(right.line, right.snow) - (right.runs && vary(3, 6)), right.snow], tongue, stride)
  if (left.runs) hem.unshift([xAt(left.line, leftEnd), leftEnd])
  if (right.runs) hem.push([xAt(right.line, rightEnd), rightEnd])
  const down = pieceOf(right.line, top.at(-1)[1], rightEnd).slice(1, -1), up = pieceOf(left.line, top[0][1], leftEnd).slice(1, -1)
  return [...top.slice(0, -1), [top.at(-1)[0] + 0.7, top.at(-1)[1] + 0.4], ...widened(down, 0.7), ...hem.toReversed(), ...up.toReversed()]
}

/** A mountain: a skyline, and the ribs and gullies that run down from it with a rock face between each two. */
function massif(mountain) {
  const { rock, snow, skyline, lines, under = `${rock}0/${rock}1/55`, shelves = 0, facets = [], folds = [] } = mountain
  const ribs = lines.map(({ at, down, ...rest }, index) => {
    const gully = rest.face[0] < 0 && lines[index - 1]?.face[0] > 0
    return { ...rest, at, line: [[at, yAt(skyline, at)], ...down], runs: gully ? vary(34, 84) : 0 }
  })
  let rocks = flat(under, [[...lowered(skyline, 2.5), [skyline.at(-1)[0], FOOT], ...ribs[0].line.slice(1).toReversed().map(([x, y]) => [x, Math.min(FOOT, y)])]])
  let snows = '', ledges = ''
  ribs.slice(0, -1).forEach((left, index) => {
    const right = ribs[index + 1], snowy = left.snow && right.snow
    const top = [left.line[0], ...skyline.filter(([x]) => x > left.at + 1 && x < right.at - 1), right.line[0]]
    const edges = strata(top, left, right, mountain)
    for (const edge of edges.slice(1, -1)) {
      if (edge.at(-1)[0] - edge[0][0] < 24 || random() > shelves) continue
      const ends = left.face[0] < 0 ? [edge[0], edge.at(-1)] : [edge.at(-1), edge[0]]
      ledges += face(rock, [Math.sign(left.face[0]), 4, 1], shelf(...ends, vary(4, 8)))
    }
    if (snowy) edges[0] = lowered(top, 2.5)
    for (let step = edges.length - 2; step >= 0; step--) rocks += face(rock, nudged(left.face), band(edges[step], edges[step + 1], left, right))
    if (snowy) snows += face(snow, left.face, snowfield(top, left, right, mountain))
  })
  const drawn = (colour, faces) => faces.map(([direction, ...points]) => face(colour, direction, points)).join('')
  return rocks + ledges + drawn(rock, facets) + snows + drawn(snow, folds)
}

const rib = (at, snow, faceRight, ...down) => ({ at, snow, face: faceRight, down: down.concat([[down.at(-1)[0] + (down.at(-1)[0] - (down.at(-2)?.[0] ?? at)) * 0.3, FOOT + 1]]) })

const LEFT_SUMMIT = {
  rock: 'wall', snow: 'snow', dip: 0.2, cuts: [330, 400, 470, 540, 610],
  skyline: [[-30, 268], [4, 238], [22, 226], [38, 208], [50, 226], [72, 246], [96, 224], [112, 218], [134, 182], [150, 176], [160, 162], [170, 170], [184, 144], [198, 130], [210, 152], [226, 160], [240, 196], [256, 216], [272, 214], [290, 200], [304, 226], [318, 262], [344, 286], [356, 318], [376, 336], [392, 384], [404, 440], [408, 500], [426, 560], [432, 642]],
  lines: [
    rib(-30, 330, [-3, 1, 1], [-30, 400], [-30, 560]),
    rib(38, 262, [2, 1, 2], [22, 290], [4, 380], [-22, 470], [-28, 560]),
    rib(72, 356, [-3, 2, 1], [78, 320], [58, 400], [50, 500], [30, 600]),
    rib(160, 226, [2, 1, 3], [146, 240], [128, 330], [108, 420], [96, 520]),
    rib(170, 318, [-1, 2, 2], [176, 230], [160, 330], [140, 430], [130, 540]),
    rib(198, 206, [3, 1, 1], [204, 200], [192, 262], [206, 340], [184, 430], [180, 540]),
    rib(256, 388, [-2, 1, 1], [276, 290], [282, 380], [312, 470], [322, 580]),
    rib(290, 258, [3, 2, 1], [308, 280], [342, 360], [356, 450], [392, 550]),
    rib(392, 392, [0, 0, 1], [404, 440], [408, 500], [426, 560])
  ],
  shelves: 0.55,
  facets: [
    [[-3, 1, 1], [238, 318], [244, 380], [262, 440], [270, 520], [290, 600], [318, 600], [298, 520], [280, 440], [256, 360]],
    [[2, 1, 1], [112, 312], [102, 350], [88, 400], [80, 470], [98, 480], [106, 410], [112, 360]]
  ],
  folds: [
    [[0, 1, 3], [226, 160], [240, 196], [250, 250], [262, 330], [244, 268], [232, 208]],
    [[1, 3, 1], [112, 218], [134, 182], [126, 222], [108, 268]]
  ]
}

const LEFT_SPUR = {
  rock: 'wall', snow: 'snow', dip: 0.2, cuts: [520, 590],
  skyline: [[-30, 402], [-4, 392], [18, 366], [40, 362], [58, 340], [72, 346], [84, 374], [112, 392], [124, 430], [160, 462], [172, 500], [214, 540], [232, 584], [268, 642]],
  lines: [
    rib(-30, 422, [-3, 2, 1], [-30, 560]),
    rib(58, 366, [3, 1, 1], [50, 400], [64, 470], [48, 560]),
    rib(112, 418, [-2, 1, 1], [104, 450], [122, 530], [118, 600]),
    rib(124, 442, [3, 2, 1], [136, 480], [170, 560]),
    rib(172, 0, [0, 0, 1], [214, 540], [232, 584])
  ],
  shelves: 0.55
}

const FALL_SPUR = {
  rock: 'wall', snow: 'snow', dip: 0.2, cuts: [500, 560, 620],
  skyline: [[196, 642], [222, 592], [250, 566], [262, 520], [290, 486], [298, 440], [316, 416], [328, 392], [340, 404], [356, 408], [372, 436], [386, 448], [392, 490], [386, 540], [398, 596], [402, 642]],
  lines: [
    rib(196, 0, [-3, 1, 1], [196, 642.5]),
    rib(298, 480, [-1, 2, 3], [284, 530], [270, 600]),
    rib(328, 424, [3, 1, 1], [334, 470], [322, 540], [340, 610]),
    rib(386, 470, [0, 0, 1], [392, 490], [386, 540], [398, 596])
  ],
  shelves: 0.55
}

const PROW = {
  rock: 'wall', snow: 'snow', dip: 0.2, cuts: [470, 540, 610],
  skyline: [[438, 456], [446, 418], [460, 402], [470, 376], [482, 362], [492, 380], [506, 386], [514, 416], [534, 428], [548, 470], [566, 482], [572, 524], [586, 548], [592, 590], [606, 614], [612, 642]],
  lines: [
    rib(438, 446, [-3, 1, 1], [446, 520], [460, 590]),
    rib(482, 386, [2, 1, 1], [478, 430], [492, 500], [484, 580]),
    rib(506, 440, [-2, 1, 1], [500, 440], [524, 510], [520, 590]),
    rib(534, 446, [3, 2, 1], [540, 500], [560, 580]),
    rib(566, 0, [0, 0, 1], [572, 524], [586, 548], [592, 590], [606, 614])
  ],
  shelves: 0.55,
  facets: [[[3, 2, 1], [508, 470], [500, 520], [506, 580], [498, 642], [518, 642], [526, 590], [519, 530]]]
}

const LEFT_MIDDLE = {
  rock: 'mid', snow: 'paleSnow', dip: 0.1, cuts: [410, 480, 560],
  skyline: [[330, 372], [372, 326], [398, 296], [410, 300], [424, 274], [436, 258], [448, 274], [462, 308], [480, 300], [498, 280], [512, 318], [530, 336], [548, 356], [566, 398], [598, 420], [610, 458], [640, 486], [648, 532], [680, 566], [692, 606], [726, 642]],
  lines: [
    rib(330, 420, [-3, 1, 1], [330, 560]),
    rib(436, 306, [3, 1, 1], [432, 340], [452, 420], [446, 520]),
    rib(462, 412, [-2, 1, 1], [474, 380], [492, 460], [500, 560]),
    rib(498, 316, [3, 1, 1], [512, 380], [546, 450], [562, 550]),
    rib(566, 440, [-1, 1, 2], [578, 460], [608, 540], [622, 600]),
    rib(598, 440, [2, 1, 1], [612, 480], [640, 550], [666, 610]),
    rib(726, 0, [0, 0, 1], [726, 642.5])
  ],
  shelves: 0.55
}

const LEFT_HEADLAND = {
  rock: 'dim', snow: 'paleSnow', dip: 0.08, cuts: [540], under: 'dim1',
  skyline: [[540, 470], [588, 448], [612, 454], [630, 428], [638, 434], [652, 462], [676, 474], [688, 516], [718, 536], [728, 574], [756, 596], [768, 622], [796, 642]],
  lines: [
    rib(540, 0, [0, 2, 2], [540, 560]),
    rib(630, 458, [3, 1, 1], [634, 500], [662, 560]),
    rib(676, 496, [-1, 1, 1], [680, 540], [694, 600]),
    rib(688, 0, [2, 1, 1], [704, 560], [742, 616]),
    rib(796, 0, [0, 0, 1], [796, 642.5])
  ]
}

const HORN = {
  rock: 'far', snow: 'ice', cuts: [], under: 'far1', tongue: 11, stride: 10,
  skyline: [[620, 540], [660, 506], [682, 490], [702, 456], [716, 444], [732, 408], [738, 404], [744, 424], [758, 440], [764, 470], [782, 494], [784, 548], [791, 590], [803, 620], [808, 642]],
  lines: [
    rib(620, 0, [-3, 1, 1], [620, 642.5]),
    rib(738, 446, [3, 1, 1], [730, 476], [738, 540], [728, 610]),
    rib(758, 516, [-1, 1, 1], [756, 520], [768, 600]),
    rib(782, 0, [2, 0, 1], [784, 548], [783, 610]),
    rib(808, 0, [0, 0, 1], [808, 642.5])
  ]
}

const RIGHT_FAR = {
  rock: 'far', snow: 'paleSnow', cuts: [], under: 'far1',
  skyline: [[858, 642], [870, 628], [892, 620], [904, 594], [926, 586], [938, 552], [950, 542], [964, 556], [990, 520], [1040, 500]],
  lines: [
    rib(858, 0, [-3, 1, 1], [858, 642.5]),
    rib(950, 0, [2, 1, 1], [940, 580], [950, 620]),
    rib(964, 0, [-2, 1, 1], [972, 600]),
    rib(1040, 0, [0, 0, 1], [1040, 600])
  ]
}

const PULPIT = {
  rock: 'dim', snow: 'paleSnow', cuts: [530], dip: -0.06, under: 'dim0/dim1/50',
  skyline: [[904, 642], [916, 612], [938, 596], [952, 560], [956, 508], [962, 480], [1004, 470], [1020, 452], [1056, 440], [1080, 410], [1140, 400]],
  lines: [
    rib(904, 0, [-3, 1, 1], [904, 642.5]),
    rib(1004, 0, [1, 0, 3], [992, 540], [1000, 600]),
    rib(1140, 0, [0, 0, 1], [1140, 600])
  ]
}

const RIGHT_MIDDLE = {
  rock: 'mid', snow: 'paleSnow', dip: -0.1, cuts: [420, 490, 560],
  skyline: [[946, 642], [960, 610], [990, 580], [1010, 528], [1034, 500], [1050, 446], [1074, 420], [1086, 376], [1106, 346], [1114, 322], [1128, 300], [1140, 322], [1158, 330], [1180, 360], [1240, 380]],
  lines: [
    rib(946, 0, [-3, 1, 1], [946, 642.5]),
    rib(1074, 440, [2, 1, 2], [1050, 480], [1040, 580]),
    rib(1086, 430, [-3, 1, 1], [1080, 460], [1064, 560]),
    rib(1128, 350, [3, 1, 1], [1126, 400], [1106, 480], [1100, 580]),
    rib(1240, 420, [0, 0, 1], [1240, 600])
  ],
  shelves: 0.55
}

const RIGHT_SUMMIT = {
  rock: 'wall', snow: 'snow', dip: -0.2, cuts: [330, 400, 470, 540, 610],
  skyline: [[1006, 642], [1016, 604], [1046, 574], [1062, 522], [1096, 500], [1120, 452], [1158, 430], [1184, 384], [1222, 366], [1250, 328], [1290, 316], [1316, 290], [1338, 260], [1350, 274], [1366, 306], [1392, 318], [1412, 304], [1436, 262], [1450, 238], [1462, 226], [1480, 246], [1502, 250], [1528, 286], [1560, 292], [1616, 262]],
  lines: [
    rib(1006, 0, [-3, 1, 1], [1006, 642.5]),
    rib(1184, 414, [1, 1, 3], [1160, 450], [1120, 540], [1100, 610]),
    rib(1222, 424, [-3, 1, 1], [1200, 450], [1164, 550]),
    rib(1250, 366, [1, 1, 2], [1234, 400], [1206, 500], [1190, 600]),
    rib(1290, 404, [-3, 2, 1], [1278, 400], [1240, 500], [1226, 600]),
    rib(1338, 312, [3, 1, 1], [1322, 340], [1310, 430], [1276, 520], [1262, 600]),
    rib(1392, 452, [-3, 2, 1], [1386, 400], [1372, 480], [1376, 580]),
    rib(1462, 284, [2, 1, 2], [1440, 320], [1452, 410], [1430, 500], [1424, 600]),
    rib(1536, 372, [-2, 1, 1], [1546, 350], [1552, 420], [1562, 520]),
    rib(1616, 346, [0, 0, 1], [1616, 560])
  ],
  shelves: 0.55,
  facets: [
    [[-3, 1, 1], [1498, 386], [1484, 420], [1476, 470], [1456, 520], [1486, 520], [1498, 470], [1492, 430]],
    [[2, 1, 2], [1498, 386], [1492, 430], [1498, 470], [1486, 520], [1516, 520], [1514, 440]],
    [[3, 1, 1], [1424, 384], [1414, 430], [1406, 500], [1424, 500], [1432, 430]]
  ],
  folds: [
    [[-1, 3, 1], [1480, 246], [1502, 250], [1500, 278], [1488, 310], [1486, 276]],
    [[-1, 3, 1], [1350, 274], [1366, 306], [1376, 352], [1360, 322]],
    [[0, 1, 3], [1412, 304], [1436, 262], [1424, 316], [1404, 360]]
  ]
}

const RIGHT_SPUR = {
  rock: 'wall', snow: 'snow', dip: -0.2, cuts: [470, 540, 610],
  skyline: [[1330, 642], [1346, 580], [1372, 552], [1384, 500], [1406, 480], [1420, 440], [1436, 424], [1450, 432], [1474, 466], [1506, 470], [1540, 440], [1566, 430], [1616, 452]],
  lines: [
    rib(1330, 0, [-3, 1, 1], [1330, 642.5]),
    rib(1436, 452, [2, 1, 1], [1424, 500], [1430, 580]),
    rib(1506, 496, [-2, 1, 1], [1500, 540], [1490, 600]),
    rib(1566, 456, [2, 1, 1], [1560, 520], [1566, 600]),
    rib(1616, 480, [0, 0, 1], [1616, 600])
  ],
  shelves: 0.55
}

const SHORE_SPUR = {
  rock: 'wall', snow: 'snow', dip: -0.2, cuts: [500, 570],
  skyline: [[1002, 642], [1012, 612], [1038, 594], [1050, 558], [1055, 547], [1082, 543], [1089, 520], [1094, 498], [1118, 484], [1130, 460], [1140, 464], [1152, 492], [1182, 508], [1196, 548], [1232, 566], [1250, 600], [1296, 642]],
  lines: [
    rib(1002, 0, [-3, 1, 1], [1002, 642.5]),
    rib(1094, 0, [-2, 1, 3], [1086, 530], [1064, 600]),
    rib(1130, 0, [3, 1, 1], [1118, 500], [1128, 560], [1112, 620]),
    rib(1182, 0, [2, 1, 2], [1176, 540], [1192, 610]),
    rib(1296, 0, [0, 0, 1], [1296, 642.5])
  ],
  shelves: 0.55,
  facets: [[[-3, 1, 1], [1160, 522], [1150, 560], [1144, 600], [1128, 642], [1150, 642], [1160, 606], [1163, 566]]]
}

const HANGING_VALLEY = [
  ['paleSnow', [1, 3, 1], [[356, 409], [376, 424], [396, 432], [420, 437], [436, 430], [450, 418], [456, 456], [356, 456]]],
  ['paleSnow', [-3, 1, 1], [[420, 437], [436, 430], [450, 418], [456, 456], [428, 456], [430, 444]]],
  ['wall', [1, 0, 2], [[380, 448], [398, 445], [412, 450], [430, 450], [448, 452], [456, 512], [430, 516], [412, 508], [380, 514]]],
  ['wall', [1, 1, 3], [[380, 512], [412, 507], [430, 515], [456, 511], [466, 580], [434, 570], [418, 577], [380, 570]]],
  ['wall', [1, 1, 1], [[380, 569], [418, 576], [434, 569], [466, 579], [470, 642], [380, 642]]],
  ['wall', [-2, 0, 1], [[432, 449], [448, 452], [456, 512], [440, 516], [442, 480]]],
  ['snow', [1, 3, 1], [[380, 449], [388, 443], [400, 441], [411, 446], [413, 451], [400, 449]]],
  ['snow', [-1, 3, 1], [[425, 449], [433, 443], [446, 446], [450, 453], [438, 451]]]
]
const FALL = [
  [[412, 449], [418, 446], [426, 447], [430, 451], [430, 476], [432, 500], [436, 508], [442, 518], [445, 540], [445, 562], [449, 574], [454, 596], [459, 639], [413, 639], [417, 598], [416, 580], [420, 566], [418, 544], [420, 524], [415, 514], [413, 500], [414, 474]],
  [[407, 518], [411, 514], [412, 536], [410, 556], [412, 580], [408, 639], [400, 639], [405, 586], [404, 562], [406, 540]]
]
const FALL_SHADE = [
  [[417, 453], [420, 476], [419, 502], [423, 512], [417, 506], [416, 480]],
  [[425, 450], [426, 478], [428, 506], [424, 488]],
  [[424, 526], [426, 548], [424, 568], [427, 584], [424, 620], [421, 600], [422, 572], [421, 548]],
  [[433, 512], [438, 526], [437, 556], [440, 574], [443, 612], [436, 588], [433, 566], [435, 540]],
  [[446, 582], [450, 600], [451, 622], [446, 604]]
]
const THREAD = [[1257, 462], [1258, 470], [1251, 483], [1250, 500], [1241, 520], [1239, 546], [1234, 560], [1233, 606], [1227, 606], [1230, 558], [1235, 544], [1237, 518], [1246, 498], [1247, 480]]

const waterfall = () => HANGING_VALLEY.map((part) => face(...part)).join('')
  + `<g opacity="{fall}">${flat('snow0/snow1/25', FALL)}${flat('snow0/snow1/75', FALL_SHADE)}</g>`
const spray = '<path fill="url(#mountains-spray)" opacity="{mistS}" d="M364 624a66 34 0 0 1 132 0v18h-132z"/>'

const MIST = [
  [[88, 468], [150, 456], [206, 460], [262, 446], [330, 450], [272, 458], [318, 464], [214, 470], [172, 466]],
  [[-30, 484], [64, 476], [140, 482], [232, 476], [186, 486], [100, 492], [-30, 498]],
  [[1140, 482], [1210, 468], [1262, 470], [1330, 456], [1392, 458], [1348, 466], [1410, 472], [1300, 478], [1236, 476]],
  [[1196, 502], [1270, 490], [1352, 494], [1300, 500], [1250, 504]]
]

const CLIFF_FIRS = [
  [214, 607, 17], [224, 591, 15], [231, 585, 20], [239, 577, 13], [250, 567, 17], [257, 548, 12], [267, 515, 11], [274, 507, 14], [553, 475, 10], [560, 480, 13], [577, 536, 11], [582, 545, 8], [596, 599, 13], [602, 611, 10],
  [1008, 626, 13], [1013, 613, 16], [1022, 607, 19], [1029, 602, 13], [1035, 597, 16], [1044, 579, 11], [1084, 540, 12], [1091, 513, 9], [1103, 494, 11], [1109, 490, 8], [1160, 498, 10], [1174, 505, 13], [1180, 508, 9], [1201, 552, 14], [1209, 556, 18], [1217, 560, 12], [1226, 565, 15], [1236, 575, 12]
]
const fir = ([x, y, height]) => [[x, y - height], [x + height * 0.17, y - height * 0.55], [x + height * 0.1, y - height * 0.55], [x + height * 0.27, y - height * 0.1], [x + 0.5, y - height * 0.12], [x + 0.6, y + 2], [x - 0.6, y + 2], [x - 0.5, y - height * 0.12], [x - height * 0.27, y - height * 0.1], [x - height * 0.1, y - height * 0.55], [x - height * 0.17, y - height * 0.55]]

const LEDGE_FARM = flat('cabin', [[[1060, 548], [1060, 539.5], [1070, 539.5], [1070, 547]]]) + flat('cabinSh', [[[1070, 547], [1070, 539.5], [1073, 535], [1076, 539.5], [1076, 546.6]]])
  + flat('roof', [[[1058.8, 540.2], [1062, 534.4], [1073, 534.2], [1077, 540.2], [1075.6, 540.4], [1072.8, 536.4], [1070.4, 540.2]]])
  + flat('window', [[[1062, 541.6], [1064, 541.6], [1064, 544], [1062, 544]], [[1066, 541.6], [1068, 541.6], [1068, 544], [1066, 544]]])

const haze = (top, strength) => `<rect y="${top}" width="${W}" height="${HZ - top}" fill="url(#mountains-haze)" opacity="${strength}"/>`

export function draw() {
  const hazy = `<linearGradient id="mountains-haze" x2="0" y2="1"><stop offset="0" stop-color="{haze}" stop-opacity="0"/><stop offset="1" stop-color="{haze}" stop-opacity="{hazeS}"/></linearGradient>`
    + `<radialGradient id="mountains-spray"><stop offset="0" stop-color="{haze/snow0/50}"/><stop offset="1" stop-color="{haze/snow0/50}" stop-opacity="0"/></radialGradient>`
  const mist = flat('haze/snow0/30', MIST, ' opacity="{mistS}"')
  return `<defs>${hazy}</defs>` + massif(RIGHT_FAR) + massif(HORN) + haze(520, 0.7) + massif(LEFT_HEADLAND) + massif(PULPIT) + haze(520, 0.6)
    + massif(LEFT_MIDDLE) + massif(RIGHT_MIDDLE) + haze(480, 0.7) + massif(LEFT_SUMMIT) + massif(RIGHT_SUMMIT) + `<g opacity="{fall}">${flat('snow0/snow1/50', [THREAD])}</g>`
    + haze(400, 0.7) + mist + massif(LEFT_SPUR) + waterfall() + massif(FALL_SPUR) + massif(PROW) + spray + massif(RIGHT_SPUR) + massif(SHORE_SPUR)
    + flat('forest', CLIFF_FIRS.map(fir)) + LEDGE_FARM
}
