import { seeded } from './draw.mjs'
import { brokenReflection, facets, fill, placed, stroke, tongue } from './strokes.mjs'

/** The rocks lie below the height where the light climbs down the mountains, so they are lit as if they stood this high. */
const LIT_FROM = 250
const face = (right, up, near, points) => facets(`stone~${right},${up},${near},${Math.round(points[0][0])},${LIT_FROM}`, [points])
const faces = (sides) => sides.map((side) => face(...side)).join('')

const LEDGE_OUTLINE = [[-6, 868], [28, 856], [66, 855], [112, 866], [124, 880], [168, 886], [190, 899], [200, 911], [238, 920], [264, 934], [210, 942], [150, 952], [96, 966], [60, 996], [-6, 996]]
const LEDGE = [
  [-1, 3, 2, [[-6, 868], [28, 856], [66, 855], [46, 866], [-6, 879]]],
  [2, 4, 1, [[66, 855], [112, 866], [94, 873], [46, 866]]],
  [-1, 2, 2, [[46, 866], [94, 873], [40, 877], [-6, 887], [-6, 879]]],
  [-1, 0, 3, [[-6, 887], [40, 877], [50, 896], [-6, 909]]],
  [0, 0, 3, [[40, 877], [94, 873], [101, 889], [50, 896]]],
  [4, 1, 1, [[94, 873], [112, 866], [124, 880], [101, 889]]],
  [-2, 3, 2, [[-6, 909], [50, 896], [101, 889], [66, 908], [-6, 926]]],
  [2, 4, 1, [[101, 889], [124, 880], [168, 886], [190, 899], [132, 895]]],
  [0, 2, 2, [[101, 889], [132, 895], [190, 899], [150, 904], [84, 914], [66, 908]]],
  [-1, 3, 3, [[66, 908], [84, 914], [30, 928], [-6, 934], [-6, 926]]],
  [-1, 0, 3, [[-6, 934], [30, 928], [38, 953], [-6, 964]]],
  [-1, 1, 5, [[30, 928], [84, 914], [100, 933], [38, 953]]],
  [1, 0, 4, [[84, 914], [150, 904], [160, 923], [100, 933]]],
  [4, 1, 1, [[150, 904], [190, 899], [200, 911], [160, 923]]],
  [-2, 2, 2, [[-6, 964], [38, 953], [100, 933], [116, 939], [60, 968], [22, 996], [-6, 996]]],
  [-1, 2, 3, [[100, 933], [160, 923], [186, 931], [116, 939]]],
  [2, 4, 1, [[160, 923], [200, 911], [238, 920], [264, 934], [186, 931]]],
  [1, 2, 3, [[186, 931], [264, 934], [210, 938], [150, 946], [96, 960], [116, 939]]],
  [0, 1, 4, [[116, 939], [96, 960], [62, 978], [48, 996], [22, 996], [60, 968]]]
]
const BOULDER_OUTLINE = [[226, 976], [238, 957], [264, 947], [292, 950], [322, 966], [336, 978], [300, 984], [252, 986]]
const BOULDER = [
  [0, 4, 1, [[238, 957], [264, 947], [292, 950], [272, 958]]],
  [3, 3, 1, [[292, 950], [322, 966], [336, 978], [300, 973], [272, 958]]],
  [-2, 0, 3, [[238, 957], [272, 958], [258, 986], [226, 976]]],
  [1, 0, 3, [[272, 958], [300, 973], [336, 978], [300, 984], [258, 986]]]
]
const HALF_SUNK = [
  [0, 4, 1, [[286, 906], [302, 900], [324, 901], [312, 905]]],
  [3, 2, 1, [[324, 901], [343, 911], [312, 905]]],
  [0, 0, 3, [[286, 906], [312, 905], [343, 911], [306, 914], [276, 911]]]
]

const wet = () => facets('stone1/deep/70', [
  [[264, 934], [210, 938], [150, 946], [96, 960], [62, 978], [48, 996], [72, 996], [88, 981], [116, 967], [160, 955], [214, 946]],
  [[226, 976], [232, 967], [262, 976], [302, 977], [330, 973], [336, 978], [300, 984], [252, 986]]
])
const seaweed = () => facets('beak/stone1/62', [
  [[238, 932], [196, 937], [150, 943], [116, 951], [84, 964], [66, 974], [62, 979], [97, 962], [122, 957], [150, 949], [176, 945], [214, 940]],
  [[231, 968], [262, 976], [302, 977], [322, 974], [300, 973.5], [262, 972]]
], 0.75)

const cracks = () => stroke('stone1/deep/40', 1.6, 'M66 908L84 902 92 894M116 939L141 933 150 926M46 866L60 864 74 869M38 900L30 916', 0.6)

const foam = () => stroke('rip0', 1.6, 'M274 934Q246 947 214 950M203 953Q176 957 150 963L128 970M117 975Q98 983 84 996M222 980Q236 991 262 991M274 991Q312 990 342 980M272 914Q296 920 322 917', 0.65) +
  stroke('rip0', 1.2, 'M270 942h22M170 971h26M124 986h44M348 986h22M188 984h20M340 920h20', 0.45)

const CAIRN = [[0, 0, 17, 10], [2, -9.6, 12.5, 8.4], [-1.5, -17.6, 10, 7], [1, -24.2, 6.2, 5.4], [0, -29.2, 3.4, 4]]
const cairn = () => placed(44, 864, 1, CAIRN.map(([x, y, half, tall]) =>
  fill('stone1', `M${x - half} ${y - tall * 0.35}L${x - half * 0.7} ${y - tall}H${x + half * 0.6}L${x + half} ${y - tall * 0.5} ${x + half * 0.8} ${y}H${x - half * 0.8}Z`) +
  fill(`stone~3,2,1,44,${LIT_FROM}`, `M${x - half * 0.55} ${y - tall}H${x + half * 0.6}L${x + half} ${y - tall * 0.5} ${x + half * 0.8} ${y}H${x + half * 0.25}L${x + half * 0.3} ${y - tall * 0.6}Z`)).join(''))

const oystercatcher = () => placed(308, 901, 1,
  stroke('beak/cabin/40', 1.3, 'M-1 1V-6M2 1.5V-6') + fill('trim', 'M-8-10Q-4-4 4-6L9-9 2-11Z') +
  fill('post', 'M-7.5-10Q-8-13-8.5-16-9-20.5-5.5-20.5-2.5-20.5-2.5-17-2-14 3-13.5L14-8.5 4-9Q-3-9-7.5-10Z') +
  fill('beak/cabin/40', 'M-8.4-18.8L-17-17-8.3-16.8Z') + `<circle cx="-6.2" cy="-18.3" r=".9" fill="{beak/cabin/40}"/>`)

const lichen = () => stroke('beak/stone0/50', 2.2, 'M142 893l3 .5M150 896h2M136 891h.5M214 921l3 .5M206 917h1M96 870h2.5M103 868h1M272 953h2M281 955h.5', 0.7)

function grass(x, y, blades, tall, random) {
  let outline = ''
  for (let blade = 0; blade < blades; blade++) {
    const foot = x + blade * 2, lean = Math.round((random() - 0.35) * 11), height = Math.round(tall * (0.45 + random() * 0.6))
    outline += `M${foot} ${y}q${Math.round(lean * 0.2)}-${Math.round(height * 0.7)} ${lean}-${height}q${-Math.round(lean * 0.4)} ${Math.round(height * 0.5)} ${1.8 - lean} ${height}Z`
  }
  return outline
}

function heather(x, y, width, tall, random) {
  const sprigs = Array.from({ length: Math.round(width * tall / 9) }, () => {
    const across = random() * 2 - 1, height = random() * Math.sqrt(1 - across * across)
    return `M${Math.round(x + across * width / 2)} ${Math.round(y - 1 - height * tall)}l1-2.5`
  }).join('')
  return fill('tree1/stone1/35', `M${x - width / 2 - 2} ${y}Q${x - width * 0.45} ${y - tall * 0.9} ${x - width * 0.1} ${y - tall}T${x + width / 2 + 3} ${y}Z`) + stroke('heath', 1.7, sprigs) + stroke('heath/tree1/45', 1.7, sprigs.replace(/l1-2.5/g, 'm2 3l1-2'))
}

export function skerry() {
  const random = seeded(31)
  const under = tongue(60, 992, 150, 8) + tongue(100, 978, 130, 8) + tongue(170, 959, 110, 7) + brokenReflection(286, 988, 104, 10, random) + brokenReflection(310, 914, 62, 10, random)
  return fill('deep', under, 0.5) + faces(HALF_SUNK) + facets('stone0/stone1/60', [LEDGE_OUTLINE, BOULDER_OUTLINE]) + faces(LEDGE) + faces(BOULDER) +
    cracks() + lichen() + oystercatcher() + wet() + seaweed() + heather(12, 864, 30, 11, random) + fill('tree1', grass(-2, 866, 9, 20, random) + grass(108, 882, 8, 13, random) + grass(156, 905, 5, 10, random)) +
    heather(128, 884, 24, 8, random) + cairn() + foam()
}
