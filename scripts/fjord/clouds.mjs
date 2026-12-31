import { stop } from './draw.mjs'

/** Long thin streaks that taper off toward the middle. */
const CLOUDS = [
  'M1030 258Q1240 216 1420 212Q1530 209 1600 198V212Q1500 226 1400 227Q1210 232 1030 258Z',
  'M-20 84Q110 62 230 66Q330 68 420 50Q330 84 220 83Q100 82-20 98Z'
]

const LIGHTS = '<defs>' +
  `<radialGradient id="clouds-moonlight">${stop(0, '#ffeec4', 0.2)}${stop(0.35, '#dfe3e6', 0.08)}${stop(1, '#a8c4ee', 0)}</radialGradient></defs>`

const MOON = '<g transform="translate({moonX} {moonY})" opacity="{moonS}"><circle r="190" fill="url(#clouds-moonlight)"/>' +
  '<path d="M-31 9A32 32 0 0 0 27-18A37 37 0 0 1-31 9" fill="#ffe9b4"/></g>'

/** The moon and the clouds, apart from the sky so that the northern lights pass behind them. */
export const draw = () => `${LIGHTS}${MOON}<path d="${CLOUDS.join('')}" fill="{cloud}" opacity="{cloudS}"/>`
