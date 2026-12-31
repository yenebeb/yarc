import { n1, n2, seeded } from './draw.mjs'

const LOOP = 193

/** Streaks of falling water, twice the waterfall's height so they can slide down half of it without a seam. */
export function draw() {
  const random = seeded(5)
  let streaks = ''
  for (let streak = 0; streak < 26; streak++) {
    const left = n1(1 + random() * 43), top = n1(random() * LOOP), long = n1(16 + random() * 42), wide = n1(0.7 + random() * 1.3)
    const drop = (from) => `M${left} ${from}l${wide} ${n1(long * 0.6)}l${n1(-wide * 0.6)} ${n1(long * 0.4)}l${n1(-wide * 0.8)} ${n1(-long * 0.5)}Z`
    streaks += `<path d="${drop(top)}${drop(top + LOOP)}${drop(top - LOOP)}" fill="${streak % 3 ? '{snow0}' : '{wall0/snow1/50}'}" opacity="${n2(0.35 + random() * 0.5)}"/>`
  }
  return streaks
}
