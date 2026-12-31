import { HEIGHT, HORIZON, WIDTH } from './fjord-light.ts'

const LIGHTS_SCALE = 0.25
export const MIRROR_SCALE = 0.5
export const LIGHTS_SIZE = { width: Math.round(WIDTH * LIGHTS_SCALE), height: HORIZON * LIGHTS_SCALE }
export const MIRROR_SIZE = { width: WIDTH * MIRROR_SCALE, height: (HEIGHT - HORIZON) * MIRROR_SCALE }

export function drawingBoard(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

const RAY_HEIGHT = 64
let ray: HTMLCanvasElement | undefined

/** One ray of the northern lights: green at its foot, through teal, to violet high up. */
function rayPicture() {
  if (ray) return ray
  ray = drawingBoard(1, RAY_HEIGHT)
  const paint = ray.getContext('2d')!
  const colours = paint.createLinearGradient(0, 0, 0, RAY_HEIGHT)
  colours.addColorStop(0, 'rgb(122 92 255 / 0)')
  colours.addColorStop(0.3, 'rgb(98 120 240 / 0.16)')
  colours.addColorStop(0.6, 'rgb(52 208 190 / 0.4)')
  colours.addColorStop(0.86, 'rgb(84 255 170 / 0.85)')
  colours.addColorStop(0.95, 'rgb(190 255 214 / 0.8)')
  colours.addColorStop(1, 'rgb(190 255 214 / 0)')
  paint.fillStyle = colours
  paint.fillRect(0, 0, 1, RAY_HEIGHT)
  return ray
}

interface Curtain {
  from: number
  to: number
  foot: number
  slope: number
  sway: number
  height: number
  strength: number
  pace: number
}

const CURTAINS: Curtain[] = [
  { from: -80, to: 1240, foot: 372, slope: -0.13, sway: 46, height: 300, strength: 0.62, pace: 0.05 },
  { from: 560, to: 1700, foot: 330, slope: -0.09, sway: 40, height: 260, strength: 0.5, pace: 0.041 },
  { from: 60, to: 980, foot: 196, slope: -0.03, sway: 26, height: 170, strength: 0.3, pace: 0.063 }
]
const RAYS = 170

export function drawLights(canvas: HTMLCanvasElement, seconds: number) {
  const paint = canvas.getContext('2d')!
  const picture = rayPicture()
  paint.setTransform(1, 0, 0, 1, 0, 0)
  paint.clearRect(0, 0, canvas.width, canvas.height)
  paint.scale(LIGHTS_SCALE, LIGHTS_SCALE)
  paint.globalCompositeOperation = 'lighter'
  CURTAINS.forEach((curtain, index) => {
    const drift = seconds * curtain.pace, seed = index * 2.7
    const step = (curtain.to - curtain.from) / RAYS
    for (let number = 0; number < RAYS; number++) {
      const along = number / RAYS, turn = along * 9 + seed
      const fold = Math.sin(turn + drift * 3) * 34 + Math.sin(turn * 2.3 - drift * 4) * 18
      const left = curtain.from + number * step + fold
      const foot = curtain.foot + (left - curtain.from) * curtain.slope + curtain.sway * (Math.sin(turn * 0.7 + drift * 2) + 0.45 * Math.sin(turn * 1.9 - drift * 3))
      const glow = 0.5 + 0.3 * Math.sin(along * 13 + seed * 2 - drift * 7) + 0.2 * Math.sin(along * 31 - seed + drift * 11)
      const streak = 0.7 + 0.3 * Math.sin(along * 210 + drift * 9)
      const height = curtain.height * (0.55 + 0.6 * glow)
      paint.globalAlpha = Math.max(0, curtain.strength * glow * streak * Math.sin(Math.PI * along) ** 0.7)
      paint.drawImage(picture, left, foot - height, step * 2.4, height)
    }
  })
}


export interface Mirrored {
  picture: HTMLCanvasElement
  left: number
  /** Where the thing meets the water, and how much of the picture's height is above that line. */
  waterline: number
  above: number
}

/** Something standing in the water, seen in it: upside down, in thin slices that slide to and fro, more the nearer they are. */
export function drawMirrored(canvas: HTMLCanvasElement, { picture, left, waterline, above }: Mirrored, seconds: number, squash: number) {
  const paint = canvas.getContext('2d')!
  const { height } = canvas
  const line = (waterline - HORIZON) * MIRROR_SCALE, tall = above * MIRROR_SCALE
  for (let top = Math.round(line); top < height;) {
    const depth = top / height
    const thick = 1 + Math.round(depth * 3)
    const swell = Math.sin(top * 0.9 / (0.5 + depth) + seconds * 1.7) + 0.6 * Math.sin(top * 0.37 - seconds * 1.1)
    const row = tall - (top - line) * squash - thick + swell * 2.2 * depth
    if (row < 0) return
    paint.drawImage(picture, 0, Math.min(row, tall - thick), picture.width, thick, left * MIRROR_SCALE + swell * (0.4 + 5.5 * depth), top, picture.width, thick)
    top += thick
  }
}
