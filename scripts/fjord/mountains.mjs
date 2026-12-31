import { fill, HORIZON, stop, worn } from './draw.mjs'

const FOOT = HORIZON + 40

/** Each ridge from the far left to the far right; the sun sets in the gap between them. */
const FARTHEST = [
  [[430, 560], [520, 536], [604, 532], [668, 556], [708, 590], [742, 602], [780, FOOT], [430, FOOT]],
  [[868, FOOT], [900, 604], [948, 584], [1020, 548], [1090, 536], [1090, FOOT]]
]
const FAR = [[540, 470], [628, 478], [668, 508], [690, 560], [716, 590], [738, FOOT], [540, FOOT]]
const SUMMIT = [282, 152]
const LEFT_RIDGE = [[-20, 336], [70, 296], [118, 252], [168, 232], [232, 172]]
const RIGHT_RIDGE = [[318, 170], [364, 238], [410, 280], [446, 346], [490, 392], [522, 432]]
const SHOULDER = [[552, 418], [590, 430], [618, 480], [632, 548], [654, 596], [672, FOOT]]
const MOUNTAIN = [...LEFT_RIDGE, SUMMIT, ...RIGHT_RIDGE, ...SHOULDER, [-20, FOOT]]
const WALL = 'M940 680Q958 622 978 572L1016 488Q1034 446 1078 434L1200 404Q1250 392 1296 372L1400 336Q1440 322 1486 314L1620 296V680Z'
const CREST = 'M282 152Q262 236 296 320Q320 390 336 470Q354 560 366 680'
const SUNNY_SIDE = CREST + 'H672L654 596 632 548 618 480Q611 440 590 430T552 418Q530 420 522 432L490 392 446 346 410 280 364 238 318 170Z'

const SNOW = 'M168 232 178.2 222.4L221.8 181.6Q232 172 245 166.8L269 157.2Q282 152 294.5 158.3L305.5 163.7Q318 170 325.8 181.6L356.2 226.4Q364 238 374.3 247.4Q352 244 334 262Q314 282 292 262Q268 242 236 250Q198 256 168 232Z'

const SNOW_IN_SHADE = 'M168 232 178.2 222.4L221.8 181.6Q232 172 245 166.8L269 157.2Q276 154 282 154Q264 204 282 254Q264 243 236 250Q198 256 168 232Z'

const WATERFALL = 'M524 430Q526 530 523 641H534Q531 530 528 430Z'

const intoHaze = (name, top, paint) => `<linearGradient id="${name}" gradientUnits="userSpaceOnUse" x2="0" y1="${top}" y2="${HORIZON}">${paint}</linearGradient>`
const DEFS = '<defs>' + intoHaze('farthest', 530, stop(0, '{far}') + stop(1, '{haze}')) + intoHaze('far', 400, stop(0, '{mid}') + stop(1, '{mid/haze/60}')) +
  intoHaze('mountain-haze', 330, stop(0, '{haze}', 0) + stop(1, '{haze}', 0.32)) + `<clipPath id="mountain"><path d="${worn(MOUNTAIN)}"/></clipPath></defs>`


const hazy = (gradient, outline) => `<path fill="url(#${gradient})" d="${outline}"/>`

export const draw = () => DEFS + hazy('farthest', FARTHEST.map((ridge) => worn(ridge, 24)).join('')) + hazy('far', worn(FAR, 20) + WALL) +
  fill('wall~-4,5,4,150,360', worn(MOUNTAIN)) + `<g clip-path="url(#mountain)">${fill('wall~5,5,4,420,360', SUNNY_SIDE)}</g>` + fill('snow~2,6,4,280,200', SNOW) + fill('snow1', SNOW_IN_SHADE, ' opacity="0.3"') +
  fill('snow0', WATERFALL, ' opacity="{fall}"') + hazy('mountain-haze', worn(MOUNTAIN))
