import { useId, useMemo, type CSSProperties } from 'react'
import { wavePhase } from '../../../shared/sea'
import './fireworks.css'

const LOOP_SECONDS = 40

const ROCKETS = [
  { second: 0, left: 15, top: 18, size: 250, shell: 'var(--gold)', embers: 'var(--sea-star)' },
  { second: 7, left: 64, top: 15, size: 200, shell: 'var(--sea-moon-light)', embers: 'var(--sea-sunrise-wave-1)' },
  { second: 17, left: 88, top: 31, size: 240, shell: 'var(--sea-dusk-sky-4)', embers: 'var(--gold)' },
  { second: 23, left: 37, top: 14, size: 190, shell: 'var(--sea-sunrise-wave-1)', embers: 'var(--sea-moon-light)' },
  { second: 33, left: 77, top: 20, size: 260, shell: 'var(--gold)', embers: 'var(--sea-dusk-sky-4)' }
]

const GOLDEN_ANGLE = 2.4

function sparks(count: number, nearest: number, farthest: number) {
  const drawn = Array.from({ length: count }, (_unused, index) => {
    const angle = index * GOLDEN_ANGLE
    const reach = nearest + (farthest - nearest) * Math.sqrt((index + 0.5) / count)
    const across = reach * Math.cos(angle)
    const down = reach * Math.sin(angle)
    const droop = (reach / farthest) ** 2 * 6
    const tip = `${across.toFixed(1)} ${(down + droop).toFixed(1)}`
    return { trail: `M0 0Q${(across * 0.6).toFixed(1)} ${(down * 0.6).toFixed(1)} ${tip}`, tip: `M${tip}h0` }
  })
  return { trails: drawn.map(({ trail }) => trail).join(''), tips: drawn.map(({ tip }) => tip).join('') }
}

const SHELL = sparks(64, 22, 48)
const EMBERS = sparks(38, 8, 40)

function useRockets() {
  return useMemo(() => ROCKETS.map(({ second, left, top, size, shell, embers }) => ({
    second,
    top: `${top}%`,
    style: {
      left: `${left}%`,
      '--size': `${size}px`,
      '--shell': shell,
      '--embers': embers,
      '--loop': `${LOOP_SECONDS}s`,
      '--phase': wavePhase(LOOP_SECONDS, Date.now() - second * 1000)
    } as CSSProperties
  })), [])
}

export function Fireworks() {
  const id = useId()
  return useRockets().map(({ second, top, style }) => (
    <span key={second} className="firework" style={{ ...style, top }}>
      <span className="firework-flash" />
      <svg className="firework-shell" viewBox="-60 -60 120 120">
        <radialGradient id={id + second} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="50">
          <stop offset="0.25" stopColor="var(--shell)" stopOpacity="0" />
          <stop offset="1" stopColor="var(--shell)" />
        </radialGradient>
        <path className="firework-trails" stroke={`url(#${id + second})`} d={SHELL.trails} />
        <path className="firework-tips" d={SHELL.tips} />
      </svg>
      <svg className="firework-embers" viewBox="-60 -60 120 120">
        <path d={EMBERS.tips} />
      </svg>
    </span>
  ))
}

export function FireworksOnWater({ horizon }: { horizon: string }) {
  return (
    <div className="fireworks-on-water" style={{ top: horizon }}>
      {useRockets().map(({ second, style }) => <span key={second} style={style} />)}
    </div>
  )
}
