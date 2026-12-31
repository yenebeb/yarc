import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import type { SunClock } from '../../../shared/sea'
import type { Rect } from '../../../shared/types'
import { LIGHTS_SIZE, MIRROR_SIZE } from './fjord-canvas'
import { asPicture, fjordAt, HEIGHT, light, WIDTH, type FjordView } from './fjord-light'
import { CROSSING_MS, SHIP, shipLeft, voyageNow } from './fjord-ship'
import { useLivingLight } from './fjord-water'
import { useMotion } from './use-motion'
import './fjord.css'

interface Props {
  clock: SunClock
  localDay: number
  moving: boolean
  home?: Rect
  sidebar: number
}

const DRAWINGS = ['sky', 'clouds', 'mountains', 'fall', 'shores', 'water', 'near', 'boat', 'ship'] as const
const FRAME_MS = 80
/** The bright stars in the sky's picture flare up now and then. */
const TWINKLING = [[1307, 162], [772, 236], [446, 92], [902, 66], [1512, 128]]
type Pictures = Record<(typeof DRAWINGS)[number], string>

let loading: Promise<Pictures> | undefined
const loadDrawings = () => (loading ??= Promise.all(DRAWINGS.map(async (name) => [name, await (await fetch(`./fjord/${name}.svg`)).text()]))
  .then((drawings) => Object.fromEntries(drawings)))

function usePictures(view: FjordView) {
  const [drawings, setDrawings] = useState<Pictures>()
  useEffect(() => void loadDrawings().then(setDrawings), [])
  return useMemo(() => drawings && (Object.fromEntries(DRAWINGS.map((name) => [name, asPicture(light(drawings[name], view))])) as Pictures), [drawings, view])
}

const place = (left: number, top: number, width: number): CSSProperties => ({ left: left * 100 / WIDTH + '%', top: top * 100 / HEIGHT + '%', width: width * 100 / WIDTH + '%' })

function Ship({ picture, voyage, play }: { picture: string; voyage: number; play: boolean }) {
  const ship = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!ship.current || !play) return
    const from = shipLeft(0), to = shipLeft(1), here = shipLeft(voyage)
    const crossing = ship.current.animate(
      [from, to].map((left) => ({ translate: (left - here) * 100 / SHIP.width + '%' })),
      { duration: CROSSING_MS, easing: `steps(${CROSSING_MS / FRAME_MS})`, fill: 'both' }
    )
    crossing.currentTime = voyageNow(voyage) * CROSSING_MS
    return () => crossing.cancel()
  }, [voyage, play])
  return (
    <div ref={ship} className="fjord-ship" style={place(shipLeft(voyage), SHIP.waterline - SHIP.above, SHIP.width)}>
      <img alt="" src={picture} />
    </div>
  )
}

export default function Fjord({ clock, localDay, moving, home, sidebar }: Props) {
  const play = useMotion(moving && !!home)
  const view = useMemo(() => fjordAt(clock, localDay), [clock, localDay])
  const pictures = usePictures(view)
  const { stage, lights, mirror } = useLivingLight(pictures, view, play)
  if (!pictures) return null
  const layer = (name: keyof Pictures) => <img className="fjord-layer" alt="" src={pictures[name]} />
  const seated = view.voyage !== undefined ? 'watch' : view.sunIsUp ? 'rest-day' : 'rest-lit'
  return (
    <div className="fjord" aria-hidden="true" style={{ '--sidebar': sidebar + 'px' } as CSSProperties}>
      {sidebar > 0 && <div className="fjord-sidebar"><div className="fjord-stage">{layer('sky')}{layer('clouds')}{layer('mountains')}{layer('shores')}</div></div>}
      <div className="fjord-scene">
        <div ref={stage} className="fjord-stage" data-moving={play || undefined}>
          {layer('sky')}
          {view.aurora > 0 && <canvas ref={lights} className="fjord-lights" {...LIGHTS_SIZE} style={{ opacity: view.aurora }} />}
          {layer('clouds')}
          {view.look.stars === 1 && TWINKLING.map(([left, top], index) => <span key={left} className="fjord-star" style={{ ...place(left, top, 26), '--turn': index } as CSSProperties} />)}
          {home && view.gulls && <img className="fjord-gulls" alt="" src="./harbour/gulls.svg" style={place(view.crossed < 0.5 ? 880 : 520, 236, 190)} />}
          {layer('mountains')}
          <div className="fjord-fall" style={{ ...place(413, 446, 46), opacity: view.look.fall }}><img alt="" src={pictures.fall} /></div>
          {layer('shores')}
          <canvas ref={mirror} className="fjord-mirror" {...MIRROR_SIZE} />
          {layer('water')}
          {home && <>
            {view.voyage !== undefined && <Ship picture={pictures.ship} voyage={view.voyage} play={play} />}
            {layer('near')}
            <img className="fjord-boat" alt="" src={pictures.boat} style={place(988, 828, 210)} />
            <img className="fjord-captain" alt="" src={`./harbour/${seated}${play ? '-breeze' : ''}.svg`} style={place(1190, 726, 182)} />
          </>}
        </div>
      </div>
    </div>
  )
}
