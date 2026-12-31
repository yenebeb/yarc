import { fill, HORIZON, stop, worn } from './draw.mjs'

const FOOT = HORIZON + 40

/** Each ridge from the far left to the far right; the sun sets in the gap between them. */
const FARTHEST = [
  [[430, 560], [520, 536], [604, 532], [668, 556], [708, 590], [742, 602], [780, FOOT], [430, FOOT]],
  [[868, FOOT], [900, 604], [948, 584], [1020, 548], [1090, 536], [1090, FOOT]]
]
const FAR = [[607.6, 470], [676.6, 478], [708.9, 508], [727.4, 560], [749.5, 590], [768.3, FOOT], [607.6, FOOT]]
const SUMMIT = [397, 152]
const LEFT_RIDGE = [[-20, 336], [112, 296], [192, 252], [283, 232], [347, 172]]
const RIGHT_RIDGE = [[432, 170], [472, 238], [508, 280], [536, 346], [568, 392], [592, 432]]
const SHOULDER = [[618, 418], [646, 430], [668, 480], [680, 548], [698, 596], [712, FOOT]]
const MOUNTAIN = [...LEFT_RIDGE, SUMMIT, ...RIGHT_RIDGE, ...SHOULDER, [-20, FOOT]]
const WALL = 'M940 680Q958 622 978 572L1016 488Q1034 446 1078 434L1200 404Q1250 392 1296 372L1400 336Q1440 322 1486 314L1620 296V680Z'
const CREST = 'M397 152Q377 236 410.6 320Q433.7 390 447.7 470Q463.3 560 473.6 680'
const SUNNY_SIDE = CREST + 'H712L698 596 680 548 668 480Q662.5 440 646 430T618 418Q598.9 420 592 432L568 392 536 346 508 280 472 238 432 170Z'

const SNOW = 'M283 232 293.2 222.4L336.8 181.6Q347 172 360 166.8L384 157.2Q397 152 409.2 158.3L419.8 163.7Q432 170 438.8 181.6L465.2 226.4Q472 238 480.1 247.4Q461.6 244 445.9 262Q428.1 282 406.7 262Q383 242 351 250Q313 256 283 232Z'

const SNOW_IN_SHADE = 'M283 232 293.2 222.4L336.8 181.6Q347 172 360 166.8L384 157.2Q391 154 397 154Q379 204 397 254Q379 243 351 250Q313 256 283 232Z'

const WATERFALL = 'M593.7 430Q595.5 530 592.9 641H602.4Q599.8 530 597.2 430Z'

const intoHaze = (name, top, paint) => `<linearGradient id="${name}" gradientUnits="userSpaceOnUse" x2="0" y1="${top}" y2="${HORIZON}">${paint}</linearGradient>`
const DEFS = '<defs>' + intoHaze('farthest', 530, stop(0, '{far}') + stop(1, '{haze}')) + intoHaze('far', 400, stop(0, '{mid}') + stop(1, '{mid/haze/60}')) +
  intoHaze('mountain-haze', 330, stop(0, '{haze}', 0) + stop(1, '{haze}', 0.32)) + `<clipPath id="mountain"><path d="${worn(MOUNTAIN)}"/></clipPath></defs>`


const hazy = (gradient, outline) => `<path fill="url(#${gradient})" d="${outline}"/>`

export const draw = () => DEFS + hazy('farthest', FARTHEST.map((ridge) => worn(ridge, 24)).join('')) + hazy('far', worn(FAR, 20) + WALL) +
  fill('wall~-4,5,4,150,360', worn(MOUNTAIN)) + `<g clip-path="url(#mountain)">${fill('wall~5,5,4,420,360', SUNNY_SIDE)}</g>` + fill('snow~2,6,4,280,200', SNOW) + fill('snow1', SNOW_IN_SHADE, ' opacity="0.3"') +
  fill('snow0', WATERFALL, ' opacity="{fall}"') + hazy('mountain-haze', worn(MOUNTAIN))
