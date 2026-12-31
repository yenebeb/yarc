import { WIDTH } from './fjord-light'

/** The ship's picture: 290 of its 310 stand above the waterline. */
export const SHIP = { width: 440, height: 310, above: 290, waterline: 716 }

export const shipLeft = (voyage: number) => WIDTH + 20 - (WIDTH + SHIP.width + 40) * voyage
