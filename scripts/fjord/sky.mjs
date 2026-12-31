import { W, H, HZ, seeded, n1, n2, P, lerp, poly, crag, snowline, shadedFaces, snowCaps, heightAt, lens } from './draw.mjs'

const stop = (offset, paint, opacity) => `<stop offset="${offset}" stop-color="{${paint}}"${opacity === undefined ? '' : ` stop-opacity="${opacity}"`}/>`
const WISPS = [[40, 330, 430, 20, -6], [1170, 300, 470, 22, 7], [1010, 478, 330, 12, 5], [190, 474, 300, 11, -5], [840, 232, 260, 10, 3], [300, 214, 240, 9, -4], [1320, 204, 280, 11, 6]]


export function draw() {
  const random = seeded(11)
  const defs = `<linearGradient id="sky" x2="0" y2="1">${stop(0, 'sky0')}${stop(0.38, 'sky1')}${stop(0.76, 'sky2')}${stop(1, 'sky3')}</linearGradient>` +
    `<radialGradient id="glow">${stop(0, 'glowC', 1)}${stop(0.4, 'glowC', 0.38)}${stop(1, 'glowC', 0)}</radialGradient>`
  let sky = `<rect width="${W}" height="${HZ + 2}" fill="url(#sky)"/><rect y="${HZ}" width="${W}" height="${H - HZ}" fill="{water1}"/><g opacity="{stars}">`
  for (let star = 0; star < 150; star++) sky += `<circle cx="${n1(random() * W)}" cy="${n1(random() * HZ * 0.9)}" r="${n1(0.7 + random() * 1.1)}" fill="#ffffee" opacity="${n2(0.3 + random() * 0.65)}"/>`
  for (let star = 0; star < 7; star++) sky += `<path transform="translate(${n1(random() * W)} ${n1(40 + random() * 330)}) scale(${n2(0.25 + random() * 0.3)})" d="M0-12C1-3 2-2 9 0C2 1 1 3 0 12C-1 3-2 1-9 0C-2-2-1-3 0-12" fill="#fff5d8"/>`
  sky += `<path transform="translate(1307 162) scale(0.95)" d="M0-12C1-3 2-2 9 0C2 1 1 3 0 12C-1 3-2 1-9 0C-2-2-1-3 0-12" fill="#fffbe6"/></g>`
  sky += `<g transform="translate({sunX} {sunY})"><circle r="{glowR}" fill="url(#glow)" opacity="{glowS}"/><circle r="{sunR}" fill="{sunC}" opacity="{sunS}"/></g>`
  sky += `<mask id="crescent"><rect x="-50" y="-50" width="100" height="100" fill="#fff"/><circle cx="-12" cy="-9" r="27"/></mask><radialGradient id="moonglow"><stop offset="0" stop-color="#ffe9a8" stop-opacity="0.32"/><stop offset="0.5" stop-color="#ffe9a8" stop-opacity="0.1"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient><g transform="translate({moonX} {moonY})" opacity="{moonS}"><circle r="120" fill="url(#moonglow)"/><circle r="30" fill="#ffd98a" mask="url(#crescent)" transform="rotate(-28)"/></g>`
  sky += `<g fill="{cloud}" opacity="{cloudS}">`
  for (const [x, y, length, thick, turn] of WISPS) sky += `<path transform="translate(${x} ${y}) rotate(${turn})" d="M0 0Q${n1(length * 0.45)} ${-thick} ${length} 0Q${n1(length * 0.55)} ${n1(thick * 0.35)} 0 0Z"/>`
  return `<defs>${defs}</defs>${sky}</g>`
}
