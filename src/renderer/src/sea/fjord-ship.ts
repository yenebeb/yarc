import { CROSSING_MINUTES, WIDTH } from './fjord-light'

const MINUTE_MS = 60_000
export const CROSSING_MS = CROSSING_MINUTES * MINUTE_MS

export const SHIP = { width: 440, height: 310, above: 290, amidships: 260, waterline: 716 }

export const shipLeft = (voyage: number) => WIDTH + 20 - (WIDTH + SHIP.width + 40) * voyage

/** The scene's clock only knows the minute; this fills in the seconds. */
export const voyageNow = (voyage: number) => Math.min(1, voyage + (Date.now() % MINUTE_MS) / CROSSING_MS)
