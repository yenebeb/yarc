import { stop } from '../../fjord/draw.mjs'
import { outline } from './stone.mjs'

const CLOUDS = {
  cloud: [
    [[-10, 176], [110, 166], [190, 168], [262, 156], [380, 162], [450, 176], [560, 182], [690, 204], [580, 203], [500, 198], [540, 206], [400, 200], [300, 190], [340, 200], [170, 190], [-10, 196]],
    [[700, 116], [820, 104], [900, 105], [980, 92], [1100, 98], [1180, 110], [1290, 112], [1400, 124], [1260, 128], [1180, 124], [1210, 132], [1040, 126], [960, 118], [860, 120]],
    [[1010, 302], [1110, 294], [1170, 284], [1270, 290], [1330, 300], [1430, 304], [1320, 312], [1250, 306], [1120, 308]]
  ],
  cloudLit: [
    [[-10, 142], [70, 136], [150, 122], [260, 126], [330, 142], [420, 146], [530, 168], [420, 164], [350, 160], [380, 168], [240, 158], [160, 150], [180, 158], [-10, 162]],
    [[820, 84], [930, 78], [1000, 68], [1090, 74], [1150, 86], [1260, 94], [1140, 98], [1070, 92], [1090, 100], [940, 92]]
  ]
}

const MOONLIGHT = '<defs>' +
  `<radialGradient id="arcadia-moonlight">${stop(0, '#ffeebb', 0.34)}${stop(0.3, '#cfdcea', 0.15)}${stop(1, '#a8c4ee', 0)}</radialGradient>` +
  `<linearGradient id="arcadia-moon" x2="0" y2="1">${stop(0, '#fffae0')}${stop(1, '#ffdc90')}</linearGradient></defs>`
const MOON = '<g transform="translate({moonX} {moonY})" opacity="{moonS}"><circle r="210" fill="url(#arcadia-moonlight)"/>' +
  '<path transform="rotate(118)" d="M0-38A38 38 0 0 1 0 38A44.5 44.5 0 0 0 0-38" fill="url(#arcadia-moon)"/></g>'

export function draw() {
  const clouds = Object.entries(CLOUDS).map(([paint, shapes]) => `<path d="${shapes.map(outline).join('')}" fill="{${paint}}"/>`).join('')
  return `${MOONLIGHT}${MOON}<g opacity="{cloudS}">${clouds}</g>`
}
