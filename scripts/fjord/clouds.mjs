import { stop } from './draw.mjs'

/** Long thin streaks that taper off toward the middle. */
const CLOUDS = [
  'M930 150L1180 118 1330 112 1600 74V104L1420 124 1300 126 1352 134 1160 134Z',
  'M-20 70L130 56 270 58 400 38 330 56 250 70 300 76 120 78-20 94Z'
]

const LIGHTS = '<defs>' +
  `<radialGradient id="clouds-moonlight">${stop(0, '#ffeec4', 0.2)}${stop(0.35, '#dfe3e6', 0.08)}${stop(1, '#a8c4ee', 0)}</radialGradient></defs>`

const MOON = '<g transform="translate({moonX} {moonY})" opacity="{moonS}"><circle r="190" fill="url(#clouds-moonlight)"/>' +
  '<path d="M-31 9A32 32 0 0 0 27-18A37 37 0 0 1-31 9" fill="#ffe9b4"/></g>'

/** The moon and the clouds, apart from the sky so that the northern lights pass behind them. */
export const draw = () => `${LIGHTS}${MOON}<path d="${CLOUDS.join('')}" fill="{cloud}" opacity="{cloudS}"/>`
