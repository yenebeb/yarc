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

/** The path of light from the gate to us: short slivers, close together far away and loose near us, on a soft shimmer. */
function lightPath(random) {
  let shimmer = '', sparkle = ''
  for (let down = 3; down < 345; down += 2.4 + down * 0.045) {
    const reach = 26 + down * 0.3
    for (let part = 0; part < 1 + random() * 1.6; part++) {
      const across = (random() + random() - 1) * reach * 1.1, wide = reach * (0.5 + random() * 1.1), lower = HORIZON + down + random() * down * 0.03
      shimmer += sliver(across, lower, wide * 1.5, 1.2 + down * 0.012, (0.5 - down / 900) * (0.6 + random() * 0.4))
      if (random() < 0.62) sparkle += sliver(across + (random() - 0.5) * wide * 0.4, lower + 0.5, wide * (0.35 + random() * 0.5), 0.8 + down * 0.007, 0.95 - down / 800)
    }
  }
  return `<g transform="translate({sunX} 0)" opacity="{pathS}"><g fill="{glowC}">${shimmer}</g><g fill="{glint}">${sparkle}</g></g>`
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
