import { HORIZON, stop, WIDTH } from './draw.mjs'

const SMALL_STARS = [[64, 74], [402, 58], [486, 176], [548, 40], [628, 118], [690, 262], [742, 66], [838, 178], [884, 44], [934, 292], [1010, 112], [1088, 210], [1130, 52], [1216, 148], [1284, 268], [1330, 84], [1402, 196], [1466, 46], [1540, 232], [1118, 330], [590, 318], [30, 190]]
const BRIGHT_STARS = [[158, 108], [446, 262], [700, 180], [1052, 40], [1262, 38], [1376, 316], [1508, 122], [960, 196]]

const dots = (stars, size, opacity) => `<path d="${stars.map(([x, y]) => `M${x} ${y}h0`).join('')}" stroke="#f4f0e2" stroke-width="${size}" stroke-linecap="round" opacity="${opacity}"/>`

const LIGHTS = '<defs>' +
  `<linearGradient id="sky-air" x2="0" y2="1">${stop(0, '{sky0}')}${stop(0.38, '{sky1}')}${stop(0.74, '{sky2}')}${stop(1, '{sky3}')}</linearGradient>` +
  `<radialGradient id="sky-sunlight">${stop(0, '{glowC}', 0.8)}${stop(0.3, '{glowC}', 0.36)}${stop(0.62, '{glowC}', 0.1)}${stop(1, '{glowC}', 0)}</radialGradient></defs>`

const SUN = '<g transform="translate({sunX} {sunY})"><circle r="{glowR}" fill="url(#sky-sunlight)" opacity="{glowS}"/><circle r="{sunR}" fill="{sunC}" opacity="{sunS}"/></g>'

export const draw = () => `${LIGHTS}<rect width="${WIDTH}" height="${HORIZON + 1}" fill="url(#sky-air)"/>` +
  `<g opacity="{stars}">${dots(SMALL_STARS, 2, 0.5)}${dots(BRIGHT_STARS, 3, 0.8)}</g>${SUN}`
