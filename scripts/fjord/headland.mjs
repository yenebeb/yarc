import { P } from './draw.mjs'
import { fir, treeline, wood } from './firs.mjs'
import { Building } from './houses.mjs'

const facet = (paint, ...points) => `<polygon points="${P(points)}" fill="{${paint}}"/>`

const FAR_FIRS = [
  ['old', -4, 548, 108], ['full', 27, 548, 92], ['young', 60, 550, 52], ['young', 86, 554, 30], ['old', 117, 556, 86], ['full', 143, 563, 70], ['old', 172, 570, 78], ['young', 194, 576, 40], ['young', 236, 588, 30], ['young', 292, 604, 34]
]
const OLD_FIRS = [
  ['old', 13, 560, 142, 0.88], ['full', 42, 563, 88], ['bare', 65, 566, 104], ['old', 129, 572, 116, 0.92], ['full', 153, 576, 84], ['old', 184, 584, 58]
]
const YOUNG_FIRS = [
  ['young', -2, 578, 46], ['young', 29, 580, 30, 1.1], ['full', 112, 582, 46], ['young', 168, 588, 32, 1.1], ['young', 141, 588, 20]
]
const SHORE_FIRS = [
  ['windswept', 308, 612, 66, 0.92], ['young', 325, 617, 30], ['young', 293, 611, 20, 1.2], ['young', 356, 625, 18, 1.1]
]

const firs = (rows) => rows.map(([kind, x, y, height, width]) => fir(kind, x, y, height, 1, width))

function land() {
  return facet('forest', [380, 641], [392, 637], [470, 638.4], [540, 638], [606, 641]) + facet('grass1/shore0/55', [0, 641], [0, 540], [34, 538], [78, 546], [118, 550], [152, 562], [198, 572], [236, 586], [268, 592], [300, 604], [340, 611], [366, 623], [398, 629], [430, 641]) +
    facet('grass1', [0, 548], [40, 545], [84, 553], [120, 556], [150, 568], [200, 579], [236, 592], [270, 597], [302, 609], [338, 616], [300, 622], [236, 612], [180, 606], [96, 588], [40, 586], [0, 592]) +
    facet('grass0', [150, 568], [200, 579], [236, 592], [270, 597], [302, 609], [338, 616], [292, 613], [258, 604], [226, 602], [190, 588]) +
    facet('grass0', [0, 566], [52, 565], [100, 572], [122, 582], [88, 584], [24, 576], [0, 580])
}

function rocks() {
  return facet('shore1', [0, 641], [0, 592], [22, 588.5], [60, 590], [88, 603], [102, 621], [120, 641]) +
    facet('cobble1', [60, 590], [88, 603], [102, 621], [120, 641], [74, 641], [62, 616]) + facet('cobble0', [22, 588.5], [60, 590], [88, 603], [66, 607], [40, 599]) +
    facet('cobble0', [102, 621], [120, 641], [106, 641], [94, 628]) + facet('shore0', [40, 599], [66, 607], [62, 616], [74, 641], [66, 641], [55, 618], [36, 609], [14, 612], [0, 621], [0, 614], [14, 606]) +
    facet('grass1', [0, 592], [22, 588.5], [42, 587.5], [28, 594], [12, 594], [0, 600]) +
    facet('shore1', [124, 641], [129, 632], [142, 627], [156, 631], [163, 641]) + facet('cobble0', [142, 627], [156, 631], [163, 641], [152, 635]) +
    facet('shore1', [166, 641], [176, 628], [200, 619], [236, 617], [262, 626], [276, 641]) + facet('cobble1', [236, 617], [262, 626], [276, 641], [240, 641], [232, 629]) +
    facet('cobble0', [200, 619], [236, 617], [262, 626], [232, 629], [206, 625]) + facet('cobble1', [176, 628], [206, 625], [198, 632], [172, 634]) +
    facet('cobble0/grass1/35', [262, 641], [284, 635], [326, 634], [356, 641]) +
    facet('shore1', [340, 641], [347, 630], [362, 626], [376, 632], [386, 641]) + facet('cobble0', [362, 626], [376, 632], [386, 641], [368, 634]) +
    facet('cobble1', [392, 641], [398, 635], [408, 634.5], [416, 641]) + facet('cobble1', [440, 641], [447, 636], [456, 635.5], [464, 641]) + facet('cobble0', [456, 635.5], [464, 641], [457, 641], [452, 638]) + facet('cobble1', [472, 641], [476, 638.4], [481, 638.6], [484, 641]) +
    facet('shore0', [0, 641], [0, 636], [26, 638], [64, 636.6], [112, 638], [140, 637], [170, 636.4], [212, 638], [250, 636.8], [276, 641]) +
    `<path d="M276 638h5M290 637h4M299 639h7M312 637.4h4M323 639h6M336 638.6h3" stroke="{cobble0}" stroke-width="2.6" stroke-linecap="round"/>`
}

const pier = () => `<path d="M284 630.6H327M296 631V641M310 631V641M324 627V641" stroke="{wood1}" stroke-width="2"/><path d="M281 629H328" stroke="{wood0}" stroke-width="2.2"/>` +
  facet('boatIn', [327, 634], [332, 635.4], [346, 635.4], [351, 633.6]) + facet('trim', [327, 633.5], [332, 636], [346, 636], [351, 633], [347, 641], [331, 641]) + facet('cabin', [328.4, 636.4], [349.6, 636.4], [347, 641], [331, 641])

function hut() {
  const cabin = new Building({ x: 254, y: 606, left: 12, right: 24, wall: 12, paint: 'red' })
  const { gable, top } = cabin.roof({ front: 'left', rise: 8, kind: 'turf', over: 2.5 })
  cabin.window('right', 0.68, 4, 5, 5).door('right', 0.28, 5, 9)
  return cabin.walls() + gable + cabin.corners(1.1) + cabin.openings() + cabin.chimney(0.62, [44, 12], 6, 3.6) + top + `<path d="M278 607h11M279 604.4h9" stroke="{wood0}" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="0 2.8"/>`
}

function boulder(x, y, scale) {
  const at = (points) => points.map(([across, down]) => [x + across * scale, y + down * scale])
  return facet('shore1', ...at([[-10, 1], [-8, -5], [-2, -8], [2, -4], [4, 1]])) + facet('cobble0', ...at([[-2, -8], [5, -7], [10, -1], [2, -4]])) + facet('cobble1', ...at([[2, -4], [10, -1], [11, 1], [4, 1]]))
}

export function headland(random) {
  return `<path d="${treeline(388, 604, (x) => 8 + 36 * ((604 - x) / 216) ** 1.2, random)}" fill="{forest/tree0/35}"/>` +
    `<path d="${treeline(396, 560, (x) => 5 + 24 * ((560 - x) / 164), random)}" fill="{tree0}"/>` +
    wood(firs(FAR_FIRS), 'forest', 'tree1/forest/55') + land() + wood(firs(OLD_FIRS), 'tree0', 'tree1') + hut() + wood([fir('birch', 222, 603, 40, 1), fir('birch', 100, 586, 44, 1, 0.9), fir('birch', 91, 583, 32, 1)], 'turf1', 'turf0') + boulder(140, 606, 0.9) + boulder(222, 612, 0.6) + boulder(62, 584, 0.6) +
    wood(firs(YOUNG_FIRS), 'tree0', 'tree1/grass0/35') + wood(firs(SHORE_FIRS), 'tree0', 'tree1') + rocks() + pier()
}
