import { outlines, stop } from './draw.mjs'

/** Wind-swept shards that fan out from the notch, thick at the picture's edge, laid over each other like feathers: the shaded ones at the back, the sunlit ones on top. */
const CLOUDS = {
  cloudSh: [
    '1586,66 1500,82 1404,90 1318,112 1184,150 1258,144 1106,198 1262,160 1384,118 1444,112 1416,128 1586,102',
    '250,0 360,24 470,32 610,80 500,64 566,92 440,60 330,38 190,0'
  ],
  cloud: [
    '1586,22 1478,52 1376,66 1290,100 1140,138 1232,132 1036,192 1216,160 1330,118 1420,100 1388,118 1500,94 1586,84',
    '1586,176 1500,200 1420,206 1330,246 1190,276 1270,268 1108,316 1290,288 1400,250 1586,226',
    '0,112 96,110 206,122 318,158 424,172 552,218 462,208 610,262 414,226 300,190 196,158 236,178 92,146 0,140',
    '690,513 800,495 872,494 846,488 1014,460 920,487 966,486 850,507 780,505',
    '0,172 74,178 150,206 92,204 0,196',
    '846,537 930,527 1026,522 940,535'
  ],
  cloudLit: [
    '1586,-4 1490,24 1420,34 1338,64 1226,92 1300,88 1196,118 1330,92 1428,62 1586,40',
    '1586,160 1500,186 1440,190 1366,222 1284,242 1346,238 1286,256 1400,230 1500,206 1586,192',
    '936,158 1050,120 1026,133 1172,82 1096,118 1022,142',
    '0,58 84,60 176,70 268,108 366,128 306,128 430,170 288,146 186,110 90,92 150,110 0,94',
    '310,0 380,12 480,22 556,50 470,40 360,20 270,0',
    '574,450 664,462 644,454 790,478 700,474 640,466'
  ]
}

const MOONLIGHT = '<defs>' +
  `<radialGradient id="clouds-moonlight">${stop(0, '#ffeebb', 0.34)}${stop(0.3, '#cfdcea', 0.15)}${stop(1, '#a8c4ee', 0)}</radialGradient>` +
  `<linearGradient id="clouds-moon" x2="0" y2="1">${stop(0, '#fffae0')}${stop(1, '#ffdc90')}</linearGradient></defs>`

/** A thin crescent whose lit side looks down at where the sun went, with the rest of the disc faint in the light the earth sends back. */
const MOON = '<g transform="translate({moonX} {moonY})" opacity="{moonS}"><circle r="210" fill="url(#clouds-moonlight)"/>' +
  '<circle r="38" fill="{sky1/snow1/34}"/><path d="M-4-27 6-30 17-23 15-14 3-12-6-18ZM-16-8-8-10-3-2-9 5-18 2ZM14-3 23-6 27 2 19 7Z" fill="{sky1/snow1/22}"/>' +
  '<path transform="rotate(118)" d="M0-38A38 38 0 0 1 0 38A44.5 44.5 0 0 0 0-38" fill="url(#clouds-moon)"/></g>'

/** The moon and the clouds, apart from the sky so that the northern lights pass behind them. */
export function draw() {
  const clouds = Object.entries(CLOUDS).map(([paint, shapes]) => `<path d="${outlines(shapes)}" fill="{${paint}}"/>`).join('')
  return `${MOONLIGHT}${MOON}<g opacity="{cloudS}">${clouds}</g>`
}
