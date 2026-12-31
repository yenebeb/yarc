import { useEffect, useRef, useState } from 'react'
import { drawGlints, drawingBoard, drawLights, drawLightsOnWater, drawMirrored, drawWake, MIRROR_SCALE, MIRROR_SIZE, reflectionOf } from './fjord-canvas'
import { HEIGHT, HORIZON, WIDTH, type FjordView } from './fjord-light'
import { SHIP, shipLeft, voyageNow } from './fjord-ship'

const FRAMES_PER_SECOND = 10
const SHIP_BLUR_MARGIN = 30
const STILL_MOMENT = 18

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

export function useLivingLight(pictures: { mountains: string; shores: string; ship: string } | undefined, view: FjordView, voyage: number | undefined, play: boolean) {
  const stage = useRef<HTMLDivElement>(null), lights = useRef<HTMLCanvasElement>(null), mirror = useRef<HTMLCanvasElement>(null)
  const seconds = useRef(STILL_MOMENT)
  const [reflections, setReflections] = useState<Reflections>()
  const sails = voyage !== undefined, shade = String(view.look.deep)

  useEffect(() => {
    if (!pictures) return
    let stale = false
    void Promise.all([
      rasterized([pictures.mountains, pictures.shores], WIDTH, HEIGHT, HORIZON),
      sails ? rasterized([pictures.ship], SHIP.width, SHIP.height, SHIP.above, SHIP_BLUR_MARGIN) : undefined
    ]).then(([land, ship]) => stale || setReflections({
      land: reflectionOf(land, { squash: 0.72, depth: 260, blur: 7, spill: 10, strength: 0.75, shade }),
      ship: ship && reflectionOf(ship, { squash: 0.72, depth: 150, blur: 5, spill: 0, strength: 0.7, shade })
    }))
    return () => void (stale = true)
  }, [pictures, sails, shade])

  useEffect(() => {
    if (!reflections) return
    const draw = () => {
      if (!mirror.current) return
      mirror.current.getContext('2d')!.clearRect(0, 0, MIRROR_SIZE.width, MIRROR_SIZE.height)
      if (lights.current) {
        drawLights(lights.current, seconds.current)
        drawLightsOnWater(mirror.current, lights.current, view.aurora)
      }
      drawMirrored(mirror.current, { picture: reflections.land, left: 0, waterline: HORIZON }, seconds.current)
      drawGlints(mirror.current, view.sunIsUp ? view.sun : view.moon, seconds.current)
      if (!reflections.ship || voyage === undefined) return
      const left = shipLeft(voyageNow(voyage))
      drawMirrored(mirror.current, { picture: reflections.ship, left: left - SHIP_BLUR_MARGIN, waterline: SHIP.waterline }, seconds.current)
      drawWake(mirror.current, { x: left + SHIP.amidships, waterline: SHIP.waterline, colour: String(view.look.rip0) }, seconds.current)
    }
    draw()
    if (!play) return
    const framesPerDrawing = sails ? 2 : 4
    let frame = 0
    const frames = setInterval(() => {
      seconds.current += 1 / FRAMES_PER_SECOND
      stage.current?.style.setProperty('--seconds', seconds.current.toFixed(2))
      if (++frame % framesPerDrawing === 0) draw()
    }, 1000 / FRAMES_PER_SECOND)
    return () => clearInterval(frames)
  }, [reflections, view, voyage, sails, play])

  return { stage, lights, mirror }
}
