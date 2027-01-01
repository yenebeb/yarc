import { draw as fjordClouds } from '../../fjord/clouds.mjs'
import { smooth } from '../../fjord/strokes.mjs'
import { fill } from './paint.mjs'

const moon = () => fjordClouds().split('<g opacity="{cloudS}">')[0]
const streak = (points) => smooth(points) + 'Z'
const CLOUDS = {
  cloud: [
    [[-20, 134], [150, 122], [330, 130], [440, 146], [560, 153], [440, 160], [330, 157], [150, 147], [-20, 155]],
    [[1606, 176], [1470, 166], [1290, 172], [1090, 190], [900, 196], [1090, 203], [1290, 196], [1470, 190], [1606, 200]],
    [[640, 262], [740, 254], [880, 258], [1010, 264], [880, 269], [740, 268], [640, 262]]
  ],
  cloudLit: [
    [[-20, 102], [110, 94], [230, 104], [320, 120], [420, 130], [320, 134], [230, 128], [110, 122], [-20, 134]],
    [[1606, 150], [1500, 146], [1360, 156], [1200, 170], [1040, 176], [1200, 181], [1360, 176], [1500, 168], [1606, 176]]
  ]
}
export const clouds = () => moon() + `<g opacity="{cloudS}">${Object.entries(CLOUDS).map(([paint, shapes]) => fill(paint, shapes.map(streak).join(''))).join('')}</g>`
