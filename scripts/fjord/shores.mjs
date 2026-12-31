import { W, H, HZ, seeded, n1, n2, P, lerp, poly, crag, snowline, shadedFaces, snowCaps, heightAt, lens } from './draw.mjs'

const SHORE_LEFT = [[0, 640], [0, 552], [50, 546], [110, 558], [170, 574], [230, 592], [290, 608], [350, 624], [405, 640]]
const SHORE_RIGHT = [[1180, 640], [1230, 630], [1290, 614], [1350, 597], [1410, 581], [1470, 567], [1530, 556], [1586, 548], [1586, 640]]
function forest(from, to, rise, random) {
  const points = [[from, HZ]]
  for (let x = from; x < to;) {
    const width = 8 + random() * 6, base = HZ - rise(x)
    points.push([x, base - 4], [x + width / 2, base - 14 - random() * 18])
    x += width
  }
  points.push([to, HZ])
  return poly(points, 'forest')
}

function cabin(x, y, scale, stilts = 0) {
  const width = 46 * scale, height = 25 * scale, roof = 17 * scale, left = x - width / 2, top = y - height
  const window = (wx) => `<rect x="${n1(wx)}" y="${n1(top + 7 * scale)}" width="${n1(8 * scale)}" height="${n1(8 * scale)}" fill="{window}"/><circle cx="${n1(wx + 4 * scale)}" cy="${n1(top + 11 * scale)}" r="${n1(22 * scale)}" fill="url(#windowglow)" opacity="{lit}"/>`
  let out = ''
  for (let leg = 0; leg < stilts; leg++) out += `<rect x="${n1(left + 3 + leg * (width - 8) / (stilts - 1))}" y="${n1(y - 1)}" width="2.4" height="${n1(HZ - y + 3)}" fill="{roof}"/>`
  out += `<rect x="${n1(left)}" y="${n1(top)}" width="${n1(width)}" height="${n1(height)}" fill="{cabin}"/>`
  out += `<rect x="${n1(x)}" y="${n1(top)}" width="${n1(width / 2)}" height="${n1(height)}" fill="{cabinSh}"/>`
  out += `<rect x="${n1(left)}" y="${n1(top)}" width="${n1(2.4 * scale)}" height="${n1(height)}" fill="{trim}"/><rect x="${n1(left + width - 2.4 * scale)}" y="${n1(top)}" width="${n1(2.4 * scale)}" height="${n1(height)}" fill="{trim}"/>`
  out += `<rect x="${n1(x - 4 * scale)}" y="${n1(y - 13 * scale)}" width="${n1(8 * scale)}" height="${n1(13 * scale)}" fill="{roof}"/>`
  out += window(left + 6 * scale) + window(left + width - 14 * scale)
  out += `<rect x="${n1(x + 9 * scale)}" y="${n1(top - roof + 1)}" width="${n1(5 * scale)}" height="${n1(10 * scale)}" fill="{cabinSh}"/>`
  out += poly([[left - 5 * scale, top + 1], [x, top - roof], [left + width + 5 * scale, top + 1]], 'roof')
  out += `<path d="M${n1(left - 5 * scale)} ${n1(top + 1)}L${n1(x)} ${n1(top - roof)}" fill="none" stroke="{trim}" stroke-width="${n1(2 * scale)}" stroke-linecap="round"/>`
  return out
}

function church(x, y) {
  return `<rect x="${x - 15}" y="${y - 17}" width="32" height="17" fill="{trim}"/><rect x="${x + 2}" y="${y - 17}" width="15" height="17" fill="{snow1}"/>` +
    poly([[x - 18, y - 16], [x + 1, y - 29], [x + 20, y - 16]], 'roof') +
    `<rect x="${x - 21}" y="${y - 34}" width="11" height="34" fill="{trim}"/><rect x="${x - 15}" y="${y - 34}" width="5" height="34" fill="{snow1}"/>` +
    poly([[x - 23, y - 33], [x - 15.5, y - 58], [x - 8, y - 33]], 'roof') +
    `<rect x="${x - 17.5}" y="${y - 27}" width="4" height="7" fill="{window}"/><rect x="${x - 4}" y="${y - 11}" width="4" height="8" fill="{window}"/><rect x="${x + 6}" y="${y - 11}" width="4" height="8" fill="{window}"/>` +
    `<circle cx="${x + 3}" cy="${y - 8}" r="20" fill="url(#windowglow)" opacity="{lit}"/>`
}


export function draw() {
  const random = seeded(31)
  const fir = (x, y, scale) => `<use href="#fir" transform="translate(${n1(x)} ${n1(y)}) scale(${n2(scale)})"/>`
  let land = ''
  land += forest(-10, 600, (x) => Math.max(0, (600 - x) / 600) * 56, random)
  land += forest(1010, W + 10, (x) => Math.max(0, (x - 1010) / 580) * 56, random)
  land += poly(SHORE_LEFT, 'shore0') + poly([...SHORE_LEFT.slice(1), ...SHORE_LEFT.slice(1).reverse().map(([x, y]) => [x, y + 7])], 'shore1')
  land += poly(SHORE_RIGHT, 'shore0') + poly([...SHORE_RIGHT.slice(0, -1), ...SHORE_RIGHT.slice(0, -1).reverse().map(([x, y]) => [x, y + 7])], 'shore1')
  for (const x of [1574, 1496, 1404, 1338, 1245]) land += fir(x, heightAt(SHORE_RIGHT, x) + 3, 0.55 + random() * 0.5)
  for (const x of [14, 46, 80, 112, 150, 182, 222, 262, 304, 338]) land += fir(x, heightAt(SHORE_LEFT, x) + 3, 0.6 + random() * 0.85)
  land += cabin(1536, heightAt(SHORE_RIGHT, 1536) + 4, 1)
  land += cabin(1452, heightAt(SHORE_RIGHT, 1452) + 4, 1.25)
  land += church(1372, Math.round(heightAt(SHORE_RIGHT, 1372) + 4))
  land += cabin(1288, 626, 0.95, 4)
  land += `<g fill="{trim}" opacity="{smoke}"><ellipse cx="1472" cy="528" rx="5" ry="4"/><ellipse cx="1479" cy="514" rx="7" ry="5" opacity="0.8"/><ellipse cx="1490" cy="497" rx="10" ry="6" opacity="0.55"/><ellipse cx="1506" cy="478" rx="13" ry="7" opacity="0.3"/></g>`

  return `<defs><radialGradient id="windowglow"><stop offset="0" stop-color="#ffce62" stop-opacity="0.6"/><stop offset="0.5" stop-color="#ffce62" stop-opacity="0.22"/><stop offset="1" stop-color="#ffce62" stop-opacity="0"/></radialGradient><g id="fir"><path d="M0-62L-8-42H-3L-13-22H-6L-18 0H18L6-22H13L3-42H8Z" fill="{tree0}"/><path d="M0-62L-8-42H-3L-13-22H-6L-18 0H-3L-6-22L-1-42Z" fill="{tree1}"/></g></defs>${land}`
}
