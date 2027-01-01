import { HEIGHT, HORIZON, hundredth, lens, seeded, tenth, WIDTH } from '../../fjord/draw.mjs'

function flock(random, count, paint, strength) {
  let marks = ''
  for (let group = 0; group < count; group++) {
    const depth = random() ** 1.35, centre = random() * WIDTH, spread = 40 + 240 * depth
    for (let ripple = 0; ripple < 2 + random() * 3; ripple++) {
      const top = HORIZON + 8 + Math.max(0, depth + (random() - 0.5) * 0.06 * (0.3 + depth)) * (HEIGHT - HORIZON - 16)
      marks += lens(centre + (random() - 0.5) * spread, top, (12 + 120 * depth) * (0.4 + random()), 0.8 + 2.4 * depth, strength * (0.4 + 0.6 * random()))
    }
  }
  return `<g fill="{${paint}}">${marks}</g>`
}

const sliver = (x, y, width, height, opacity) => `<path d="M${tenth(x - width / 2)} ${tenth(y)}Q${tenth(x)} ${tenth(y - height)} ${tenth(x + width / 2)} ${tenth(y)}Q${tenth(x)} ${tenth(y + height)} ${tenth(x - width / 2)} ${tenth(y)}Z" opacity="${hundredth(opacity)}"/>`

/** The path of light from the gate to us: slivers that grow wider and further apart. */
function lightPath(random) {
  let marks = ''
  for (let down = 4; down < 330; down += 3.5 + down * 0.055) {
    const width = (34 + down * 0.42) * (0.55 + random() * 0.75)
    marks += sliver((random() - 0.5) * (12 + down * 0.3), HORIZON + down, width, 1 + down * 0.007, 0.95 - down / 400)
  }
  return `<g transform="translate({sunX} 0)" fill="{glint}" opacity="{pathS}">${marks}</g>`
}

const shoreline = (from, to) => `M${from} ${HORIZON}Q${tenth((from + to) / 2)} ${HORIZON + 3} ${to} ${HORIZON}Q${tenth((from + to) / 2)} ${HORIZON - 1} ${from} ${HORIZON}Z`

export function water() {
  const random = seeded(47)
  const stop = (offset, opacity) => `<stop offset="${offset}" stop-color="{deep}" stop-opacity="${hundredth(opacity)}"/>`
  return `<defs><linearGradient id="water-depth" x2="0" y2="1">${stop(0, 0.06)}${stop(0.3, 0.2)}${stop(0.6, 0.55)}${stop(0.85, 0.88)}${stop(1, 1)}</linearGradient></defs>` +
    `<rect y="${HORIZON}" width="${WIDTH}" height="${HEIGHT - HORIZON}" fill="url(#water-depth)" opacity="{depthS}"/>` +
    `<path d="${shoreline(0, 746)}${shoreline(900, WIDTH)}" fill="{rip0}" opacity="0.5"/>` + lightPath(seeded(8)) +
    flock(random, 5, 'rip1', 0.35) + flock(random, 7, 'rip0', 0.38)
}
