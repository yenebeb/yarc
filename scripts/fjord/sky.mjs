import { W, H, HZ, seeded, n1, n2 } from './draw.mjs'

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

const BIG_DIPPER = [[1097, 259], [1058, 280], [1017, 226], [1038, 194], [1028, 148], [1025, 111], [987, 70]]
const NORTH_STAR = [1307, 162]
/** Bright stars that sparkle: place and size. */
const SPARKLING = [[...NORTH_STAR, 0.95], [772, 236, 0.5], [446, 92, 0.44], [902, 66, 0.36], [1512, 128, 0.42], [640, 300, 0.3], [70, 48, 0.4], [1236, 232, 0.3], [716, 442, 0.26]]

const outlines = (shapes) => shapes.map((points) => `M${points.replaceAll(',', ' ')}Z`).join('')

/** The Milky Way rises out of the notch and leans over the great peak: its glowing patches (place, size, turn) and the brighter clumps in them. */
const MILKY_WAY = [[856, 560], [826, 250], [560, -40]]
const GLOWS = [[590, 0, 200, 120, 40], [700, 130, 230, 130, 55], [776, 280, 210, 110, 68], [836, 430, 170, 74, 78]]
const CLUMPS = ['470,0 548,14 604,58 588,64 640,96 600,92 546,56', '652,70 706,92 742,150 796,188 772,190 800,236 744,186 704,136 668,116', '600,120 662,162 690,214 736,262 700,250 716,284 660,220 640,170', '786,250 842,300 852,362 878,400 856,404 872,462 836,398 812,320', '742,312 780,356 800,420 822,452 796,440 770,392']
const smooth = (random) => (random() + random() + random()) / 1.5 - 1
const alongCurve = ([from, bend, to], along) => [0, 1].map((axis) => (1 - along) ** 2 * from[axis] + 2 * along * (1 - along) * bend[axis] + along ** 2 * to[axis])

function starryNight(random) {
  const faint = [], middling = [], bright = [], blue = []
  for (let number = 0; number < 210; number++) {
    const star = [random() * W, random() ** 1.35 * HZ * 0.9]
    const kind = random()
    ;(kind < 0.56 ? faint : kind < 0.8 ? middling : kind < 0.9 ? blue : bright).push(star)
  }
  const dust = [], brightDust = []
  for (let number = 0; number < 420; number++) {
    const along = random() ** 0.85, spread = 46 + 100 * along * (0.8 + 0.35 * Math.sin(along * 17)), [x, y] = alongCurve(MILKY_WAY, along)
    ;(random() < 0.8 ? dust : brightDust).push([x + smooth(random) * spread, y + smooth(random) * spread * 0.6])
  }
  const dots = (stars, size, paint, opacity) => `<path d="${stars.map(([x, y]) => `M${n1(x)} ${n1(y)}h0`).join('')}" stroke="${paint}" stroke-width="${size}" opacity="${opacity}"/>`
  const glows = GLOWS.map(([x, y, long, wide, turn]) => `<ellipse rx="${long}" ry="${wide}" transform="translate(${x} ${y}) rotate(${turn})"/>`).join('')
  const band = `<g opacity="{dark}"><g fill="url(#sky-milk)">${glows}</g><path d="${outlines(CLUMPS)}" fill="#a9c4ff" opacity=".06"/>${dots(dust, 1.1, '#cfe0ff', 0.55)}${dots(brightDust, 1.8, '#e9f0ff', 0.7)}</g>`
  const sparkles = SPARKLING.map(([x, y, size]) => `<path transform="translate(${x} ${y}) scale(${size})" d="M0-13C.8-3 3-.8 10 0 3 .8.8 3 0 13-.8 3-3 .8-10 0-3-.8-.8-3 0-13"/>`).join('')
  return `<g stroke-linecap="round" opacity="{stars}">${band}${dots(faint, 1.5, '#dfe9ff', 0.5)}${dots(middling, 2.1, '#fffbe9', 0.7)}${dots(blue, 2.6, '#b9d2ff', 0.85)}${dots(bright, 2.9, '#fff6dc', 0.95)}${dots(BIG_DIPPER, 5, '#fffbe6', 1)}<g fill="#fffbe6">${sparkles}</g></g>`
}

const stop = (offset, paint, opacity = 1) => `<stop offset="${offset}" stop-color="${paint}" stop-opacity="${opacity}"/>`

const LIGHTS = '<defs>' +
  `<linearGradient id="sky-air" x2="0" y2="1">${stop(0, '{sky0}')}${stop(0.36, '{sky1}')}${stop(0.72, '{sky2}')}${stop(0.95, '{sky3}')}</linearGradient>` +
  `<radialGradient id="sky-sunlight">${stop(0, '{glowC}')}${stop(0.22, '{glowC}', 0.55)}${stop(0.55, '{glowC}', 0.18)}${stop(1, '{glowC}', 0)}</radialGradient>` +
  `<linearGradient id="sky-sun" x2="0" y2="1">${stop(0, '#fffdf0')}${stop(1, '{sunC}')}</linearGradient>` +
  `<radialGradient id="sky-moonlight">${stop(0, '#ffeebb', 0.34)}${stop(0.3, '#cfdcea', 0.15)}${stop(1, '#a8c4ee', 0)}</radialGradient>` +
  `<linearGradient id="sky-moon" x2="0" y2="1">${stop(0, '#fffae0')}${stop(1, '#ffdc90')}</linearGradient>` +
  `<radialGradient id="sky-milk">${stop(0, '#a9c4ff', 0.2)}${stop(0.6, '#8fb0f0', 0.08)}${stop(1, '#8fb0f0', 0)}</radialGradient></defs>`

const SUN = '<g transform="translate({sunX} {sunY})"><circle r="{glowR}" fill="url(#sky-sunlight)" opacity="{glowS}"/>' +
  '<g transform="scale({sunR})" opacity="{sunS}"><circle r="2.35" fill="{glowC/sunC/50}" opacity=".12"/><circle r="1.5" fill="{glowC/sunC/50}" opacity=".24"/><circle r="1" fill="url(#sky-sun)"/></g></g>'

/** A thin crescent whose lit side looks down at where the sun went, with the rest of the disc faint in the light the earth sends back. */
const MOON = '<g transform="translate({moonX} {moonY})" opacity="{moonS}"><circle r="210" fill="url(#sky-moonlight)"/>' +
  '<circle r="38" fill="{sky1/snow1/34}"/><path d="M-4-27 6-30 17-23 15-14 3-12-6-18ZM-16-8-8-10-3-2-9 5-18 2ZM14-3 23-6 27 2 19 7Z" fill="{sky1/snow1/22}"/>' +
  '<path transform="rotate(118)" d="M0-38A38 38 0 0 1 0 38A44.5 44.5 0 0 0 0-38" fill="url(#sky-moon)"/></g>'

export function draw() {
  const air = `<rect width="${W}" height="${HZ}" fill="url(#sky-air)"/>`
  const water = `<rect y="${HZ}" width="${W}" height="${H - HZ}" fill="{water1}"/>`
  const clouds = Object.entries(CLOUDS).map(([paint, shapes]) => `<path d="${outlines(shapes)}" fill="{${paint}}"/>`).join('')
  return `${LIGHTS}${air}${starryNight(seeded(11))}${SUN}${MOON}<g opacity="{cloudS}">${clouds}</g>${water}`
}
