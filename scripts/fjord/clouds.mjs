import { outlines, stop } from './draw.mjs'

const CLOUDS = {
  cloud: [
    '1586,22 1478,52 1376,66 1290,100 1140,138 1232,132 1036,192 1216,160 1330,118 1420,100 1388,118 1500,94 1586,84',
    '0,112 96,110 206,122 318,158 424,172 552,218 462,208 610,262 414,226 300,190 196,158 236,178 92,146 0,140'
  ],
  cloudLit: [
    '1586,-4 1490,24 1420,34 1338,64 1226,92 1300,88 1196,118 1330,92 1428,62 1586,40',
    '0,58 84,60 176,70 268,108 366,128 306,128 430,170 288,146 186,110 90,92 150,110 0,94'
  ]
}

const MOONLIGHT = '<defs>' +
  `<radialGradient id="clouds-moonlight">${stop(0, '#ffeebb', 0.34)}${stop(0.3, '#cfdcea', 0.15)}${stop(1, '#a8c4ee', 0)}</radialGradient>` +
  `<linearGradient id="clouds-moon" x2="0" y2="1">${stop(0, '#fffae0')}${stop(1, '#ffdc90')}</linearGradient></defs>`

const MOON = '<g transform="translate({moonX} {moonY})" opacity="{moonS}"><circle r="210" fill="url(#clouds-moonlight)"/>' +
  '<circle r="38" fill="{sky1/snow1/34}"/><path d="M-4-27 6-30 17-23 15-14 3-12-6-18ZM-16-8-8-10-3-2-9 5-18 2ZM14-3 23-6 27 2 19 7Z" fill="{sky1/snow1/22}"/>' +
  '<path transform="rotate(118)" d="M0-38A38 38 0 0 1 0 38A44.5 44.5 0 0 0 0-38" fill="url(#clouds-moon)"/></g>'

export function draw() {
  const clouds = Object.entries(CLOUDS).map(([paint, shapes]) => `<path d="${outlines(shapes)}" fill="{${paint}}"/>`).join('')
  return `${MOONLIGHT}${MOON}<g opacity="{cloudS}">${clouds}</g>`
}
