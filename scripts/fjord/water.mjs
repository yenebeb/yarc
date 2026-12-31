import { W, H, HZ, seeded, lens } from './draw.mjs'

/** Lines and glints on the water, over the moving reflection. */
export function draw() {
  const random = seeded(47)
  const strokes = { light: '', dark: '' }
  for (let ripple = 0; ripple < 150; ripple++) {
    const depth = random() ** 1.5, tone = random() < 0.5 ? 'light' : 'dark'
    strokes[tone] += lens(random() * (W + 200) - 100, HZ + 6 + depth * (H - HZ - 10), (18 + 190 * depth) * (0.5 + random()), 1.2 + 3.4 * depth, 0.12 + 0.28 * random())
  }
  return `<rect y="${HZ - 1}" width="${W}" height="2.5" fill="{rip0}" opacity="0.35"/><g fill="{rip0}">${strokes.light}</g><g fill="{rip1}">${strokes.dark}</g>`
}
