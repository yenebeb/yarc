import { useMemo, type CSSProperties } from 'react'
import type { SunClock } from '../../../src/shared/sea'
import { MIRROR_SIZE } from '../../../src/renderer/src/sea/fjord-canvas'
import { asPicture, fjordAt, HEIGHT, light, WIDTH } from '../../../src/renderer/src/sea/fjord-light'
import { useLivingLight } from '../../../src/renderer/src/sea/fjord-water'
import '../../../src/renderer/src/sea/fjord.css'

const NIGHT_WITHOUT_NORTHERN_LIGHTS = 20_801
const place = (left: number, top: number, width: number): CSSProperties => ({ left: left * 100 / WIDTH + '%', top: top * 100 / HEIGHT + '%', width: width * 100 / WIDTH + '%' })

export function Arcadia({ clock, scene, moving }: { clock: SunClock; scene: any; moving: boolean }) {
  const view = useMemo(() => fjordAt(clock, NIGHT_WITHOUT_NORTHERN_LIGHTS), [clock])
  const pictures = useMemo(() => {
    const picture = ([x, y, width, height]: number[], drawing: string) => asPicture(light(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${width} ${height}" width="${width}" height="${height}">${drawing}</svg>`, view))
    const whole = (name: string) => picture([0, 0, WIDTH, HEIGHT], scene[name]())
    return { sky: whole('sky'), clouds: whole('clouds'), mountains: whole('mountains'), shores: whole('shores'), water: whole('water'), near: whole('near'), ship: picture(scene.BOAT_BOX, scene.boat()) }
  }, [scene, view])
  const { stage, mirror } = useLivingLight(pictures, view, undefined, moving)
  const layer = (name: keyof typeof pictures) => <img className="fjord-layer" alt="" src={pictures[name]} />
  const boat = scene.boatAt(clock.hours, clock.day)
  return (
    <div className="fjord" aria-hidden="true">
      <div className="fjord-scene">
        <div ref={stage} className="fjord-stage" data-moving={moving || undefined}>
          {layer('sky')}{layer('clouds')}
          {view.gulls > 0 && <img className="fjord-gulls" alt="" src="./harbour/gulls.svg" style={{ ...place(520, 236, 190), '--seen': view.gulls } as CSSProperties} />}
          {layer('mountains')}{layer('shores')}
          <canvas ref={mirror} className="fjord-mirror" {...MIRROR_SIZE} />
          {layer('water')}
          {boat && <img className="fjord-boat" alt="" src={pictures.ship} style={place(boat.x, boat.y, boat.width)} />}
          {layer('near')}
          <img className="fjord-captain" alt="" src={`./harbour/${view.nightfall > 0.5 ? 'rest-lit' : 'rest-day'}.svg`} style={place(scene.CAPTAIN.x, scene.CAPTAIN.y, scene.CAPTAIN.width)} />
        </div>
      </div>
    </div>
  )
}
