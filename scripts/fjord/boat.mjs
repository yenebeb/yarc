import { fill, line, ripple } from './draw.mjs'

const FAR_EDGE = 'Q152 18 128 20.5Q88 25 48 21Q22 17 3-1'
const NEAR_EDGE = 'M3-1Q16 26 42 32Q90 41 138 31Q166 23 177-5'
const HULL = NEAR_EDGE + 'Q178 31 148 51Q92 61 36 52Q6 38 3-1Z'
const STRAKES = 'M5 12Q16 35 40 40.5Q91 49 142 39Q168 29 176 9M9 25Q20 43 42 48Q92 56 144 47Q166 37 173 24'

export const draw = () => fill('deep', ripple(4, 54, 174, 20), ' opacity="0.55"') +
  fill('hull1', NEAR_EDGE + FAR_EDGE + 'Z') +
  fill('hull0/hull1/45', 'M3-1Q22 17 48 21Q88 25 128 20.5Q152 18 177-5Q162 22 136 26Q88 32 44 27.5Q18 21 3-1Z') +
  fill('hull0/lip/45', 'M53 22L63 23 61 36.6 48 34.6ZM112 22.7L123 21.6 129 34 115 36Z') +
  line('lip', 2, 'M34 24L104 34.6M72 31L146 22.6') +
  fill('hull0', HULL) +
  fill('hull1', 'M9 25Q20 43 42 48Q92 56 144 47Q166 37 173 24Q168 41 148 51Q92 61 36 52Q15 42 9 25Z', ' opacity="0.6"') +
  line('hull1', 1.2, STRAKES, ' opacity="0.7"') +
  line('lip', 2.4, NEAR_EDGE) + line('hull1', 3.4, 'M3-1L1.6-4M177-5L178-9') +
  fill('rip0', ripple(-2, 56, 60, 2) + ripple(84, 60, 90, 2), ' opacity="0.35"')
