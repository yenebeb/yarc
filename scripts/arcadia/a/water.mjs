import { WIDTH, HEIGHT, HORIZON, seeded, tenth, hundredth, lens } from '../../fjord/draw.mjs'

function flock(random, count, paint, strength) {
  let marks = ''
  for (let group = 0; group < count; group++) {
    const depth = random() ** 1.3, centre = random() * WIDTH, spread = 40 + 260 * depth
    for (let ripple = 0; ripple < 2 + random() * 3; ripple++) {
      const top = HORIZON + 6 + Math.max(0, depth + (random() - 0.5) * 0.06 * (0.3 + depth)) * (HEIGHT - HORIZON - 12)
      marks += lens(centre + (random() - 0.5) * spread, top, (14 + 130 * depth) * (0.4 + random()), 0.8 + 2.4 * depth, strength * (0.4 + 0.6 * random()))
    }
  }
  return `<g fill="{${paint}}">${marks}</g>`
}

const shoreline = (from, to) => `M${from} ${HORIZON - 0.8}H${to}L${tenth((from + to) / 2)} ${HORIZON + 2}Z`

export function draw() {
  const random = seeded(71)
  const stop = (offset, opacity) => `<stop offset="${offset}" stop-color="{deep}" stop-opacity="${hundredth(opacity)}"/>`
  return `<defs><linearGradient id="water-depth" x2="0" y2="1">${stop(0, 0.04)}${stop(0.3, 0.2)}${stop(0.6, 0.52)}${stop(0.85, 0.82)}${stop(1, 0.94)}</linearGradient></defs>` +
    `<rect y="${HORIZON}" width="${WIDTH}" height="${HEIGHT - HORIZON}" fill="url(#water-depth)" opacity="{depthS}"/>` +
    `<path d="${shoreline(0, 754)}${shoreline(892, WIDTH)}" fill="{rip0}" opacity="0.5"/>` +
    flock(random, 6, 'rip1', 0.34) + flock(random, 7, 'rip0', 0.38)
}
