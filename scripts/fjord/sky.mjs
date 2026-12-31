import { HEIGHT, HORIZON, tenth, seeded, stop, WIDTH } from './draw.mjs'

const BIG_DIPPER = [[1097, 259], [1058, 280], [1017, 226], [1038, 194], [1028, 148], [1025, 111], [987, 70]]
const NORTH_STAR = [1307, 162]
const SPARKLING = [[...NORTH_STAR, 0.95], [772, 236, 0.5], [446, 92, 0.44], [1512, 128, 0.42]]

function starryNight(random) {
  const faint = [], middling = [], bright = [], blue = []
  for (let number = 0; number < 90; number++) {
    const star = [random() * WIDTH, random() ** 1.35 * HORIZON * 0.9]
    const kind = random()
    ;(kind < 0.56 ? faint : kind < 0.8 ? middling : kind < 0.9 ? blue : bright).push(star)
  }
  const dots = (stars, size, paint, opacity) => `<path d="${stars.map(([x, y]) => `M${tenth(x)} ${tenth(y)}h0`).join('')}" stroke="${paint}" stroke-width="${size}" opacity="${opacity}"/>`
  const sparkles = SPARKLING.map(([x, y, size]) => `<path transform="translate(${x} ${y}) scale(${size})" d="M0-13C.8-3 3-.8 10 0 3 .8.8 3 0 13-.8 3-3 .8-10 0-3-.8-.8-3 0-13"/>`).join('')
  return `<g stroke-linecap="round" opacity="{stars}">${dots(faint, 1.5, '#dfe9ff', 0.5)}${dots(middling, 2.1, '#fffbe9', 0.7)}${dots(blue, 2.6, '#b9d2ff', 0.85)}${dots(bright, 2.9, '#fff6dc', 0.95)}${dots(BIG_DIPPER, 5, '#fffbe6', 1)}<g fill="#fffbe6">${sparkles}</g></g>`
}

const LIGHTS = '<defs>' +
  `<linearGradient id="sky-air" x2="0" y2="1">${stop(0, '{sky0}')}${stop(0.36, '{sky1}')}${stop(0.72, '{sky2}')}${stop(0.95, '{sky3}')}</linearGradient>` +
  `<radialGradient id="sky-sunlight">${stop(0, '{glowC}')}${stop(0.22, '{glowC}', 0.55)}${stop(0.55, '{glowC}', 0.18)}${stop(1, '{glowC}', 0)}</radialGradient>` +
  `<linearGradient id="sky-sun" x2="0" y2="1">${stop(0, '#fffdf0')}${stop(1, '{sunC}')}</linearGradient></defs>`

const SUN = '<g transform="translate({sunX} {sunY})"><circle r="{glowR}" fill="url(#sky-sunlight)" opacity="{glowS}"/>' +
  '<g transform="scale({sunR})" opacity="{sunS}"><circle r="2.35" fill="{glowC/sunC/50}" opacity=".12"/><circle r="1.5" fill="{glowC/sunC/50}" opacity=".24"/><circle r="1" fill="url(#sky-sun)"/></g></g>'

export function draw() {
  const air = `<rect width="${WIDTH}" height="${HORIZON}" fill="url(#sky-air)"/>`
  const water = `<rect y="${HORIZON}" width="${WIDTH}" height="${HEIGHT - HORIZON}" fill="{water1}"/>`
  return `${LIGHTS}${air}${starryNight(seeded(11))}${SUN}${water}`
}
