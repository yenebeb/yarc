import { tenth, hundredth, seeded } from './draw.mjs'

const LOOP = 193

export function draw() {
  const random = seeded(5)
  let streaks = ''
  for (let streak = 0; streak < 26; streak++) {
    const left = tenth(1 + random() * 43), top = tenth(random() * LOOP), long = tenth(16 + random() * 42), wide = tenth(0.7 + random() * 1.3)
    const drop = (from) => `M${left} ${from}l${wide} ${tenth(long * 0.6)}l${tenth(-wide * 0.6)} ${tenth(long * 0.4)}l${tenth(-wide * 0.8)} ${tenth(-long * 0.5)}Z`
    streaks += `<path d="${drop(top)}${drop(top + LOOP)}${drop(top - LOOP)}" fill="${streak % 3 ? '{snow0}' : '{wall0/snow1/50}'}" opacity="${hundredth(0.35 + random() * 0.5)}"/>`
  }
  return streaks
}
