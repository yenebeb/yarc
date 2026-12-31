import { fill, HEIGHT, HORIZON, ripple, rounded, stop, WIDTH } from './draw.mjs'

const DARK_RIPPLES = [[330, 766, 90], [372, 774, 130], [690, 792, 140], [170, 842, 220], [560, 872, 240], [390, 940, 300]]
const LIGHT_RIPPLES = [[560, 752, 120], [1000, 776, 110], [420, 816, 180], [820, 838, 150], [250, 900, 260], [700, 920, 260], [1110, 964, 280], [540, 978, 320]]

const ripples = (marks) => marks.map(([x, y, width]) => ripple(x, y, width, rounded(1.2 + (y - HORIZON) / 180))).join('')

export const draw = () =>
  `<defs><linearGradient id="water-depth" x2="0" y2="1">${stop(0, '{sky3/water1/45}')}${stop(0.3, '{water1}')}${stop(1, '{deep}')}</linearGradient></defs>` +
  `<rect y="${HORIZON}" width="${WIDTH}" height="${HEIGHT - HORIZON}" fill="url(#water-depth)"/>` +
  fill('deep', `M0 838Q260 812 560 836T1100 846T${WIDTH} 826V${HEIGHT}H0Z`, ' opacity="0.2"') +
  fill('deep', `M0 926Q320 884 700 912T${WIDTH} 896V${HEIGHT}H0Z`, ' opacity="0.3"') +
  fill('deep', ripples(DARK_RIPPLES), ' opacity="0.42"') + fill('rip0', ripples(LIGHT_RIPPLES), ' opacity="0.3"')
