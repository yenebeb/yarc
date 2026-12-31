import { fill } from './draw.mjs'

const LOOP = 210
const STREAKS = [[6, 0, 60], [9, 34, 80], [7, 92, 70], [10, 128, 54], [5, 150, 48]]

/** Streaks of falling water, twice the waterfall's height so they can slide down half of it without a seam. */
export const draw = () => fill('snow0', STREAKS.flatMap(([left, top, long]) => [-LOOP, 0, LOOP].map((turn) =>
  `M${left} ${top + turn}q1.6 ${long / 2} 0 ${long}q-1.6 ${-long / 2} 0 ${-long}Z`)).join(''), ' opacity="0.7"')
