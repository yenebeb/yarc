/** The scene is drawn 1586 wide and 992 high, with the water's edge at 640. */
export const W = 1586, H = 992, HZ = 640

export function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const n1 = (value) => Math.round(value * 10) / 10
export const n2 = (value) => Math.round(value * 100) / 100
export const P = (points) => points.map(([x, y]) => n1(x) + ',' + n1(y)).join(' ')
export const lerp = (from, to, amount) => [from[0] + (to[0] - from[0]) * amount, from[1] + (to[1] - from[1]) * amount]
export const poly = (points, paint, extra = '') => `<polygon points="${P(points)}" fill="{${paint}}"${extra}/>`

export function crag(points, random, amount = 0.06) {
  const out = [points[0]]
  for (let index = 1; index < points.length; index++) {
    const [ax, ay] = points[index - 1], [bx, by] = points[index]
    const push = (random() - 0.5) * 2 * amount
    out.push([(ax + bx) / 2 - (by - ay) * push, (ay + by) / 2 + (bx - ax) * push], points[index])
  }
  return out
}

export function snowline(from, to, level, random) {
  const out = [], direction = Math.sign(to[0] - from[0]) || 1
  let x = from[0], down = true
  while (true) {
    x += direction * (13 + random() * 24)
    if ((to[0] - x) * direction < 12) break
    const couloir = down && random() < 0.2
    out.push([x, level + (down ? (couloir ? 44 + random() * 46 : 8 + random() * 24) : -(5 + random() * 12))])
    down = !down
  }
  return out
}

export function shadedFaces(outline, peaks, base, lean, snowy, random) {
  const faces = []
  for (const peak of peaks) {
    const start = peak * 2, [x, y] = outline[start]
    if (y >= base - 6) continue
    const run = [[x, y]]
    let reachedBase = false
    for (let index = start + 1; index < outline.length; index++) {
      const [px, py] = outline[index - 1], [qx, qy] = outline[index]
      if (qy >= base) { run.push([px + (qx - px) * (base - py) / (qy - py), base]); reachedBase = true; break }
      run.push([qx, qy])
      if (index % 2 === 0 && index + 2 < outline.length && outline[index + 2][1] < qy) break
    }
    const last = run[run.length - 1], height = base - y
    let ridge = x + height * lean
    const face = [...run]
    if (reachedBase) ridge = Math.min(ridge, last[0] - 8)
    else face.push([Math.max(ridge + 10, last[0] - (base - last[1]) * 0.4), base])
    if (snowy) face.push(...snowline(face[face.length - 1], [ridge, base], base, random))
    face.push([ridge, base])
    for (let step = 2; step >= 1; step--) face.push([x + (ridge - x) * step / 3 + (step % 2 ? 1 : -1) * height * 0.03, y + height * step / 3])
    faces.push(face)
  }
  return faces
}

export function snowCaps(outline, level, random) {
  const caps = []
  let cap = null
  for (let index = 0; index < outline.length - 1; index++) {
    const from = outline[index], to = outline[index + 1]
    const fromIn = from[1] < level, toIn = to[1] < level
    const cross = () => [from[0] + (to[0] - from[0]) * (level - from[1]) / (to[1] - from[1]), level]
    if (fromIn && !cap) cap = [from]
    if (!fromIn && toIn) cap = [cross()]
    if (toIn) cap.push(to)
    if (fromIn && !toIn) { cap.push(cross()); caps.push(cap); cap = null }
  }
  if (cap) caps.push(cap)
  return caps.filter((points) => points.length > 2).map((points) => [...points, ...snowline(points[points.length - 1], points[0], level, random)])
}

export const heightAt = (points, x) => {
  for (let index = 1; index < points.length; index++) {
    const [ax, ay] = points[index - 1], [bx, by] = points[index]
    if ((x >= ax && x <= bx) || (x <= ax && x >= bx)) return ay + (by - ay) * (x - ax) / (bx - ax || 1)
  }
  return HZ
}

export const lens = (x, y, width, height, opacity) => `<path transform="translate(${n1(x)} ${n1(y)})" d="M0 0q${n1(width * 0.24)} ${n1(-height)} ${n1(width)} 0Q${n1(width * 0.62)} ${n1(-height * 0.45)} 0 ${n1(height * 0.6)}Z" opacity="${n2(opacity)}"/>`

/** Points written as one string each, as closed shapes in one path. */
export const outlines = (shapes) => shapes.map((points) => `M${points.replaceAll(',', ' ')}Z`).join('')
export const stop = (offset, paint, opacity = 1) => `<stop offset="${offset}" stop-color="${paint}" stop-opacity="${opacity}"/>`
