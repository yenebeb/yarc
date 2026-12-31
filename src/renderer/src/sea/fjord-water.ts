import { useEffect, useRef, useState, type RefObject } from 'react'
import { drawingBoard, drawLights, drawMirrored, MIRROR_SCALE, MIRROR_SIZE } from './fjord-canvas'
import { HEIGHT, HORIZON, WIDTH, type FjordView } from './fjord-light'
import { SHIP, shipLeft } from './fjord-ship'

const FRAMES_PER_SECOND = 12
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
  land: HTMLCanvasElement
  ship?: HTMLCanvasElement
}

/** Draws the northern lights and the water's reflection: once for a still scene, twelve times a second for a moving one. */
export function useLivingLight(pictures: { sky: string; mountains: string; shores: string; ship: string } | undefined, view: FjordView, play: boolean) {
  const lights = useRef<HTMLCanvasElement>(null), mirror = useRef<HTMLCanvasElement>(null)
  const [boards, setBoards] = useState<Boards>()
  const sails = view.voyage !== undefined

  useEffect(() => {
    if (!pictures) return
    let stale = false
    void Promise.all([
      rasterized([pictures.sky], WIDTH, HEIGHT, HORIZON),
      rasterized([pictures.mountains, pictures.shores], WIDTH, HEIGHT, HORIZON),
      sails ? rasterized([pictures.ship], SHIP.width, SHIP.height, SHIP.above) : undefined
    ]).then(([sky, land, ship]) => stale || setBoards({ sky, land, ship }))
    return () => void (stale = true)
  }, [pictures, sails])

  useEffect(() => {
    if (!boards) return
    const above = drawingBoard(MIRROR_SIZE.width + 2 * OVERLAP, HORIZON * MIRROR_SCALE)
    const paint = above.getContext('2d')!
    const compose = () => {
      for (const board of [boards.sky, lights.current, boards.land]) {
        if (!board) continue
        paint.globalAlpha = board === lights.current ? view.aurora : 1
        paint.drawImage(board, 0, 0, above.width, above.height)
      }
    }
    const draw = () => {
      const seconds = now()
      if (view.aurora && lights.current) {
        drawLights(lights.current, seconds)
        compose()
      }
      if (!mirror.current) return
      drawMirrored(mirror.current, { picture: above, left: -OVERLAP / MIRROR_SCALE, waterline: HORIZON, above: HORIZON }, seconds, 1.25)
      if (boards.ship) drawMirrored(mirror.current, { picture: boards.ship, left: shipLeft(view.voyage ?? 0), waterline: SHIP.waterline, above: SHIP.above }, seconds, 1.1)
    }
    compose()
    draw()
    if (!play) return
    const frames = setInterval(draw, 1000 / FRAMES_PER_SECOND)
    return () => clearInterval(frames)
  }, [boards, view, play])

  return { lights, mirror } satisfies Record<string, RefObject<HTMLCanvasElement | null>>
}
