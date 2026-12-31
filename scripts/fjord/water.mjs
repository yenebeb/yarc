import { WIDTH, HEIGHT, HORIZON, seeded, tenth, hundredth, lens } from './draw.mjs'

function flock(random, count, paint, strength) {
  let marks = ''
  for (let group = 0; group < count; group++) {
    const depth = random() ** 1.35, centre = random() * WIDTH, spread = 40 + 240 * depth
    for (let ripple = 0; ripple < 2 + random() * 4; ripple++) {
      const down = depth + (random() - 0.5) * 0.06 * (0.3 + depth)
      const top = HORIZON + 5 + Math.max(0, down) * (HEIGHT - HORIZON - 12)
      marks += lens(centre + (random() - 0.5) * spread, top, (12 + 120 * depth) * (0.4 + random()), 0.8 + 2.6 * depth, strength * (0.4 + 0.6 * random()))
    }
  }
  return `<g fill="{${paint}}">${marks}</g>`
}

const shoreline = (from, to) => `M${from} ${HORIZON}Q${tenth((from + to) / 2)} ${HORIZON + 3} ${to} ${HORIZON}Q${tenth((from + to) / 2)} ${HORIZON - 1} ${from} ${HORIZON}Z`

export function draw() {
  const random = seeded(47)
  const stop = (offset, opacity) => `<stop offset="${offset}" stop-color="{deep}" stop-opacity="${hundredth(opacity)}"/>`
  return `<defs><linearGradient id="water-depth" x2="0" y2="1">${stop(0, 0.06)}${stop(0.3, 0.22)}${stop(0.6, 0.62)}${stop(0.85, 0.92)}${stop(1, 1)}</linearGradient></defs>` +
    `<rect y="${HORIZON}" width="${WIDTH}" height="${HEIGHT - HORIZON}" fill="url(#water-depth)" opacity="{depthS}"/>` +
    `<path d="${shoreline(0, 640)}${shoreline(970, WIDTH)}" fill="{rip0}" opacity="0.5"/>` +
    flock(random, 7, 'rip1', 0.42) + flock(random, 8, 'rip0', 0.4)
}
