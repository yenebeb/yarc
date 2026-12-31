import { fill, line, ripple } from './draw.mjs'

const RAIL = 'M4 4Q12 24 36 32Q92 44 146 30Q168 23 176-2'

export const draw = () => fill('deep', ripple(8, 54, 164, 16), ' opacity="0.5"') +
  fill('hull1', 'M4 4Q16 19 40 23Q92 30 142 21Q166 15 176-2Q168 23 146 30Q92 44 36 32Q12 24 4 4Z') +
  fill('hull0/lip/30', 'M56 25.4L68 26.4 66 37 52 35.4ZM114 25.8L126 24.4 131 33.4 117 35.6Z') +
  fill('hull0', RAIL + 'Q178 34 150 53Q92 61 32 54Q8 40 4 4Z') +
  fill('hull1', 'M7 21Q18 36 42 42Q92 51 140 40Q166 34 175 16Q172 38 150 53Q92 61 32 54Q12 42 7 21Z', ' opacity="0.4"') +
  line('lip', 2, RAIL)
