import { CROSSING_HOURS, WIDTH } from './fjord-light'

export const CROSSING_MS = CROSSING_HOURS * 3_600_000
const MINUTE_MS = 60_000

/** The ship's picture: 290 of its 310 stand above the waterline, 260 of its 440 are ahead of amidships. */
export const SHIP = { width: 440, height: 310, above: 290, amidships: 260, waterline: 716 }

export const shipLeft = (voyage: number) => WIDTH + 20 - (WIDTH + SHIP.width + 40) * voyage

/** The scene's clock only knows the minute; this fills in the seconds. */
export const voyageNow = (voyage: number) => Math.min(1, voyage + (Date.now() % MINUTE_MS) / CROSSING_MS)
