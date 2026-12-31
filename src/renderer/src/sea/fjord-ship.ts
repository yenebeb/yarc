import { CROSSING_MINUTES, WIDTH } from './fjord-light'

const MINUTE_MS = 60_000
export const CROSSING_MS = CROSSING_MINUTES * MINUTE_MS

/** The ship's picture: 232 of its 248 stand above the waterline, 208 of its 352 are ahead of amidships. */
export const SHIP = { width: 352, height: 248, above: 232, amidships: 208, waterline: 696 }

export const shipLeft = (voyage: number) => WIDTH + 20 - (WIDTH + SHIP.width + 40) * voyage

/** The scene's clock only knows the minute; this fills in the seconds. */
export const voyageNow = (voyage: number) => Math.min(1, voyage + (Date.now() % MINUTE_MS) / CROSSING_MS)
