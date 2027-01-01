import { lerp, seeded } from '../../fjord/draw.mjs'
import { along, band, brokenReflection, fill, smooth, stroke } from '../../fjord/strokes.mjs'

export const BOAT_BOX = [0, 0, 200, 270]

const SHEER = [[28, 164], [37, 184], [57, 200], [86, 209], [114, 210], [142, 202], [163, 186], [177, 156]]
const KEEL = [[30, 166], [43, 199], [64, 221], [92, 230], [118, 231], [144, 223], [165, 201], [178, 158]]
const FAR_RAIL = SHEER.map(([x, y], index) => [x, y - [0, 3, 6, 7, 7, 6, 3, 0][index]])
const strake = (amount) => SHEER.map((point, index) => lerp(point, KEEL[index], amount))

const MAIN = { yard: [[80, 8], [112, 46], [140, 98], [160, 166]], leech: [[80, 8], [84, 66], [76, 130], [58, 190]], foot: [[58, 190], [92, 196], [128, 188], [160, 166]] }
const MIZZEN = { yard: [[40, 88], [58, 112], [72, 142], [80, 178]], leech: [[40, 88], [42, 122], [36, 152], [24, 182]], foot: [[24, 182], [44, 187], [62, 185], [80, 178]] }

/** Cloths run from the yard to the foot of the sail; the light shines through the middle ones. */
function sail({ yard, leech, foot }, tones) {
  const seam = (share) => {
    const top = along(yard, share), bottom = along(foot, share), belly = (1 - share) * share * 16
    return [top, [(top[0] * 2 + bottom[0]) / 3 - belly, (top[1] * 2 + bottom[1]) / 3], [(top[0] + bottom[0] * 2) / 3 - belly, (top[1] + bottom[1] * 2) / 3], bottom]
  }
  const seams = tones.map((_tone, index) => (index ? seam(index / tones.length) : leech))
  return tones.map((tone, index) => fill(tone, band(seams[index], seams[index + 1] ?? [yard.at(-1), yard.at(-1), yard.at(-1), yard.at(-1)]))).join('')
}

const inside = () => fill('hull1/deep/30', band(FAR_RAIL, SHEER)) + stroke('hull0', 1.4, smooth(FAR_RAIL))
const hull = () => fill('hull1', band(SHEER, KEEL)) + fill('hull0/hull1/50', band(SHEER, strake(0.74))) + fill('hull0', band(SHEER, strake(0.5))) + fill('gilt', band(strake(0.08), strake(0.2)))

const rigging = () => stroke('mast', 2.6, 'M108 209L104 34') + stroke('mast', 1.8, 'M60 199L57 104') +
  stroke('mast', 2.2, smooth([[76, 2], ...MAIN.yard.slice(1), [163, 176]])) + stroke('mast', 1.7, smooth([[37, 84], ...MIZZEN.yard.slice(1)])) +
  stroke('mast', 0.8, 'M104 36L166 168M104 36L50 186', 0.6)

function onWater() {
  const random = seeded(4)
  return fill('deep', brokenReflection(106, 229, 112, 24, random), 0.5) + fill('sail1', brokenReflection(100, 240, 58, 26, random), 0.55) +
    stroke('rip0', 1.3, 'M50 232Q78 240 112 238M128 236Q146 234 160 228M34 238h22M150 242h24', 0.7)
}

export const draw = () => onWater() + inside() + sail(MIZZEN, ['sail0/sail1/70', 'sail0/sail1/20', 'sail0/sail1/60']) +
  sail(MAIN, ['sail0/sail1/70', 'sail0/sail1/25', 'sail0', 'sail0/sail1/30', 'sail0/sail1/80']) + rigging() + hull()

const MOORING = { x: 856, waterline: 766 }, GATE = { x: 822, waterline: 645 }
const WATERLINE_SHARE = 230 / 200, MIDDLE_SHARE = 0.53, WIDTH_PER_DEPTH = 1.36

/** At anchor off the quay by day; out through the gate around sunset. */
export function boatAt(hours, { sunrise, sunset }) {
  const departure = sunset - 1.5, gone = sunset + 0.4
  if (hours < sunrise - 0.5 || hours > gone) return undefined
  const sailed = Math.max(0, (hours - departure) / (gone - departure)) ** 2.4
  const [middle, waterline] = ['x', 'waterline'].map((axis) => MOORING[axis] + (GATE[axis] - MOORING[axis]) * sailed)
  const width = (waterline - 640) * WIDTH_PER_DEPTH
  return { x: middle - width * MIDDLE_SHARE, y: waterline - width * WATERLINE_SHARE, width }
}
