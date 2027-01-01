import { HEIGHT, HORIZON, WIDTH, hundredth, lens, seeded } from '../../fjord/draw.mjs'

const DEPTHS = [[0, 0.04], [0.3, 0.18], [0.6, 0.52], [0.85, 0.84], [1, 0.95]]

function ripples(random, count, paint, strength) {
  let marks = ''
  for (let group = 0; group < count; group++) {
    const depth = random() ** 1.3, centre = random() * WIDTH
    for (let ripple = 0; ripple < 2 + random() * 3; ripple++)
      marks += lens(centre + (random() - 0.5) * (40 + 220 * depth), HORIZON + 8 + depth * 330 + random() * 14 * depth, (14 + 120 * depth) * (0.4 + random()), 0.8 + 2.4 * depth, strength * (0.4 + 0.6 * random()))
  }
  return `<g fill="{${paint}}">${marks}</g>`
}

function pathOfLight(random) {
  let marks = ''
  for (let step = 0; step < 34; step++) {
    const depth = (step / 34) ** 1.5, width = (26 + 120 * depth) * (0.5 + random() * 0.8)
    marks += lens(822 - width / 2 + (random() - 0.5) * (26 + 90 * depth), HORIZON + 5 + depth * 320, width, 1.4 + 3.4 * depth, (0.9 - 0.6 * depth) * (0.6 + 0.4 * random()))
  }
  return `<g fill="{glint}" opacity="{path}">${marks}</g>`
}

export function water() {
  const random = seeded(23)
  const stops = DEPTHS.map(([offset, opacity]) => `<stop offset="${offset}" stop-color="{deep}" stop-opacity="${hundredth(opacity)}"/>`).join('')
  return `<defs><linearGradient id="water-depth" x2="0" y2="1">${stops}</linearGradient></defs>` +
    `<rect y="${HORIZON}" width="${WIDTH}" height="${HEIGHT - HORIZON}" fill="url(#water-depth)" opacity="{depthS}"/>` +
    `<path d="M0 639.4H732V641.4H0ZM908 639.4H${WIDTH}V641.4H908Z" fill="{rip0}" opacity="0.45"/>` +
    pathOfLight(random) + ripples(random, 6, 'deep', 0.3) + ripples(random, 7, 'rip0', 0.38)
}
