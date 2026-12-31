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
  colours.addColorStop(0, 'rgb(150 80 255 / 0)')
  colours.addColorStop(0.28, 'rgb(120 104 250 / 0.18)')
  colours.addColorStop(0.55, 'rgb(48 196 200 / 0.38)')
  colours.addColorStop(0.82, 'rgb(60 245 150 / 0.86)')
  colours.addColorStop(0.93, 'rgb(130 255 176 / 0.8)')
  colours.addColorStop(1, 'rgb(60 245 150 / 0)')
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
const RAYS = 130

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

const waves = [
  { length: 19, pace: 1.5, share: 0.36 },
  { length: 8.3, pace: -2.3, share: 0.36 },
  { length: 3.7, pace: 3.4, share: 0.28 }
]

/** How the surface leans at a depth from 0, the far shore, to 1, right in front: long waves nearby are thin lines far away. */
function swellAt(depth: number, seconds: number, pass: number) {
  const distance = 260 / (depth + 0.12)
  return waves.reduce((sum, { length, pace, share }) => sum + share * Math.sin(distance * (1 + pass * 0.13) / length + seconds * pace + pass * 2.1), 0)
}

/** Something standing in the water, seen in it: upside down and sliding to and fro in slices, twice over so its edges stay soft. */
export function drawMirrored(canvas: HTMLCanvasElement, { picture, left, waterline, above }: Mirrored, seconds: number, squash: number) {
  const paint = canvas.getContext('2d')!
  const { height } = canvas
  const line = Math.round((waterline - HORIZON) * MIRROR_SCALE), tall = above * MIRROR_SCALE
  for (const pass of [0, 1]) {
    paint.globalAlpha = pass ? 0.45 : 1
    for (let top = line; top < height; top++) {
      const depth = top / height
      const swell = swellAt(depth, seconds, pass)
      const row = tall - (top - line) * squash - 2 + swell * (0.5 + 6 * depth)
      if (row < 0) break
      paint.drawImage(picture, 0, Math.min(row, tall - 1), picture.width, 1, left * MIRROR_SCALE + swell * (0.5 + 3.4 * depth), top, picture.width, 1)
    }
  }
  paint.globalAlpha = 1
}

/** A thin curved streak, the shape of every ripple and glint here. */
function sliver(paint: CanvasRenderingContext2D, left: number, top: number, width: number, thick: number) {
  paint.beginPath()
  paint.moveTo(left, top)
  paint.quadraticCurveTo(left + width * 0.4, top - thick * 2, left + width, top)
  paint.quadraticCurveTo(left + width * 0.6, top + thick, left, top)
  paint.fill()
}

const GLINTS = 130
const fraction = (value: number) => value - Math.floor(value)
const scatter = (value: number, salt: number) => fraction(Math.sin(value * 12.9898 + salt * 78.233) * 43758.5453)

/** The path of light under the sun or moon: glints that each flare and fade in their own time. */
export function drawGlints(canvas: HTMLCanvasElement, { x, colour, strength }: { x: number; colour: string; strength: number }, seconds: number) {
  const paint = canvas.getContext('2d')!
  const { height } = canvas
  paint.fillStyle = colour
  for (let number = 0; number < GLINTS; number++) {
    const life = fraction(number * 0.618) + seconds * (0.16 + 0.2 * fraction(number * 0.371))
    const turn = Math.floor(life) * GLINTS + number
    const depth = scatter(turn, 1) ** 1.8
    const across = (scatter(turn, 2) + scatter(turn, 3) - 1) * (26 + 120 * depth)
    const width = 7 + 34 * depth * (0.3 + scatter(turn, 4)), thick = 0.55 + 0.75 * depth
    const top = 3 + depth * height * 0.9, left = x * MIRROR_SCALE + across - width / 2
    paint.globalAlpha = strength * Math.sin(Math.PI * fraction(life)) * (1 - 0.3 * depth)
    sliver(paint, left, top, width, thick)
  }
  paint.globalAlpha = 1
}

const WAKE_LINES = 34
const BOW = -150, STERN = 128

/** Waves that run off the bow and fold out behind the ship, which sails to the left. */
export function drawWake(canvas: HTMLCanvasElement, { x, waterline, colour }: { x: number; waterline: number; colour: string }, seconds: number) {
  const paint = canvas.getContext('2d')!
  const line = (waterline - HORIZON) * MIRROR_SCALE
  paint.fillStyle = colour
  for (let number = 0; number < WAKE_LINES; number++) {
    const fromBow = number % 2 === 0
    const age = fraction(number / WAKE_LINES + seconds * 0.09)
    const back = (fromBow ? BOW : STERN) + age * (fromBow ? 620 : 420)
    const nearer = fromBow ? 2 + age * 62 : 1 + age * 18 * Math.sin(number)
    const width = (fromBow ? 26 : 34) + age * 90
    paint.globalAlpha = (1 - age) ** 1.3 * (fromBow ? 0.75 : 0.6)
    sliver(paint, (x + back) * MIRROR_SCALE, line + nearer * MIRROR_SCALE, width * MIRROR_SCALE, 1.6 - 0.7 * age)
    if (fromBow) sliver(paint, (x + back) * MIRROR_SCALE, line - nearer * 0.28 * MIRROR_SCALE, width * 0.8 * MIRROR_SCALE, 0.9 - 0.4 * age)
  }
  paint.globalAlpha = 0.85
  sliver(paint, (x + BOW - 14) * MIRROR_SCALE, line + 1, (STERN - BOW + 22) * MIRROR_SCALE, 1.1)
  paint.globalAlpha = 1
}
