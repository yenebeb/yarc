import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import Fjord from '../../../src/renderer/src/sea/Fjord'
import Harbour from '../../../src/renderer/src/sea/Harbour'
import '../../../src/renderer/src/tokens.css'
import '../../../src/renderer/src/sea/harbour.css'
import './preview.css'

const asked = new URLSearchParams(location.search)
const number = (name: string, fallback: number) => Number(asked.get(name) ?? fallback)

/** ?try=mountains-two shows public/fjord/mountains-two.svg in place of mountains.svg. */
const tried = asked.getAll('try')
const realFetch = window.fetch.bind(window)
window.fetch = (file, options) => {
  const other = tried.find((name) => String(file) === `./fjord/${name.split('-')[0]}.svg`)
  return realFetch(other ? `./fjord/${other}.svg` : file, options)
}

const Scene = asked.get('scene') === 'harbour' ? Harbour : Fjord

function Preview() {
  const [hours] = useState(() => number('hour', 18.4))
  const [clock] = useState({ hours, day: { sunrise: 7, sunset: 19 } })
  return (
    <div className="preview">
      <Scene clock={clock} localDay={number('day', 20801)} moving={!asked.has('still')} home={{ x: 0, y: 0, width: 1280, height: 800 }} sidebar={0} />
      {!asked.has('bare') && <div className="preview-search" data-night={hours < 7 || hours >= 19 || undefined}>Search or Enter URL…</div>}
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<Preview />)
