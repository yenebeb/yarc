import { fill, HEIGHT, HORIZON, ripple, stop, WIDTH } from './draw.mjs'

const DARK_RIPPLES = [[150, 812, 150], [330, 874, 190], [60, 930, 230], [640, 916, 210], [860, 958, 260], [980, 742, 90]]
const LIGHT_RIPPLES = [[250, 756, 100], [420, 838, 150], [210, 900, 170], [500, 962, 220], [1090, 780, 70], [900, 804, 90]]

const ripples = (marks) => marks.map(([x, y, width]) => ripple(x, y, width, 2)).join('')

export const draw = () =>
  `<defs><linearGradient id="water-depth" x2="0" y2="1">${stop(0, '{sky3/water1/45}')}${stop(0.3, '{water1}')}${stop(1, '{deep}')}</linearGradient></defs>` +
  `<rect y="${HORIZON}" width="${WIDTH}" height="${HEIGHT - HORIZON}" fill="url(#water-depth)"/>` +
  fill('deep', ripples(DARK_RIPPLES), ' opacity="0.22"') + fill('rip0', ripples(LIGHT_RIPPLES), ' opacity="0.16"')
