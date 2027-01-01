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

const NEAR_RAIL = [[20, 158], [24, 176], [36, 192], [58, 203], [92, 209], [126, 207], [154, 198], [174, 182], [188, 160]]
const FAR_RAIL = [[170, 182], [146, 190], [110, 195], [70, 194], [40, 187]]
const under = (drops) => NEAR_RAIL.map(([x, y], index) => [x + drops[index][0], y + drops[index][1]])
const GUNWALE = under([[-5, -3], [2, 5], [2, 7], [1, 8], [0, 8], [0, 8], [-1, 8], [1, 7], [5, 0]])
const WALE = under([[-5, -3], [5, 13], [6, 17], [3, 20], [0, 20], [-1, 20], [-5, 19], [-1, 16], [5, 0]])
const KEEL = [[36, 208], [50, 224], [72, 234], [132, 235], [154, 224], [172, 204]]

export const ship = () => path('deep', 'M30 236Q60 229 104 231T174 234Q150 240 126 239L162 244Q120 247 96 244L120 250Q84 253 62 247L84 243Q50 243 30 236Z', 0.5) +
  flat('hull1', [[...NEAR_RAIL.slice(1, -1), ...FAR_RAIL]]) + path('gilt', `M${FAR_RAIL.map((point) => point.join(' ')).join('L')}L40 185 70 191.5 110 192.5 146 187.5 170 180Z`) +
  path('hull1', 'M104 206L102 14H103.8L108 206ZM51 198L49.2 92H50.6L54 198Z') +
  sail([50, 94], [80, 130], [42, 140], [[28, 180], [48, 186], [76, 182]], ['canvas1', 'canvas0/canvas1/45', 'canvas0']) +
  sail([103, 16], [190, 92], [88, 120], [[72, 186], [100, 195], [132, 192], [162, 174]], ['canvas1', 'canvas0/canvas1/50', 'canvas0', 'canvas0/canvas1/12', 'canvas0/canvas1/45']) +
  flat('hull1', [[...WALE, ...[...KEEL].reverse()]]) + flat('hull0', [[...GUNWALE, ...[...WALE].reverse()]]) + flat('hull0/hull1/50', [[...GUNWALE.slice(6), ...WALE.slice(6).reverse()]]) +
  flat('gilt', [[...NEAR_RAIL, ...[...GUNWALE].reverse()]]) + path('rip0', 'M40 237Q70 242 100 241.5L60 239ZM124 242Q150 240 176 235L150 238Z', 0.7)
