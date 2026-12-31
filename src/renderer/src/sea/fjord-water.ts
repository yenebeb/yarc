import { useEffect, useRef, useState } from 'react'
import { drawGlints, drawingBoard, drawLights, drawMirrored, drawWake, MIRROR_SCALE, MIRROR_SIZE } from './fjord-canvas'
import { HEIGHT, HORIZON, WIDTH, type FjordView } from './fjord-light'
import { SHIP, shipLeft, voyageNow } from './fjord-ship'

const FRAMES_PER_SECOND = 10
const FRAMES_PER_DRAWING = 2
const OVERLAP = 12
const STILL_MOMENT = 18

async function rasterized(sources: string[], width: number, height: number, shownHeight: number) {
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

export function useLivingLight(pictures: { sky: string; clouds: string; mountains: string; shores: string; ship: string } | undefined, view: FjordView, voyage: number | undefined, play: boolean) {
  const stage = useRef<HTMLDivElement>(null), lights = useRef<HTMLCanvasElement>(null), mirror = useRef<HTMLCanvasElement>(null)
  const seconds = useRef(STILL_MOMENT)
  const [boards, setBoards] = useState<Boards>()
  const sails = voyage !== undefined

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
      if (lights.current) drawLights(lights.current, seconds.current)
      for (const board of [boards.sky, lights.current, boards.clouds, boards.land]) {
        if (!board) continue
        paint.globalAlpha = board === lights.current ? view.aurora : 1
        paint.drawImage(board, 0, 0, above.width, above.height)
      }
    }
    const draw = () => {
      if (!mirror.current) return
      if (lights.current) compose()
      drawMirrored(mirror.current, { picture: above, left: -OVERLAP / MIRROR_SCALE, waterline: HORIZON, above: HORIZON }, seconds.current, 1.25)
      drawGlints(mirror.current, view.sunIsUp ? view.sun : view.moon, seconds.current)
      if (!boards.ship || voyage === undefined) return
      const left = shipLeft(voyageNow(voyage))
      drawMirrored(mirror.current, { picture: boards.ship, left, waterline: SHIP.waterline, above: SHIP.above }, seconds.current, 1.15)
      drawWake(mirror.current, { x: left + SHIP.amidships, waterline: SHIP.waterline, colour: String(view.look.rip0) }, seconds.current)
    }
    compose()
    draw()
    if (!play) return
    let frame = 0
    const frames = setInterval(() => {
      seconds.current += 1 / FRAMES_PER_SECOND
      stage.current?.style.setProperty('--seconds', seconds.current.toFixed(2))
      if (++frame % FRAMES_PER_DRAWING === 0) draw()
    }, 1000 / FRAMES_PER_SECOND)
    return () => clearInterval(frames)
  }, [boards, view, voyage, play])

  return { stage, lights, mirror }
}
