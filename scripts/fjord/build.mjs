// Draws the Fjord's pictures into src/renderer/public/fjord: node scripts/fjord/build.mjs [picture…]
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { HEIGHT, WIDTH } from './draw.mjs'

const out = join(import.meta.dirname, '../../src/renderer/public/fjord')
const WHOLE = [0, 0, WIDTH, HEIGHT]
const PICTURES = { sky: WHOLE, clouds: WHOLE, mountains: WHOLE, fall: [0, 0, 46, 386], shores: WHOLE, water: WHOLE, near: WHOLE, boat: [0, 0, 210, 110], ship: [-260, -290, 440, 310] }

mkdirSync(out, { recursive: true })
for (const name of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(PICTURES)) {
  const { draw } = await import(`./${name}.mjs`)
  const box = PICTURES[name.split('-')[0]]
  const file = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(' ')}" width="${box[2]}" height="${box[3]}">${draw()}</svg>\n`
  if (/undefined|NaN/.test(file)) throw new Error(name + ' has a hole in it')
  writeFileSync(join(out, name + '.svg'), file)
  console.log(name, file.length, 'bytes')
}
