import { useEffect, useMemo, useState } from 'react'
import { seaNow, type SeaView } from '../../../shared/sea'

const MINUTE_MS = 60_000

/** The sea of this minute, and whether text on it has to be light. */
export function useSeaNow(followsSun: boolean, fixedHour?: number): { view: SeaView; dark: boolean } {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const everyMinute = setInterval(() => setNow(new Date()), MINUTE_MS)
    return () => clearInterval(everyMinute)
  }, [])
  return useMemo(() => seaNow(followsSun, fixedHour, now), [followsSun, fixedHour, now])
}
