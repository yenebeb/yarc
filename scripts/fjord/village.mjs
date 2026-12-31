import { n1, P } from './draw.mjs'
import { fir, treeline, wood } from './firs.mjs'
import { Building, glow } from './houses.mjs'

const QUAY = 625
const facet = (paint, ...points) => `<polygon points="${P(points)}" fill="{${paint}}"/>`
const box = (paint, x, y, width, height) => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(width)}" height="${n1(height)}" fill="{${paint}}"/>`
const line = (paint, width, path, extra = '') => `<path d="${path}" fill="none" stroke="{${paint}}" stroke-width="${width}"${extra}/>`
const firs = (rows) => rows.map(([kind, x, y, height, width]) => fir(kind, x, y, height, -1, width))

const RIDGE_FIRS = [
  ['young', 1247, 616, 22], ['full', 1276, 606, 40], ['old', 1288, 603, 64], ['young', 1301, 600, 30], ['full', 1334, 594, 34], ['old', 1396, 580, 60], ['full', 1411, 576, 45],
  ['young', 1487, 558, 30], ['full', 1501, 554, 52], ['old', 1517, 546, 78], ['full', 1537, 542, 56], ['old', 1559, 536, 92], ['full', 1582, 532, 74]
]
const BIRCHES = [['birch', 1408, 588, 36], ['birch', 1502, 579, 38, 0.9], ['birch', 1510, 579, 27]]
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
  const cross = line('gilt', 1, `M${n1(tip[0])} ${n1(tip[1] + 1)}v-8m-2.2 2.6h4.4`)
  const fence = line('trim', 2.6, `M${x - 6} ${y + 6}L${x + 26} ${y + 3}`, ' stroke-dasharray="1 1.5"') + line('trim', 0.7, `M${x - 6} ${y + 6}L${x + 26} ${y + 3}`)
  return nave.walls() + gable + nave.openings() + top + tower.walls() + tower.openings() + spire + cross + fence
}

function house([x, y, left, right, wall, rise, paint, front, kind], furnish, chimneyAt, smoke) {
  const building = new Building({ x, y, left, right, wall, paint })
  const { gable, top } = building.roof({ front, rise, kind })
  furnish(building)
  return building.walls() + gable + building.boards() + building.corners() + building.openings() + (chimneyAt ? building.chimney(chimneyAt, smoke) : '') + top
}

const upperCabins = () =>
  house([1377, 590, 13, 25, 12, 10, 'white', 'left', 'turf'], (cabin) => cabin.window('right', 0.3, 4).window('right', 0.72, 4).window('left', 0.5, 4, 4), 0.6, [48, 13]) +
  house([1580, 552, 25, 20, 14, 12, 'red', 'right', 'slate'], (cabin) => cabin.window('left', 0.28, 5).window('left', 0.72, 5), 0.4, [40, 8]) +
  house([1546, 575, 34, 17, 14, 13, 'ochre', 'right', 'turf'], (cabin) => cabin.window('left', 0.18, 5).door('left', 0.47).window('left', 0.78, 5).window('right', 0.5, 5, 5, 6, false), 0.35, [62, 17])

function fishRacks() {
  const frame = (x, y) => `M${x - 7} ${y}L${x + 1.5} ${y - 27}M${x + 8} ${y - 1}L${x - 1.5} ${y - 27}`
  return line('wood1', 1.4, frame(1213, 632) + frame(1234, 628) + 'M1207 607L1241 602.6M1206 616.5L1244 612') +
    line('cobble0/wood0/40', 6, 'M1210 610.5L1238 607', ' stroke-dasharray="1.8 1.5"') + line('cobble0/wood0/70', 6, 'M1209 620L1241 616.2', ' stroke-dasharray="1.9 2.2"')
}

function deck(from, to, piles) {
  const legs = piles.map((x) => `M${x} ${QUAY}V641`).join(''), braces = piles.slice(1).map((x, index) => (index % 2 ? '' : `M${x - 1} 628L${piles[index] + 1} 640`)).join('')
  return box('deep/shore0/40', from + 5, QUAY, to - from - 8, 16) + line('wood1', 2.4, legs) + line('wood1', 1, braces) + box('wood0', from, QUAY - 1, to - from, 2.4) + box('wood1', from, QUAY + 1.4, to - from, 1.8)
}

const rorbuer = () =>
  house([1314, QUAY, 17, 21, 16, 12, 'red', 'left', 'slate'], (cabin) => cabin.window('left', 0.5, 6).window('right', 0.3, 6, 4).window('right', 0.72, 6, 4, 6, false)) +
  house([1351, QUAY, 20, 16, 21, 14, 'ochre', 'left', 'slate'], (cabin) => cabin.window('left', 0.28, 8, 4.4).door('left', 0.7).window('left', 0.5, 24, 3.4, 4).window('right', 0.55, 8, 4.4), 0.7, [44, 10]) +
  house([1386, QUAY, 17, 9, 14, 11, 'red', 'left', 'turf'], (cabin) => cabin.window('left', 0.5, 5, 5.4, 5)) +
  house([1576, QUAY, 20, 22, 18, 14, 'white', 'left', 'slate'], (cabin) => cabin.window('left', 0.28, 7).door('left', 0.7, 5.6, 11, 'cabin').window('left', 0.5, 21, 4, 4.6)) +
  house([1524, QUAY, 34, 25, 29, 20, 'red', 'left', 'slate'], (barn) => barn.window('left', 0.18, 6, 5, 6).window('left', 0.82, 6, 5, 6).door('left', 0.5, 9.5, 13.5, 'wood1').window('left', 0.18, 20, 5).window('left', 0.5, 20, 5).window('left', 0.82, 20, 5, 6, false).window('left', 0.5, 33.5, 4.6, 5).window('right', 0.27, 6).window('right', 0.72, 6).window('right', 0.27, 20).window('right', 0.72, 20, 5, 6, false), 0.72, [36, 14]) +
  line('wood1', 1.6, 'M1505 579.5L1497 579') + line('roof', 0.7, 'M1498 579V597')

const boathouse = () => facet('wood1', [1420, 641], [1424, 623], [1443, 623], [1450, 641]) + line('wood0', 1.1, 'M1424 627H1444M1423 631.5H1446M1422 636H1448') +
  house([1444, 622, 23, 19, 12, 12, 'bare', 'left', 'turf'], (shed) => shed.door('left', 0.5, 14, 11.5, 'deep')) +
  facet('trim', [1425.5, 621.5], [1433, 618.6], [1433, 632], [1428.4, 629]) + facet('white1', [1440.5, 621.5], [1433, 618.6], [1433, 632], [1437.6, 629]) + facet('ochre0', [1426, 623.6], [1433, 621.4], [1433, 632], [1428.4, 629]) + facet('ochre1', [1440, 623.6], [1433, 621.4], [1433, 632], [1437.6, 629])

function flagpole(x, y) {
  const cross = `M${x + 0.6} ${y - 40}L${x + 16} ${y - 38.5}M${x + 5.6} ${y - 44.4}V${y - 34.6}`
  return line('trim', 1.1, `M${x} ${y}V${y - 46}`) + facet('cabin', [x + 0.6, y - 45], [x + 16, y - 43.5], [x + 16, y - 33.5], [x + 0.6, y - 35]) + line('trim', 3, cross) + line('roof', 1.4, cross)
}

const path = () => facet('cobble0/grass0/30', [1396, 626], [1406, 626], [1410, 614], [1418, 604], [1413, 594], [1424, 582], [1428, 573], [1420, 573], [1416, 581], [1405, 593], [1409, 603], [1401, 612]) +
  line('cobble1', 1.2, 'M1398 622H1407M1399 618H1408.5M1400.6 614H1410M1403 610H1412.5M1406 606.4H1416')

function waterline() {
  return facet('cobble1', [1168, 641], [1184, 634], [1212, 628], [1240, 623], [1268, 622], [1296, 627], [1302, 641]) +
    facet('cobble0', [1168, 641], [1184, 634], [1212, 628], [1218, 634], [1196, 641]) + facet('cobble0', [1240, 623], [1268, 622], [1258, 630], [1244, 641], [1228, 633]) +
    facet('shore1', [1391, 641], [1395, 628], [1410, 622], [1420, 630], [1425, 641]) + facet('cobble0', [1395, 628], [1410, 622], [1413, 629], [1401, 634]) + facet('cobble1', [1410, 622], [1420, 630], [1425, 641], [1411, 641], [1413, 629]) +
    facet('cobble1', [1446, 641], [1451, 629], [1464, 621], [1480, 625], [1480, 641]) + facet('cobble0', [1451, 629], [1464, 621], [1469, 627], [1457, 633]) + facet('shore1', [1469, 627], [1480, 625], [1480, 641], [1463, 641]) +
    facet('shore0', [1168, 641], [1180, 637.6], [1206, 638.6], [1240, 636.8], [1296, 638], [1296, 641]) + facet('shore0', [1391, 641], [1393, 636.5], [1408, 638], [1422, 636.6], [1424, 641]) + facet('shore0', [1447, 641], [1450, 636.4], [1464, 638], [1480, 636.6], [1480, 641])
}

function fishingBoat(x) {
  const at = (points) => points.map(([along, up]) => [x + along, 641 - up])
  return line('roof', 0.7, `M${x + 13} 604L${x + 1} 630M${x + 13} 604L${x + 44} 631`) + line('wood1', 1.3, `M${x + 13} 632V603M${x + 13} 612L${x + 3} 617`) +
    facet('trim', ...at([[21, 9], [21, 22], [31, 22], [31, 9]])) + facet('white1', ...at([[31, 9], [31, 22], [36, 21], [36, 9]])) + facet('cabin', ...at([[19.5, 22], [20, 24], [37, 23.4], [37.5, 21.4]])) +
    facet('window', ...at([[22.5, 15.5], [22.5, 19.5], [25.5, 19.5], [25.5, 15.5]])) + facet('window', ...at([[27, 15.5], [27, 19.5], [30, 19.5], [30, 15.5]])) +
    glow(x + 26, 623, 17) +
    facet('trim', ...at([[0, 14], [14, 9.4], [30, 8.8], [43, 10], [41, 0], [5, 0]])) + facet('cabin', ...at([[1.6, 9], [14, 5.6], [30, 5], [42.2, 6], [41, 0], [5, 0]])) + facet('roof', ...at([[3.6, 3.6], [16, 2.2], [41.6, 2.4], [41, 0], [5, 0]]))
}

function quayside() {
  const barrel = (x) => box('ochre1', x, QUAY - 7, 5, 6) + line('roof', 0.7, `M${x} 620H${x + 5}M${x} 622.6H${x + 5}`)
  const crates = box('wood0', 1392, 619, 6, 5) + box('wood1', 1394, 614.6, 5, 4.4) + box('wood0', 1549.6, 618.5, 6, 5.5)
  const lamp = (x) => line('roof', 1.1, `M${x} ${QUAY}V607h3.4`) + box('window', x + 2, 607, 3, 2.6) + glow(x + 3.5, 609, 22)
  const spill = `<path d="M1300 624.6h9M1316 624.6h5M1328 624.6h9M1354 624.6h7M1373 624.6h9M1490 624.6h9M1514 624.6h8M1528 624.6h17M1562 624.6h10" stroke="{window}" stroke-width="1.8" opacity="{lit}" stroke-opacity=".6"/>`
  return spill + barrel(1482) + barrel(1476.4) + crates + lamp(1472) + lamp(1331)
}

function fisherman(x) {
  return line('roof', 1.3, `M${x - 0.9} 624V619.6M${x + 0.9} 624V619.6`) + facet('ochre0', [x - 1.9, 620.4], [x - 1.6, 615.6], [x + 1.6, 615.6], [x + 1.9, 620.4]) + line('ochre1', 1.1, `M${x - 1.4} 616.2L${x - 4.2} 613.6M${x + 1.6} 616.4L${x + 2.4} 619.6`) +
    `<circle cx="${x}" cy="614" r="1.4" fill="{lip}"/>` + facet('cabin', [x - 1.7, 613.8], [x - 1.2, 612], [x + 1.2, 612], [x + 1.5, 613.8])
}

const laundry = () => line('wood0', 0.9, 'M1559 594V583M1585 590V578') + line('trim', 0.5, 'M1559 583.6Q1573 584.6 1585 578.6') +
  facet('trim', [1561.5, 584], [1566, 584], [1566.4, 589.6], [1561.4, 590]) + facet('ochre0', [1567.2, 584], [1570.4, 583.8], [1570.2, 587.6], [1567, 588]) + facet('cabin', [1571.6, 583.6], [1576, 582.8], [1576.6, 588.4], [1572, 589]) + facet('white1', [1577.4, 582.4], [1580.6, 581], [1581, 585.6], [1577.8, 586.4])

const sheep = (x, y, facing) => `<ellipse cx="${x}" cy="${y - 3.4}" rx="3.1" ry="2.1" fill="{trim}"/>` + box('roof', x + facing * 3.2 - 0.9, y - 5, 1.8, 2) + line('roof', 0.7, `M${x - 1.6} ${y - 2}v2M${x + 1.6} ${y - 2}v2`)
const flock = () => sheep(1452, 586, 1) + sheep(1461, 589, -1) + sheep(1441, 594, -1)

export function village(random) {
  return `<path d="${treeline(1000, 1330, (x) => 7 + 44 * ((x - 1000) / 330) ** 1.1, random)}" fill="{forest/tree0/35}"/>` +
    `<path d="${treeline(1052, 1240, (x) => 5 + 24 * ((x - 1052) / 188), random)}" fill="{tree0}"/>` +
    wood(firs(RIDGE_FIRS), 'tree0/forest/40', 'tree1') + hillside() + path() + church(1462, 571) + flock() + upperCabins() + laundry() + flagpole(1489, 580) + wood(firs(GARDEN_FIRS), 'tree0', 'tree1') + wood(firs(BIRCHES), 'turf1', 'turf0') +
    waterline() + fishRacks() + deck(1290, 1396, [1297, 1311, 1327, 1341, 1357, 1374, 1391]) + deck(1468, 1590, [1475, 1493, 1511, 1530, 1548, 1566, 1582]) + boathouse() + rorbuer() + quayside() + fisherman(1293.4) + fishingBoat(1246)
}
