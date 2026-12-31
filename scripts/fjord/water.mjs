import { W, H, HZ, seeded, n1, n2, lens } from './draw.mjs'

/** Ripples come in flocks, larger and further apart toward the viewer. */
function flock(random, count, paint, strength) {
  let marks = ''
  for (let group = 0; group < count; group++) {
    const depth = random() ** 1.35, centre = random() * W, spread = 40 + 240 * depth
    for (let ripple = 0; ripple < 2 + random() * 4; ripple++) {
      const down = depth + (random() - 0.5) * 0.06 * (0.3 + depth)
      const top = HZ + 5 + Math.max(0, down) * (H - HZ - 12)
      marks += lens(centre + (random() - 0.5) * spread, top, (12 + 120 * depth) * (0.4 + random()), 0.8 + 2.6 * depth, strength * (0.4 + 0.6 * random()))
    }
  }
  return `<g fill="{${paint}}">${marks}</g>`
}

const shoreline = (from, to) => `M${from} ${HZ}Q${n1((from + to) / 2)} ${HZ + 3} ${to} ${HZ}Q${n1((from + to) / 2)} ${HZ - 1} ${from} ${HZ}Z`

/** What lies on the water, over the moving reflection: its own depth of colour, the bright edge along the shores, and ripples. */
export function draw() {
  const random = seeded(47)
  const stop = (offset, opacity) => `<stop offset="${offset}" stop-color="{deep}" stop-opacity="${n2(opacity)}"/>`
  return `<defs><linearGradient id="water-depth" x2="0" y2="1">${stop(0, 0.06)}${stop(0.3, 0.2)}${stop(0.65, 0.5)}${stop(1, 0.8)}</linearGradient></defs>` +
    `<rect y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#water-depth)" opacity="{depthS}"/>` +
    `<path d="${shoreline(0, 640)}${shoreline(970, W)}" fill="{rip0}" opacity="0.5"/>` +
    flock(random, 26, 'rip1', 0.42) + flock(random, 22, 'rip0', 0.4)
}
