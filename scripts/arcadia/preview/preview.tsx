/// <reference types="vite/client" />
import { createRoot } from 'react-dom/client'
import { LOOKS } from '../../../src/renderer/src/sea/fjord-looks'
import '../../../src/renderer/src/tokens.css'
import '../../fjord/preview/preview.css'

const asked = new URLSearchParams(location.search)
const hours = Number(asked.get('hour') ?? 18.4)
const scenes = import.meta.glob('../*/scene.mjs')
const scene: any = await scenes[`../${asked.get('scene') ?? 'a'}/scene.mjs`]()

// fjord-light reads LOOKS once, when it is first imported.
for (const [time, look] of Object.entries(scene.LOOKS)) Object.assign(LOOKS[time as keyof typeof LOOKS], look)
const { Arcadia } = await import('./Arcadia')

const clock = { hours, day: { sunrise: 7, sunset: 19 } }
createRoot(document.getElementById('root')!).render(
  <div className="preview" data-night={hours < 7 || hours >= 19 || undefined}>
    <Arcadia clock={clock} scene={scene} moving={asked.has('moving')} />
    {!asked.has('bare') && <div className="preview-search">Search or Enter URL…</div>}
  </div>
)
