import { CROSSING_MINUTES, WIDTH } from './fjord-light.ts'

const MINUTE_MS = 60_000
export const CROSSING_MS = CROSSING_MINUTES * MINUTE_MS

export const SHIP = { width: 440, height: 310, above: 290, amidships: 260, waterline: 716 }

export const shipLeft = (voyage: number) => WIDTH + 20 - (WIDTH + SHIP.width + 40) * voyage

/** The scene's clock only knows the minute: this keeps sailing in between, for the ship and its reflection alike. */
export function voyageFrom(voyage: number) {
  const now = Date.now()
  const departed = now - (now % MINUTE_MS) - voyage * CROSSING_MS
  return () => Math.min(1, (Date.now() - departed) / CROSSING_MS)
}
