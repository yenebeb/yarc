import { tenth, pointList } from './draw.mjs'
import { fir, treeline, wood } from './firs.mjs'
import { Building } from './houses.mjs'

const QUAY = 625
const facet = (paint, ...points) => `<polygon points="${pointList(points)}" fill="{${paint}}"/>`
const box = (paint, x, y, width, height) => `<rect x="${tenth(x)}" y="${tenth(y)}" width="${tenth(width)}" height="${tenth(height)}" fill="{${paint}}"/>`
const line = (paint, width, path, extra = '') => `<path d="${path}" fill="none" stroke="{${paint}}" stroke-width="${width}"${extra}/>`
const firs = (rows) => rows.map(([kind, x, y, height, width]) => fir(kind, x, y, height, -1, width))

const RIDGE_FIRS = [
  ['young', 1247, 616, 22], ['full', 1276, 606, 40], ['old', 1288, 603, 64], ['young', 1301, 600, 30], ['full', 1334, 594, 34], ['old', 1396, 580, 60], ['full', 1411, 576, 45],
  ['young', 1487, 558, 30], ['full', 1501, 554, 52], ['old', 1517, 546, 78], ['full', 1537, 542, 56], ['old', 1559, 536, 92], ['full', 1582, 532, 74]
]
const GARDEN_FIRS = [['young', 1332, 606, 25], ['full', 1484, 594, 34], ['windswept', 1196, 634, 34]]

function hillside() {
  return facet('forest', [996, 641], [1010, 638.6], [1080, 638], [1130, 636.4], [1190, 634], [1190, 641]) + facet('grass1/shore0/55', [1168, 641], [1196, 632], [1232, 622], [1258, 612], [1300, 600], [1340, 592], [1384, 581], [1412, 573], [1440, 566], [1470, 561], [1500, 553], [1540, 540], [1590, 528], [1590, 641]) +
    facet('grass1', [1236, 624], [1264, 611], [1300, 600], [1340, 592.5], [1384, 584], [1412, 577], [1440, 567], [1470, 561], [1500, 556], [1540, 545], [1590, 533], [1590, 641], [1236, 641]) +
    facet('grass0', [1270, 612], [1300, 600], [1340, 592.5], [1384, 585], [1400, 588], [1366, 603], [1318, 611]) +
    facet('grass0', [1412, 577], [1440, 567], [1470, 561], [1492, 570], [1478, 584], [1454, 592], [1442, 604], [1424, 602], [1418, 590]) +
    facet('grass0', [1500, 557], [1540, 544], [1590, 532], [1590, 548], [1560, 556], [1530, 572], [1506, 580], [1496, 570]) +
    facet('grass1/shore0/45', [1442, 604], [1478, 584], [1500, 596], [1490, 624], [1450, 626]) +
    facet('cobble1', [1462, 606], [1472, 597], [1484, 600], [1490, 612], [1470, 612]) + facet('cobble0', [1462, 606], [1472, 597], [1477, 604], [1470, 612])
}

function church(x, y) {
  const nave = new Building({ x, y, left: 38, right: 17, wall: 15, paint: 'white' })
  const { gable, top } = nave.roof({ front: 'right', rise: 15, over: 2 })
  for (const share of [0.17, 0.4, 0.63]) nave.window('left', share, 4, 2.6, 7.5)
  nave.window('right', 0.5, 4, 3, 8.5)
  const tower = new Building({ x: x - 35, y: y + 1, left: 10, right: 8, wall: 37, paint: 'white' })
  tower.window('left', 0.5, 26, 2.8, 6, false).window('right', 0.5, 26, 2.4, 6, false).window('left', 0.5, 14, 2.6, 5).door('left', 0.5, 4.4, 9, 'cabinSh')
  const [cornerX, eave] = tower.on('left', 0, 37), tip = [cornerX - 1, eave - 47]
  const spire = facet('roof/wall0/60', [cornerX - 12.4, eave + 2.5], [cornerX - 5.6, eave - 7], tip, [cornerX + 0.6, eave - 7], [cornerX, eave + 3.4]) +
    facet('roof', [cornerX, eave + 3.4], [cornerX + 0.6, eave - 7], tip, [cornerX + 4.2, eave - 7], [cornerX + 10.2, eave + 2.5])
  const cross = line('gilt', 1, `M${tenth(tip[0])} ${tenth(tip[1] + 1)}v-8m-2.2 2.6h4.4`)
  return nave.walls() + gable + nave.openings() + top + tower.walls() + tower.openings() + spire + cross
}

function house([x, y, left, right, wall, rise, paint, front, kind], furnish, chimneyAt) {
  const building = new Building({ x, y, left, right, wall, paint })
  const { gable, top } = building.roof({ front, rise, kind })
  furnish(building)
  return building.walls() + gable + building.boards() + building.corners() + building.openings() + (chimneyAt ? building.chimney(chimneyAt) : '') + top
}

const upperCabins = () =>
  house([1377, 590, 13, 25, 12, 10, 'white', 'left', 'turf'], (cabin) => cabin.window('right', 0.3, 4).window('right', 0.72, 4).window('left', 0.5, 4, 4), 0.6) +
  house([1546, 575, 34, 17, 14, 13, 'ochre', 'right', 'turf'], (cabin) => cabin.window('left', 0.18, 5).door('left', 0.47).window('left', 0.78, 5).window('right', 0.5, 5, 5, 6, false), 0.35)

function deck(from, to, piles) {
  const legs = piles.map((x) => `M${x} ${QUAY}V641`).join(''), braces = piles.slice(1).map((x, index) => (index % 2 ? '' : `M${x - 1} 628L${piles[index] + 1} 640`)).join('')
  return box('deep/shore0/40', from + 5, QUAY, to - from - 8, 16) + line('wood1', 2.4, legs) + line('wood1', 1, braces) + box('wood0', from, QUAY - 1, to - from, 2.4) + box('wood1', from, QUAY + 1.4, to - from, 1.8)
}

const rorbuer = () =>
  house([1314, QUAY, 17, 21, 16, 12, 'red', 'left', 'slate'], (cabin) => cabin.window('left', 0.5, 6).window('right', 0.3, 6, 4).window('right', 0.72, 6, 4, 6, false)) +
  house([1351, QUAY, 20, 16, 21, 14, 'ochre', 'left', 'slate'], (cabin) => cabin.window('left', 0.28, 8, 4.4).door('left', 0.7).window('left', 0.5, 24, 3.4, 4).window('right', 0.55, 8, 4.4), 0.7) +
  house([1524, QUAY, 34, 25, 29, 20, 'red', 'left', 'slate'], (barn) => barn.window('left', 0.18, 6, 5, 6).window('left', 0.82, 6, 5, 6).door('left', 0.5, 9.5, 13.5, 'wood1').window('left', 0.18, 20, 5).window('left', 0.5, 20, 5).window('left', 0.82, 20, 5, 6, false).window('left', 0.5, 33.5, 4.6, 5).window('right', 0.27, 6).window('right', 0.72, 6).window('right', 0.27, 20).window('right', 0.72, 20, 5, 6, false), 0.72) +
  line('wood1', 1.6, 'M1505 579.5L1497 579') + line('roof', 0.7, 'M1498 579V597')

function waterline() {
  return facet('cobble1', [1168, 641], [1184, 634], [1212, 628], [1240, 623], [1268, 622], [1296, 627], [1302, 641]) +
    facet('cobble0', [1168, 641], [1184, 634], [1212, 628], [1218, 634], [1196, 641]) + facet('cobble0', [1240, 623], [1268, 622], [1258, 630], [1244, 641], [1228, 633]) +
    facet('shore1', [1391, 641], [1395, 628], [1410, 622], [1420, 630], [1425, 641]) + facet('cobble0', [1395, 628], [1410, 622], [1413, 629], [1401, 634]) + facet('cobble1', [1410, 622], [1420, 630], [1425, 641], [1411, 641], [1413, 629]) +
    facet('cobble1', [1446, 641], [1451, 629], [1464, 621], [1480, 625], [1480, 641]) + facet('cobble0', [1451, 629], [1464, 621], [1469, 627], [1457, 633]) + facet('shore1', [1469, 627], [1480, 625], [1480, 641], [1463, 641]) +
    facet('shore0', [1168, 641], [1180, 637.6], [1206, 638.6], [1240, 636.8], [1296, 638], [1296, 641]) + facet('shore0', [1391, 641], [1393, 636.5], [1408, 638], [1422, 636.6], [1424, 641]) + facet('shore0', [1447, 641], [1450, 636.4], [1464, 638], [1480, 636.6], [1480, 641])
}

export function village(random) {
  return `<path d="${treeline(1000, 1330, (x) => 7 + 44 * ((x - 1000) / 330) ** 1.1, random)}" fill="{forest/tree0/35}"/>` +
    `<path d="${treeline(1052, 1240, (x) => 5 + 24 * ((x - 1052) / 188), random)}" fill="{tree0}"/>` +
    wood(firs(RIDGE_FIRS), 'tree0/forest/40', 'tree1') + hillside() + church(1462, 571) + upperCabins() + wood(firs(GARDEN_FIRS), 'tree0', 'tree1') +
    waterline() + deck(1290, 1376, [1297, 1313, 1331, 1350, 1369]) + deck(1482, 1562, [1489, 1507, 1526, 1545, 1556]) + rorbuer()
}
