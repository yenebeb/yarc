import { W, H, HZ, seeded, n1, n2, outlines, stop } from './draw.mjs'

const BIG_DIPPER = [[1097, 259], [1058, 280], [1017, 226], [1038, 194], [1028, 148], [1025, 111], [987, 70]]
const NORTH_STAR = [1307, 162]
/** Bright stars that sparkle: place and size. */
const SPARKLING = [[...NORTH_STAR, 0.95], [772, 236, 0.5], [446, 92, 0.44], [902, 66, 0.36], [1512, 128, 0.42], [640, 300, 0.3], [70, 48, 0.4], [1236, 232, 0.3], [716, 442, 0.26]]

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

const LIGHTS = '<defs>' +
  `<linearGradient id="sky-air" x2="0" y2="1">${stop(0, '{sky0}')}${stop(0.36, '{sky1}')}${stop(0.72, '{sky2}')}${stop(0.95, '{sky3}')}</linearGradient>` +
  `<radialGradient id="sky-sunlight">${stop(0, '{glowC}')}${stop(0.22, '{glowC}', 0.55)}${stop(0.55, '{glowC}', 0.18)}${stop(1, '{glowC}', 0)}</radialGradient>` +
  `<linearGradient id="sky-sun" x2="0" y2="1">${stop(0, '#fffdf0')}${stop(1, '{sunC}')}</linearGradient>` +
  `<radialGradient id="sky-milk">${stop(0, '#a9c4ff', 0.2)}${stop(0.6, '#8fb0f0', 0.08)}${stop(1, '#8fb0f0', 0)}</radialGradient></defs>`

const SUN = '<g transform="translate({sunX} {sunY})"><circle r="{glowR}" fill="url(#sky-sunlight)" opacity="{glowS}"/>' +
  '<g transform="scale({sunR})" opacity="{sunS}"><circle r="2.35" fill="{glowC/sunC/50}" opacity=".12"/><circle r="1.5" fill="{glowC/sunC/50}" opacity=".24"/><circle r="1" fill="url(#sky-sun)"/></g></g>'

export function draw() {
  const air = `<rect width="${W}" height="${HZ}" fill="url(#sky-air)"/>`
  const water = `<rect y="${HZ}" width="${W}" height="${H - HZ}" fill="{water1}"/>`
  return `${LIGHTS}${air}${starryNight(seeded(11))}${SUN}${water}`
}
