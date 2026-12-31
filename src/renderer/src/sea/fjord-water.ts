import { useEffect, useRef, useState } from 'react'
import { drawGlints, drawingBoard, drawLights, drawLightsOnWater, drawMirrored, drawWake, MIRROR_SCALE, MIRROR_SIZE, reflectionOf } from './fjord-canvas'
import { HEIGHT, HORIZON, WIDTH, type FjordView } from './fjord-light'
import { SHIP, shipLeft, voyageNow } from './fjord-ship'

const FRAMES_PER_SECOND = 10
const FRAMES_PER_DRAWING = 2
/** Room for the ship's reflection to blur into. */
const SHIP_MARGIN = 30
const now = () => performance.now() / 1000

async function rasterized(sources: string[], width: number, height: number, shownHeight: number, margin = 0) {
  const images = await Promise.all(sources.map(async (source) => {
    const image = new Image()
    image.src = source
    await image.decode()
    return image
  }))
  const board = drawingBoard((width + 2 * margin) * MIRROR_SCALE, shownHeight * MIRROR_SCALE)
  for (const image of images) board.getContext('2d')!.drawImage(image, margin * MIRROR_SCALE, 0, width * MIRROR_SCALE, height * MIRROR_SCALE)
  return board
}

interface Reflections {
  land: HTMLCanvasElement
  ship?: HTMLCanvasElement
}

/** Draws the northern lights and the water's reflection: once for a still scene, five times a second for a moving one. */
export function useLivingLight(pictures: { mountains: string; shores: string; ship: string } | undefined, view: FjordView, play: boolean) {
  const stage = useRef<HTMLDivElement>(null), lights = useRef<HTMLCanvasElement>(null), mirror = useRef<HTMLCanvasElement>(null)
  const [reflections, setReflections] = useState<Reflections>()
  const sails = view.voyage !== undefined, shade = String(view.look.deep)

  useEffect(() => {
    if (!pictures) return
    let stale = false
    void Promise.all([
      rasterized([pictures.mountains, pictures.shores], WIDTH, HEIGHT, HORIZON),
      sails ? rasterized([pictures.ship], SHIP.width, SHIP.height, SHIP.above, SHIP_MARGIN) : undefined
    ]).then(([land, ship]) => stale || setReflections({
      land: reflectionOf(land, { squash: 0.55, depth: 170, blur: 5, spill: 10, strength: 0.75, shade }),
      ship: ship && reflectionOf(ship, { squash: 0.6, depth: 150, blur: 4, spill: 0, strength: 0.5, shade })
    }))
    return () => void (stale = true)
  }, [pictures, sails, shade])

  useEffect(() => {
    if (!reflections) return
    const draw = () => {
      if (!mirror.current) return
      const seconds = now()
      mirror.current.getContext('2d')!.clearRect(0, 0, MIRROR_SIZE.width, MIRROR_SIZE.height)
      if (lights.current) {
        drawLights(lights.current, seconds)
        drawLightsOnWater(mirror.current, lights.current, view.aurora)
      }
      drawMirrored(mirror.current, { picture: reflections.land, left: 0, waterline: HORIZON }, seconds)
      drawGlints(mirror.current, view.sunIsUp ? view.sun : view.moon, seconds)
      if (!reflections.ship || view.voyage === undefined) return
      const left = shipLeft(play ? voyageNow(view.voyage) : view.voyage)
      drawMirrored(mirror.current, { picture: reflections.ship, left: left - SHIP_MARGIN, waterline: SHIP.waterline }, seconds)
      drawWake(mirror.current, { x: left + SHIP.amidships, waterline: SHIP.waterline, colour: String(view.look.rip0) }, seconds)
    }
    draw()
    if (!play) return
    let frame = 0
    const frames = setInterval(() => {
      stage.current?.style.setProperty('--seconds', now().toFixed(2))
      if (frame++ % FRAMES_PER_DRAWING === 0) draw()
    }, 1000 / FRAMES_PER_SECOND)
    return () => clearInterval(frames)
  }, [reflections, view, play])

  return { stage, lights, mirror }
}
