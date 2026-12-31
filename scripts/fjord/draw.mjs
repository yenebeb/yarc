export const WIDTH = 1586, HEIGHT = 992, HORIZON = 640

export function seeded(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let bits = Math.imul(state ^ (state >>> 15), 1 | state)
    bits = (bits + Math.imul(bits ^ (bits >>> 7), 61 | bits)) ^ bits
    return ((bits ^ (bits >>> 14)) >>> 0) / 4294967296
  }
}
export const tenth = (value) => Math.round(value * 10) / 10
export const hundredth = (value) => Math.round(value * 100) / 100
export const pointList = (points) => points.map(([x, y]) => tenth(x) + ',' + tenth(y)).join(' ')
export const lerp = (from, to, amount) => [from[0] + (to[0] - from[0]) * amount, from[1] + (to[1] - from[1]) * amount]
export const lens = (x, y, width, height, opacity) => `<path transform="translate(${tenth(x)} ${tenth(y)})" d="M0 0q${tenth(width * 0.24)} ${tenth(-height)} ${tenth(width)} 0Q${tenth(width * 0.62)} ${tenth(-height * 0.45)} 0 ${tenth(height * 0.6)}Z" opacity="${hundredth(opacity)}"/>`

export const outlines = (shapes) => shapes.map((points) => `M${points.replaceAll(',', ' ')}Z`).join('')
export const stop = (offset, paint, opacity = 1) => `<stop offset="${offset}" stop-color="${paint}" stop-opacity="${opacity}"/>`
