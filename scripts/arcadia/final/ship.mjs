import { flat, path } from './stone.mjs'

/** A tall curved sail in panels that run from its head to its foot; the light comes through the middle ones. */
function sail(head, luff, leech, foot, tones) {
  const share = (index) => index / tones.length
  const curve = (amount) => {
    const bend = [leech[0] + (luff[0] - leech[0]) * amount, leech[1] + (luff[1] - leech[1]) * amount]
    const place = amount * (foot.length - 1), before = Math.min(foot.length - 2, Math.floor(place))
    const end = [0, 1].map((axis) => foot[before][axis] + (foot[before + 1][axis] - foot[before][axis]) * (place - before))
    return Array.from({ length: 9 }, (_step, index) => {
      const down = index / 8
      return [0, 1].map((axis) => (1 - down) ** 2 * head[axis] + 2 * down * (1 - down) * bend[axis] + down ** 2 * end[axis])
    })
  }
  return tones.map((tone, index) => flat(tone, [[...curve(share(index)), ...curve(share(index + 1)).reverse()]])).join('')
}

// Seen from behind, a little to the right: the flat stern, and the side that runs on to the bow.
const RAIL = [[58, 189], [84, 194], [112, 194], [140, 188], [164, 177], [184, 161]]
const WATERLINE = [[166, 196], [150, 210], [124, 220], [96, 224], [68, 223]]
const STERN = [[32, 184], [58, 189], [68, 223], [46, 218], [37, 204]]
const FAR_RAIL = [[184, 161], [150, 172], [112, 178], [70, 181], [32, 184]]
const below = (drop) => RAIL.map(([x, y], index) => [x + drop * 0.24 - index * drop * 0.12, y + drop])

const ripples = () => path('deep', 'M36 219Q70 214 110 219T172 214Q156 222 138 222L164 227Q122 232 98 228L120 234Q84 238 62 231L82 227Q52 228 36 219Z', 0.5)
const hull = () => flat('hull1', [[...RAIL, ...FAR_RAIL], STERN]) + flat('hull0', [[...RAIL, ...WATERLINE]]) + flat('hull0/hull1/60', [[...below(13), ...WATERLINE]]) +
  flat('gilt', [[...RAIL, ...below(3.6).toReversed()], [[32, 184], [58, 189], [58.8, 192.6], [33, 187.5]]]) + path('window', 'M42 197l7 1.5 1.5 8-7-1.7Z', '{lit}')

export const ship = () => ripples() + path('hull1', 'M107.6 192L102 10H103.8L111.4 192ZM57 188L49.6 86H51L60 188Z') +
  sail([50, 90], [84, 128], [40, 138], [[26, 176], [46, 183], [78, 180]], ['canvas1', 'canvas0/canvas1/45', 'canvas0']) +
  sail([103, 14], [194, 88], [88, 118], [[76, 184], [102, 193], [134, 190], [168, 170]], ['canvas1', 'canvas0/canvas1/50', 'canvas0', 'canvas0/canvas1/12', 'canvas0/canvas1/45']) +
  hull() + path('rip0', 'M44 221Q72 226 100 225.5L64 223ZM122 223Q148 219 168 208L150 217Z', 0.7)
