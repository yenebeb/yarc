import { useEffect, useRef, useState } from 'react'
import { drawGlints, drawingBoard, drawLights, drawMirrored, drawWake, MIRROR_SCALE, MIRROR_SIZE } from './fjord-canvas'
import { HEIGHT, HORIZON, WIDTH, type FjordView } from './fjord-light'
import { SHIP, shipLeft, voyageNow } from './fjord-ship'

const FRAMES_PER_SECOND = 10
const OVERLAP = 12
const now = () => (Date.now() % 3_600_000) / 1000

async function rasterized(sources: string[], width: number, height: number, shownHeight = height) {
  const images = await Promise.all(sources.map(async (source) => {
    const image = new Image()
    image.src = source
    await image.decode()
    return image
  }))
  const board = drawingBoard(width * MIRROR_SCALE, shownHeight * MIRROR_SCALE)
  for (const image of images) board.getContext('2d')!.drawImage(image, 0, 0, width * MIRROR_SCALE, height * MIRROR_SCALE)
  return board
}

interface Boards {
  sky: HTMLCanvasElement
  clouds: HTMLCanvasElement
  land: HTMLCanvasElement
  ship?: HTMLCanvasElement
}

/** Draws the northern lights and the water's reflection: once for a still scene, ten times a second for a moving one. */
export function useLivingLight(pictures: { sky: string; clouds: string; mountains: string; shores: string; ship: string } | undefined, view: FjordView, play: boolean) {
  const stage = useRef<HTMLDivElement>(null), lights = useRef<HTMLCanvasElement>(null), mirror = useRef<HTMLCanvasElement>(null)
  const [boards, setBoards] = useState<Boards>()
  const sails = view.voyage !== undefined

  useEffect(() => {
    if (!pictures) return
    let stale = false
    void Promise.all([
      rasterized([pictures.sky], WIDTH, HEIGHT, HORIZON),
      rasterized([pictures.clouds], WIDTH, HEIGHT, HORIZON),
      rasterized([pictures.mountains, pictures.shores], WIDTH, HEIGHT, HORIZON),
      sails ? rasterized([pictures.ship], SHIP.width, SHIP.height, SHIP.above) : undefined
    ]).then(([sky, clouds, land, ship]) => stale || setBoards({ sky, clouds, land, ship }))
    return () => void (stale = true)
  }, [pictures, sails])

  useEffect(() => {
    if (!boards) return
    const above = drawingBoard(MIRROR_SIZE.width + 2 * OVERLAP, HORIZON * MIRROR_SCALE)
    const paint = above.getContext('2d')!
    const compose = () => {
      for (const board of [boards.sky, lights.current, boards.clouds, boards.land]) {
        if (!board) continue
        paint.globalAlpha = board === lights.current ? view.aurora : 1
        paint.drawImage(board, 0, 0, above.width, above.height)
      }
    }
    let frame = 0
    const draw = () => {
      const seconds = now()
      if (view.aurora && lights.current && frame++ % 2 === 0) {
        drawLights(lights.current, seconds)
        compose()
      }
      if (!mirror.current) return
      drawMirrored(mirror.current, { picture: above, left: -OVERLAP / MIRROR_SCALE, waterline: HORIZON, above: HORIZON }, seconds, 1.25)
      drawGlints(mirror.current, view.sunIsUp ? view.sun : view.moon, seconds)
      if (!boards.ship || view.voyage === undefined) return
      const left = shipLeft(play ? voyageNow(view.voyage) : view.voyage)
      drawMirrored(mirror.current, { picture: boards.ship, left, waterline: SHIP.waterline, above: SHIP.above }, seconds, 1.15)
      drawWake(mirror.current, { x: left + SHIP.amidships, waterline: SHIP.waterline, colour: String(view.look.rip0) }, seconds)
    }
    compose()
    draw()
    if (!play) return
    const frames = setInterval(() => {
      stage.current?.style.setProperty('--seconds', now().toFixed(2))
      draw()
    }, 1000 / FRAMES_PER_SECOND)
    return () => clearInterval(frames)
  }, [boards, view, play])

  return { stage, lights, mirror }
}
