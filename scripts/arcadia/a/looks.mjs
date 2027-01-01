const channels = (hex) => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16))
const mixed = (one, other, amount) => '#' + channels(one).map((value, index) => Math.round(value + (channels(other)[index] - value) * amount).toString(16).padStart(2, '0')).join('')

const MATERIALS = ['stone0', 'stone1', 'rock0', 'rock1', 'copper0', 'copper1', 'leaf0', 'leaf1']
const PLANES = { gate: 0.24, far: 0.6 }
const capital = (word) => word[0].toUpperCase() + word.slice(1)

/** Every plane further away has the same materials, mixed with the air in front of it. */
function withPlanes(look) {
  const planes = Object.entries(PLANES).flatMap(([plane, amount]) => MATERIALS.map((name) => [plane + capital(name), mixed(look[name], look.air, amount)]))
  return { ...look, ...Object.fromEntries(planes), gatePane: mixed(look.pane, look.air, PLANES.gate), farPane: mixed(look.pane, look.air, PLANES.far) }
}

export const LOOKS = {
  dawn: withPlanes({
    sky0: '#4a68a8', sky1: '#9aa4d0', sky2: '#f0c4bc', sky3: '#ffe6c2', late: 0, paving0: '#f4dcd0', paving1: '#8d86ac', haze: '#f9dccb', air: '#dcc3cf', cloud: '#e9bcc4', cloudLit: '#ffe0cf', water1: '#98a4c8', deep: '#2a3a68',
    stone0: '#ffe9d8', stone1: '#9a93b8', rock0: '#e8bfae', rock1: '#7a759f', copper0: '#a3c6bf', copper1: '#537a97', leaf0: '#7c8c84', leaf1: '#3c4a6c', pane: '#5a5880',
    sail0: '#fff0e2', sail1: '#d8b0b4', hull0: '#8a5a5c', hull1: '#3e3054', glowC: '#ffe2b0', gilt: '#f9cf96'
  }),
  day: withPlanes({
    sky0: '#2f83c9', sky1: '#6db6e2', sky2: '#bfe2e6', sky3: '#fbf0d4', late: 0, paving0: '#fbeed2', paving1: '#93a0ae', haze: '#eef3e6', air: '#c9dfe4', cloud: '#e6f1f2', cloudLit: '#ffffff', water1: '#4fa6ae', deep: '#115066',
    stone0: '#fff6e2', stone1: '#a3a7b4', rock0: '#eccf9f', rock1: '#8d8590', copper0: '#86cdb6', copper1: '#35808a', leaf0: '#7fa658', leaf1: '#285c52', pane: '#5d7488',
    sail0: '#fffaf0', sail1: '#d9d3cf', hull0: '#9a5b40', hull1: '#4a3140', glowC: '#fff8e0', gilt: '#f7c860'
  }),
  sunset: withPlanes({
    sky0: '#4b76a6', sky1: '#cfb0ac', sky2: '#ffc98a', sky3: '#ffe594', late: 0, paving0: '#f3c795', paving1: '#6c5680', haze: '#ffdc98', air: '#f5b98a', cloud: '#eda585', cloudLit: '#ffe0a0', water1: '#c48f83', deep: '#2e3160',
    stone0: '#ffe2ae', stone1: '#80628c', rock0: '#f3b982', rock1: '#5f4a70', copper0: '#a5bd9c', copper1: '#446b7d', leaf0: '#97904f', leaf1: '#3b4454', pane: '#64496c',
    sail0: '#fff0c4', sail1: '#f2ad78', hull0: '#8a4c3c', hull1: '#3a2840', glowC: '#ffc766', gilt: '#ffc879', lit: 0.95, window: '#ffdf8a'
  }),
  night: withPlanes({
    sky0: '#071230', sky1: '#102a55', sky2: '#1f4a78', sky3: '#3b6f98', late: 1, paving0: '#7f9bbd', paving1: '#223a5e', haze: '#3a6d92', air: '#22496f', cloud: '#2b5078', cloudLit: '#54809f', water1: '#163a60', deep: '#051028',
    stone0: '#a9c2dc', stone1: '#2c476d', rock0: '#5b7ea3', rock1: '#1b3354', copper0: '#5796a0', copper1: '#1a465f', leaf0: '#2b5a62', leaf1: '#0c2439', pane: '#14284a',
    sail0: '#93a8cc', sail1: '#52658f', hull0: '#37456a', hull1: '#16223f', glowC: '#ffe9a8', gilt: '#b09a78'
  }),
  golden: { sky0: '#4a8cc4', sky1: '#98c0d6', sky2: '#f4dcb8', sky3: '#ffeab0', haze: '#ffecc4', cloud: '#f6d8bc', cloudLit: '#fff3d4', water1: '#8fa8a6', glowC: '#fff0bc' },
  dusk: { late: 0.8, sky0: '#2b3f73', sky1: '#7a6f97', sky2: '#d98f8c', sky3: '#fbc08c', haze: '#d79f90', cloud: '#a8768e', cloudLit: '#d99a90', water1: '#6b6685', glowC: '#ffab72' },
  blueHour: { sky0: '#14234f', sky1: '#3a4b82', sky2: '#8a7a9f', sky3: '#dca096', haze: '#9a86a0', cloud: '#56608e', cloudLit: '#7d80a6', water1: '#3d4c78', glowC: '#eda690' }
}
