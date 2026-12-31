import { seeded } from './draw.mjs'
import { birchShape, firShapes } from './firs.mjs'
import { headland } from './headland.mjs'
import { village } from './village.mjs'

export function draw() {
  const random = seeded(31)
  return `<defs><radialGradient id="shore-glow"><stop offset="0" stop-color="#ffce62" stop-opacity="0.46"/><stop offset="0.5" stop-color="#ffce62" stop-opacity="0.17"/><stop offset="1" stop-color="#ffce62" stop-opacity="0"/></radialGradient>${firShapes()}${birchShape}</defs>${headland(random)}${village(random)}`
}
