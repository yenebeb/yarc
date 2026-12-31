import { HEIGHT, HORIZON, WIDTH } from './fjord-light.ts'

const LIGHTS_SCALE = 0.125
export const MIRROR_SCALE = 0.5
export const LIGHTS_SIZE = { width: Math.round(WIDTH * LIGHTS_SCALE), height: HORIZON * LIGHTS_SCALE }
export const MIRROR_SIZE = { width: WIDTH * MIRROR_SCALE, height: (HEIGHT - HORIZON) * MIRROR_SCALE }

export function drawingBoard(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

/** Two broad veils, each softer at its hem and its top than in between. */
const VEILS = [
  { from: 240, to: 1500, foot: 350, slope: -0.05, height: 330, strength: 0.62, pace: 0.05 },
  { from: 900, to: 1900, foot: 400, slope: -0.1, height: 300, strength: 0.46, pace: 0.037 }
]
const VEIL_COLOURS: [offset: number, colour: string][] = [
  [0, 'rgb(110 150 190 / 0)'], [0.4, 'rgb(96 176 180 / 0.28)'], [0.72, 'rgb(118 210 168 / 0.85)'], [0.84, 'rgb(140 220 176 / 0.8)'], [1, 'rgb(118 210 168 / 0)']
]

function veilColours(paint: CanvasRenderingContext2D) {
  const colours = paint.createLinearGradient(0, 0, 0, 1)
  for (const [offset, colour] of VEIL_COLOURS) colours.addColorStop(offset, colour)
  return colours
}

export function drawLights(canvas: HTMLCanvasElement, seconds: number) {
  const paint = canvas.getContext('2d')!
  paint.setTransform(1, 0, 0, 1, 0, 0)
  paint.clearRect(0, 0, canvas.width, canvas.height)
  paint.fillStyle = veilColours(paint)
  for (const { from, to, foot, slope, height, strength, pace } of VEILS) {
    const drift = seconds * pace
    for (let column = Math.floor(from * LIGHTS_SCALE); column < to * LIGHTS_SCALE; column++) {
      const along = (column / LIGHTS_SCALE - from) / (to - from)
      if (along < 0 || along > 1) continue
      const hem = foot + along * (to - from) * slope + 34 * Math.sin(along * 7 + drift) + 12 * Math.sin(along * 13 - drift * 1.4)
      const breath = 0.72 + 0.28 * Math.sin(along * 8 - drift * 1.7)
      paint.globalAlpha = strength * breath * Math.sin(Math.PI * along) ** 1.4
      paint.setTransform(1, 0, 0, height * breath * LIGHTS_SCALE, column, (hem - height * breath) * LIGHTS_SCALE)
      paint.fillRect(0, 0, 1, 1)
    }
  }
}

/** All the still water gives back of the northern lights: a faint wash of their colour. */
export function drawLightsOnWater(canvas: HTMLCanvasElement, lights: HTMLCanvasElement, strength: number) {
  const paint = canvas.getContext('2d')!
  paint.globalAlpha = 0.3 * strength
  paint.setTransform(1, 0, 0, -1, 0, canvas.height)
  paint.drawImage(lights, 0, 0, canvas.width, canvas.height)
  paint.resetTransform()
  paint.globalAlpha = 1
}

export interface Mirrored {
  picture: HTMLCanvasElement
  left: number
  /** Where the thing meets the water. */
  waterline: number
}

const SLICE = 2
/** How much wider a reflection is drawn, so that its swaying never shows a gap at the scene's edge. */
const SPARE = 4

/** Something seen in the water: slices of its picture that lean slowly to and fro, further apart toward the viewer. */
export function drawMirrored(canvas: HTMLCanvasElement, { picture, left, waterline }: Mirrored, seconds: number) {
  const paint = canvas.getContext('2d')!
  const line = Math.round((waterline - HORIZON) * MIRROR_SCALE)
  for (let row = 0; row < picture.height; row += SLICE) {
    const sway = (0.4 + row / 60) * Math.sin(row / (4 + row / 14) - seconds * 0.5)
    paint.drawImage(picture, 0, row, picture.width, SLICE, left * MIRROR_SCALE - SPARE + sway, line + row, picture.width + 2 * SPARE, SLICE)
  }
}

interface Water {
  squash: number
  depth: number
  blur: number
  /** How far the picture is drawn past the board's sides, so that the blur doesn't fade it there. */
  spill: number
  strength: number
  shade: string
}

/** The picture of something above the water as the water shows it: upside down, squashed, blurred and gone after a while. */
export function reflectionOf(picture: HTMLCanvasElement, { squash, depth, blur, spill, strength, shade }: Water) {
  const board = drawingBoard(picture.width, depth * MIRROR_SCALE)
  const paint = board.getContext('2d')!
  paint.filter = `blur(${blur}px)`
  paint.setTransform(1, 0, 0, -squash, 0, picture.height * squash - blur)
  paint.drawImage(picture, -spill, 0, picture.width + 2 * spill, picture.height)
  paint.resetTransform()
  paint.filter = 'none'
  paint.globalCompositeOperation = 'source-atop'
  paint.globalAlpha = 0.4
  paint.fillStyle = shade
  paint.fillRect(0, 0, board.width, board.height)
  paint.globalAlpha = 1
  const fade = paint.createLinearGradient(0, 0, 0, board.height)
  for (const [offset, share] of [[0, 1], [0.35, 0.8], [0.7, 0.3], [1, 0]]) fade.addColorStop(offset, `rgb(0 0 0 / ${share * strength})`)
  paint.globalCompositeOperation = 'destination-in'
  paint.fillStyle = fade
  paint.fillRect(0, 0, board.width, board.height)
  return board
}

function streak(paint: CanvasRenderingContext2D, left: number, top: number, width: number, thick: number) {
  paint.beginPath()
  paint.moveTo(left, top)
  paint.quadraticCurveTo(left + width * 0.5, top - thick, left + width, top)
  paint.quadraticCurveTo(left + width * 0.5, top + thick, left, top)
  paint.fill()
}

const GLINTS = 34
const fraction = (value: number) => value - Math.floor(value)
const scatter = (value: number, salt: number) => fraction(Math.sin(value * 12.9898 + salt * 78.233) * 43758.5453)

/** The narrow path of light under the sun or moon: a soft glow, and a few streaks that slowly come and go. */
export function drawGlints(canvas: HTMLCanvasElement, { x, colour, strength }: { x: number; colour: string; strength: number }, seconds: number) {
  if (!strength) return
  const paint = canvas.getContext('2d')!
  const { height } = canvas, centre = x * MIRROR_SCALE
  paint.fillStyle = colour
  for (let number = 0; number < GLINTS; number++) {
    const life = fraction(number * 0.618) + seconds * 0.05
    const turn = Math.floor(life) * GLINTS + number
    const depth = (number + scatter(turn, 1)) / GLINTS
    const width = (14 + 30 * depth) * (0.6 + 0.8 * scatter(turn, 2))
    const across = (scatter(turn, 3) - 0.5) * (12 + 46 * depth)
    paint.globalAlpha = strength * 0.7 * Math.sin(Math.PI * fraction(life)) * (1 - depth) ** 0.8
    streak(paint, centre + across - width / 2, 3 + depth ** 1.5 * height * 0.8, width, 0.9 + depth)
  }
  const glow = paint.createRadialGradient(0, 0, 0, 0, 0, 1)
  glow.addColorStop(0, colour)
  glow.addColorStop(1, colour + '00')
  paint.globalAlpha = strength * 0.28
  paint.fillStyle = glow
  paint.setTransform(44, 0, 0, height * 0.7, centre, 0)
  paint.fillRect(-1, 0, 2, 1)
  paint.resetTransform()
  paint.globalAlpha = 1
}

const WAKE_LINES = 14
const BOW = -150, STERN = 128

/** Waves that run off the bow and fold out behind the ship, which sails to the left. */
export function drawWake(canvas: HTMLCanvasElement, { x, waterline, colour }: { x: number; waterline: number; colour: string }, seconds: number) {
  const paint = canvas.getContext('2d')!
  const line = (waterline - HORIZON) * MIRROR_SCALE
  paint.fillStyle = colour
  for (let number = 0; number < WAKE_LINES; number++) {
    const age = fraction(number / WAKE_LINES + seconds * 0.04)
    paint.globalAlpha = 0.45 * Math.sin(Math.PI * age ** 0.6)
    streak(paint, (x + BOW + age * 560) * MIRROR_SCALE, line + (2 + age * 44) * MIRROR_SCALE, (40 + age * 110) * MIRROR_SCALE, 1.2)
  }
  paint.globalAlpha = 0.5
  streak(paint, (x + BOW - 14) * MIRROR_SCALE, line + 1, (STERN - BOW + 22) * MIRROR_SCALE, 1.2)
  paint.globalAlpha = 1
}
