import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import Fjord from '../../../src/renderer/src/sea/Fjord'
import Harbour from '../../../src/renderer/src/sea/Harbour'
import '../../../src/renderer/src/tokens.css'
import '../../../src/renderer/src/sea/harbour.css'
import './preview.css'

const asked = new URLSearchParams(location.search)
const number = (name: string, fallback: number) => Number(asked.get(name) ?? fallback)

const scene = asked.get('scene') ?? 'fjord', hours = number('hour', 18.4)
const Scene = scene === 'harbour' ? Harbour : Fjord
Object.assign(document.documentElement.dataset, { scene, appearance: hours < 7 || hours >= 19 ? 'dark' : 'light' })

function Preview() {
  const [clock] = useState({ hours, day: { sunrise: 7, sunset: 19 } })
  return (
    <div className="preview">
      <Scene clock={clock} localDay={number('day', 20801)} moving={!asked.has('still')} home={{ x: 0, y: 0, width: 1280, height: 800 }} sidebar={0} />
      {!asked.has('bare') && <div className="preview-search">Search or Enter URL…</div>}
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<Preview />)
