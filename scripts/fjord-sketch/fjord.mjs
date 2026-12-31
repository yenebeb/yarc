import { writeFileSync, mkdirSync, readFileSync } from 'node:fs'
import { yarcShip } from './ship.mjs'
import { join } from 'node:path'

const here = import.meta.dirname
const HARBOUR = join(here, '../../src/renderer/public/harbour')
const lightSource = readFileSync(join(here, 'light.js'), 'utf8')
const FjordLight = new Function(lightSource + '; return FjordLight')()
const W = 1586, H = 992, HZ = 640

function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const n1 = (value) => Math.round(value * 10) / 10
const n2 = (value) => Math.round(value * 100) / 100
const P = (points) => points.map(([x, y]) => n1(x) + ',' + n1(y)).join(' ')
const lerp = (from, to, amount) => [from[0] + (to[0] - from[0]) * amount, from[1] + (to[1] - from[1]) * amount]
const poly = (points, paint, extra = '') => `<polygon points="${P(points)}" fill="@${paint}"${extra}/>`

function crag(points, random, amount = 0.06) {
  const out = [points[0]]
  for (let index = 1; index < points.length; index++) {
    const [ax, ay] = points[index - 1], [bx, by] = points[index]
    const push = (random() - 0.5) * 2 * amount
    out.push([(ax + bx) / 2 - (by - ay) * push, (ay + by) / 2 + (bx - ax) * push], points[index])
  }
  return out
}

function snowline(from, to, level, random) {
  const out = [], direction = Math.sign(to[0] - from[0]) || 1
  let x = from[0], down = true
  while (true) {
    x += direction * (13 + random() * 24)
    if ((to[0] - x) * direction < 12) break
    const couloir = down && random() < 0.2
    out.push([x, level + (down ? (couloir ? 44 + random() * 46 : 8 + random() * 24) : -(5 + random() * 12))])
    down = !down
  }
  return out
}

function shadedFaces(outline, peaks, base, lean, snowy, random) {
  const faces = []
  for (const peak of peaks) {
    const start = peak * 2, [x, y] = outline[start]
    if (y >= base - 6) continue
    const run = [[x, y]]
    let reachedBase = false
    for (let index = start + 1; index < outline.length; index++) {
      const [px, py] = outline[index - 1], [qx, qy] = outline[index]
      if (qy >= base) { run.push([px + (qx - px) * (base - py) / (qy - py), base]); reachedBase = true; break }
      run.push([qx, qy])
      if (index % 2 === 0 && index + 2 < outline.length && outline[index + 2][1] < qy) break
    }
    const last = run[run.length - 1], height = base - y
    let ridge = x + height * lean
    const face = [...run]
    if (reachedBase) ridge = Math.min(ridge, last[0] - 8)
    else face.push([Math.max(ridge + 10, last[0] - (base - last[1]) * 0.4), base])
    if (snowy) face.push(...snowline(face[face.length - 1], [ridge, base], base, random))
    face.push([ridge, base])
    for (let step = 2; step >= 1; step--) face.push([x + (ridge - x) * step / 3 + (step % 2 ? 1 : -1) * height * 0.03, y + height * step / 3])
    faces.push(face)
  }
  return faces
}

function snowCaps(outline, level, random) {
  const caps = []
  let cap = null
  for (let index = 0; index < outline.length - 1; index++) {
    const from = outline[index], to = outline[index + 1]
    const fromIn = from[1] < level, toIn = to[1] < level
    const cross = () => [from[0] + (to[0] - from[0]) * (level - from[1]) / (to[1] - from[1]), level]
    if (fromIn && !cap) cap = [from]
    if (!fromIn && toIn) cap = [cross()]
    if (toIn) cap.push(to)
    if (fromIn && !toIn) { cap.push(cross()); caps.push(cap); cap = null }
  }
  if (cap) caps.push(cap)
  return caps.filter((points) => points.length > 2).map((points) => [...points, ...snowline(points[points.length - 1], points[0], level, random)])
}

function mountain(keyPoints, peaks, gullies, rock, snowLevel, lean, random) {
  const outline = crag(keyPoints, random)
  let out = poly(outline, rock + '0')
  for (const gully of gullies) {
    const [x, y] = outline[gully * 2], length = Math.min(210, (HZ - y) * 0.62)
    out += poly([[x, y], [x + length * 0.2, y + length * 0.36], [x + length * 0.46, y + length], [x + length * 0.1, y + length * 0.8], [x - length * 0.04, y + length * 0.4]], rock + '2')
  }
  for (const face of shadedFaces(outline, peaks, HZ, lean, false, random)) {
    out += poly(face, rock + '1')
    const [x, y] = face[0], height = HZ - y
    out += poly([[x + height * 0.2, y + height * 0.34], [x + height * 0.36, y + height * 0.5], [x + height * 0.4, y + height * 0.86], [x + height * 0.27, y + height * 0.66]], rock + '2', ' opacity="0.55"')
  }
  if (!snowLevel) return out
  for (const cap of snowCaps(outline, snowLevel, random)) out += poly(cap, 'snow0')
  for (const face of shadedFaces(outline, peaks, snowLevel, lean, true, random)) out += poly(face, 'snow1')
  return out
}

const heightAt = (points, x) => {
  for (let index = 1; index < points.length; index++) {
    const [ax, ay] = points[index - 1], [bx, by] = points[index]
    if ((x >= ax && x <= bx) || (x <= ax && x >= bx)) return ay + (by - ay) * (x - ax) / (bx - ax || 1)
  }
  return HZ
}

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
  const window = (wx) => `<rect x="${n1(wx)}" y="${n1(top + 7 * scale)}" width="${n1(8 * scale)}" height="${n1(8 * scale)}" fill="@window"/><circle cx="${n1(wx + 4 * scale)}" cy="${n1(top + 11 * scale)}" r="${n1(22 * scale)}" fill="url(#ID-windowglow)" opacity="@lit"/>`
  let out = ''
  for (let leg = 0; leg < stilts; leg++) out += `<rect x="${n1(left + 3 + leg * (width - 8) / (stilts - 1))}" y="${n1(y - 1)}" width="2.4" height="${n1(HZ - y + 3)}" fill="@roof"/>`
  out += `<rect x="${n1(left)}" y="${n1(top)}" width="${n1(width)}" height="${n1(height)}" fill="@cabin"/>`
  out += `<rect x="${n1(x)}" y="${n1(top)}" width="${n1(width / 2)}" height="${n1(height)}" fill="@cabinSh"/>`
  out += `<rect x="${n1(left)}" y="${n1(top)}" width="${n1(2.4 * scale)}" height="${n1(height)}" fill="@trim"/><rect x="${n1(left + width - 2.4 * scale)}" y="${n1(top)}" width="${n1(2.4 * scale)}" height="${n1(height)}" fill="@trim"/>`
  out += `<rect x="${n1(x - 4 * scale)}" y="${n1(y - 13 * scale)}" width="${n1(8 * scale)}" height="${n1(13 * scale)}" fill="@roof"/>`
  out += window(left + 6 * scale) + window(left + width - 14 * scale)
  out += `<rect x="${n1(x + 9 * scale)}" y="${n1(top - roof + 1)}" width="${n1(5 * scale)}" height="${n1(10 * scale)}" fill="@cabinSh"/>`
  out += poly([[left - 5 * scale, top + 1], [x, top - roof], [left + width + 5 * scale, top + 1]], 'roof')
  out += `<path d="M${n1(left - 5 * scale)} ${n1(top + 1)}L${n1(x)} ${n1(top - roof)}" fill="none" stroke="@trim" stroke-width="${n1(2 * scale)}" stroke-linecap="round"/>`
  return out
}

function church(x, y) {
  return `<rect x="${x - 15}" y="${y - 17}" width="32" height="17" fill="@trim"/><rect x="${x + 2}" y="${y - 17}" width="15" height="17" fill="@snow1"/>` +
    poly([[x - 18, y - 16], [x + 1, y - 29], [x + 20, y - 16]], 'roof') +
    `<rect x="${x - 21}" y="${y - 34}" width="11" height="34" fill="@trim"/><rect x="${x - 15}" y="${y - 34}" width="5" height="34" fill="@snow1"/>` +
    poly([[x - 23, y - 33], [x - 15.5, y - 58], [x - 8, y - 33]], 'roof') +
    `<rect x="${x - 17.5}" y="${y - 27}" width="4" height="7" fill="@window"/><rect x="${x - 4}" y="${y - 11}" width="4" height="8" fill="@window"/><rect x="${x + 6}" y="${y - 11}" width="4" height="8" fill="@window"/>` +
    `<circle cx="${x + 3}" cy="${y - 8}" r="20" fill="url(#ID-windowglow)" opacity="@lit"/>`
}

const lens = (x, y, width, height, opacity) => `<path transform="translate(${n1(x)} ${n1(y)})" d="M0 0q${n1(width * 0.24)} ${n1(-height)} ${n1(width)} 0Q${n1(width * 0.62)} ${n1(-height * 0.45)} 0 ${n1(height * 0.6)}Z" opacity="${n2(opacity)}"/>`

const AURORA = [
  { from: -20, to: 1190, base: (x) => 400 - 0.17 * x + 38 * Math.sin(x * 0.006 + 0.5), height: 235, strength: 1, phase: 1.3 },
  { from: 500, to: 1620, base: (x) => 330 - 0.1 * (x - 500) + 30 * Math.sin(x * 0.008 + 2), height: 200, strength: 0.8, phase: 4.1 },
  { from: 90, to: 920, base: (x) => 215 - 0.05 * x + 24 * Math.sin(x * 0.01 + 4), height: 150, strength: 0.45, phase: 7.7 }
]
function aurora() {
  const wave = (x, phase) => 0.5 + 0.25 * Math.sin(x * 0.013 + phase) + 0.15 * Math.sin(x * 0.031 + phase * 2.1) + 0.1 * Math.sin(x * 0.071 + phase * 3.7)
  let rays = ''
  AURORA.forEach((band, index) => {
    const period = 7 + index * 2.5
    let group = '', held = 0
    rays += `<g class="sw" style="animation-duration: ${19 + index * 7}s">`
    for (let x = band.from; x < band.to; x += 12) {
      const along = (x - band.from) / (band.to - band.from)
      const base = band.base(x), height = band.height * (0.45 + 0.75 * wave(x, band.phase))
      const streak = 0.72 + 0.28 * Math.sin(x * 0.21 + band.phase * 5)
      const opacity = band.strength * (0.2 + 0.8 * wave(x, band.phase + 9)) * streak * Math.sin(Math.PI * along) ** 0.6
      group += `<rect x="${x}" y="${n1(base - height)}" width="13" height="${n1(height)}" opacity="${n2(opacity)}"/>`
      if (++held === 4 || x + 12 >= band.to) {
        rays += `<g class="ar" style="animation-duration: ${period}s; animation-delay: ${n2(-along * period * 2.5)}s">${group}</g>`
        group = ''
        held = 0
      }
    }
    rays += '</g>'
  })
  return `<g id="ID-aurora" opacity="@aur"><g fill="url(#ID-curtain)" filter="url(#ID-soft)">${rays}</g></g>`
}

const captain = (pose) => readFileSync(join(HARBOUR, pose + '.svg'), 'utf8').replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')

const LOOKS = {
  dawn: {
    ship0: '#5a3f6e', ship1: '#35285a', band: '#7654c4', gilt: '#f6c98f', sail0: '#ffe6e0', sail1: '#c7a3c6', mark0: '#6d4cc0', mark1: '#553a9c', mast: '#2a2350', dot: '#f2a53a',
    sky0: '#2e2f6e', sky1: '#7d67ad', sky2: '#e79fb2', sky3: '#ffd8b5', far0: '#c9aecb', far1: '#a892be', mid0: '#9685b8', mid1: '#6f629c', wall0: '#5f548c', wall1: '#41396f',
    shore0: '#272551', shore1: '#3d3a70', snow0: '#ffd9d4', snow1: '#b9a8d8', tree0: '#1e1d48', tree1: '#45427c', forest: '#34306a', haze: '#f6cbd0',
    water0: '#f3c6c8', water1: '#9383b8', water2: '#2b2c62', deep: '#1f2052', rip0: '#fff0e0', rip1: '#2a2a60', glint: '#ffe6d0', cloud: '#ffd9cf',
    cabin: '#a4435a', cabinSh: '#7f3350', trim: '#f6e3e4', roof: '#2b2650', window: '#ffce62', deck: '#b08a93', lip: '#e4bdb7', side: '#35305f', plank: '#7a5b74',
    post: '#241f4c', postHi: '#4a437c', boat: '#31306a', boatIn: '#c58f8f', glowC: '#ffe0b0', sunC: '#fff0c8', glass: '#c9b6c9',
    field: '#fdfcff', fieldText: '#5d5d6a',
    hazeS: 0.6, mirror: 0.5, cloudS: 0.5, lit: 0.8, stars: 0.3, mist: 0.5, smoke: 0.5, glowS: 0.85, glowR: 4.6, gulls: 0.7, fall: 0.85, lampS: 0, poseLit: 0, glintS: 0, dark: 0
  },
  day: {
    ship0: '#6b4a5e', ship1: '#3f2f4c', band: '#7b55d6', gilt: '#f7c860', sail0: '#fbfdff', sail1: '#bfd2e4', mark0: '#6f48d2', mark1: '#5638ad', mast: '#2b3150', dot: '#f5a623',
    sky0: '#3f7fc6', sky1: '#74aee0', sky2: '#bcdcee', sky3: '#f3ecd6', far0: '#b9d3e1', far1: '#9bbdd2', mid0: '#86abc4', mid1: '#6790ae', wall0: '#4f7c9c', wall1: '#345f82',
    shore0: '#1d4059', shore1: '#2f5a70', snow0: '#ffffff', snow1: '#cfe1ee', tree0: '#16364e', tree1: '#2d6170', forest: '#27506a', haze: '#eaf4f4',
    water0: '#a6dad4', water1: '#3d8ea0', water2: '#12405f', deep: '#0e3554', rip0: '#f4fff6', rip1: '#123a57', glint: '#fffbe0', cloud: '#ffffff',
    cabin: '#c0392b', cabinSh: '#96281f', trim: '#fff4e3', roof: '#22384d', window: '#27506a', deck: '#c79a72', lip: '#ecc9a2', side: '#26536a', plank: '#8e5d42',
    post: '#173758', postHi: '#2f6079', boat: '#1f4a66', boatIn: '#d8a678', glowC: '#fff3b8', sunC: '#fff6c8', glass: '#9fc4cf',
    field: '#fdfcff', fieldText: '#5d5d6a',
    hazeS: 0.5, mirror: 0.55, cloudS: 0.6, lit: 0, stars: 0, mist: 0.2, smoke: 0, glowS: 0.8, glowR: 1.9, gulls: 0, fall: 0.85, lampS: 0, poseLit: 0, glintS: 0.8, dark: 0
  },
  sunset: {
    ship0: '#5b3a5c', ship1: '#33244a', band: '#6c49b8', gilt: '#ffbe6e', sail0: '#ffdcbc', sail1: '#bd8fae', mark0: '#6541b4', mark1: '#4d3190', mast: '#271f44', dot: '#f09a2e',
    sky0: '#2c4585', sky1: '#8068a6', sky2: '#f0875c', sky3: '#ffd18c', far0: '#dc9079', far1: '#c0768a', mid0: '#a86680', mid1: '#7d4d76', wall0: '#62406f', wall1: '#40305c',
    shore0: '#211d42', shore1: '#3d3160', snow0: '#ffc9a0', snow1: '#bf8ca6', tree0: '#1b183a', tree1: '#4a3560', forest: '#33284f', haze: '#ffb98a',
    water0: '#ffb47c', water1: '#b26c88', water2: '#2a2a5c', deep: '#1e1d4a', rip0: '#ffe9b8', rip1: '#2a2558', glint: '#fff0c0', cloud: '#ffd0a0',
    cabin: '#9c3b3b', cabinSh: '#74303c', trim: '#ffe3c4', roof: '#241f45', window: '#ffce62', deck: '#b9805f', lip: '#f0b98a', side: '#33284f', plank: '#7c4a3f',
    post: '#1f1b40', postHi: '#4f3b66', boat: '#2c2550', boatIn: '#d08f6c', glowC: '#ffb060', sunC: '#ffe7ad', glass: '#ffe08a',
    field: '#fdfcff', fieldText: '#5d5d6a',
    hazeS: 0.5, mirror: 0.5, cloudS: 0.6, lit: 0.7, stars: 0.25, mist: 0.25, smoke: 0.45, glowS: 0.9, glowR: 4, gulls: 0.7, fall: 0.85, lampS: 0.85, poseLit: 0, glintS: 1, dark: 0
  },
  night: {
    ship0: '#1c2748', ship1: '#101a34', band: '#353a80', gilt: '#7f86a8', sail0: '#6c80ac', sail1: '#41547e', mark0: '#2c2f74', mark1: '#20225a', mast: '#0a1328', dot: '#8a7a52',
    sky0: '#040a1f', sky1: '#0a1b3c', sky2: '#122f56', sky3: '#1d486a', far0: '#1f4a6c', far1: '#153a58', mid0: '#183c5c', mid1: '#102c4b', wall0: '#112e4e', wall1: '#0a1f3b',
    shore0: '#06142b', shore1: '#0e2742', snow0: '#b9d6ea', snow1: '#56809f', tree0: '#040f20', tree1: '#122e48', forest: '#0b2139', haze: '#2f6f96',
    water0: '#1d4c6c', water1: '#0f2c50', water2: '#040e24', deep: '#030c20', rip0: '#a9d6f0', rip1: '#020a1a', glint: '#fff0c0', cloud: '#5f8fb0',
    cabin: '#3a2636', cabinSh: '#2a1c2c', trim: '#8fa5b5', roof: '#081626', window: '#ffce62', deck: '#4d5a78', lip: '#8ea4c0', side: '#0a1830', plank: '#2c3855',
    post: '#07132a', postHi: '#22395a', boat: '#0d2238', boatIn: '#56708c', glowC: '#ffe9a8', sunC: '#ffe7ad', glass: '#ffe08a',
    field: '#23232b', fieldText: '#b4b4c0',
    hazeS: 0.25, mirror: 0.55, cloudS: 0.18, lit: 1, stars: 1, mist: 0.12, smoke: 0.35, glowS: 0, glowR: 1.2, gulls: 0, fall: 0.5, lampS: 1, poseLit: 1, glintS: 0, dark: 1
  }
}
LOOKS.lights = {
  ...LOOKS.night, sky1: '#0a1d3c', sky2: '#103652', sky3: '#1a5560', far0: '#1e5068', far1: '#153c56', mid0: '#184059', mid1: '#102e49', wall0: '#11314c', wall1: '#0a213a',
  shore1: '#0e2a40', snow0: '#c4ece2', snow1: '#5f95aa', tree1: '#123245', forest: '#0b2437', haze: '#2f8f86', water0: '#1e6068', water1: '#0f3350',
  rip0: '#9ff5d0', cloud: '#5fa0a8', hazeS: 0.3,
  ship0: '#17304a', ship1: '#0d2136', band: '#2f4a86', gilt: '#7fc0b0', sail0: '#78b0aa', sail1: '#3f7480', mark0: '#274078', mark1: '#1b2e5c', mast: '#081a2a', dot: '#7fa67a'
}
for (const look of Object.values(LOOKS)) for (const rock of ['far', 'mid', 'wall']) look[rock + '2'] = FjordLight.mix(look[rock + '0'], look[rock + '1'], 0.55)

const FAR = [[540, 640], [590, 600], [640, 612], [700, 566], [745, 592], [792, 546], [838, 588], [884, 558], [935, 604], [990, 584], [1050, 640]]
const MID_LEFT = [[130, 640], [250, 560], [330, 470], [395, 400], [450, 345], [500, 398], [540, 380], [600, 455], [660, 520], [720, 575], [800, 640]]
const MID_RIGHT = [[810, 640], [875, 585], [940, 520], [990, 468], [1040, 400], [1085, 358], [1130, 412], [1180, 384], [1240, 450], [1300, 500], [1380, 560], [1490, 640]]
const WALL_LEFT = [[-30, 640], [-30, 300], [60, 240], [130, 196], [205, 150], [250, 206], [290, 188], [345, 280], [400, 370], [450, 450], [500, 520], [545, 580], [610, 640]]
const WALL_RIGHT = [[1000, 640], [1055, 590], [1110, 522], [1170, 442], [1230, 382], [1290, 330], [1340, 284], [1385, 332], [1430, 300], [1480, 254], [1530, 302], [1616, 268], [1616, 640]]
const SHORE_LEFT = [[0, 640], [0, 552], [50, 546], [110, 558], [170, 574], [230, 592], [290, 608], [350, 624], [405, 640]]
const SHORE_RIGHT = [[1180, 640], [1230, 630], [1290, 614], [1350, 597], [1410, 581], [1470, 567], [1530, 556], [1586, 548], [1586, 640]]
const WISPS = [[40, 330, 430, 20, -6], [1170, 300, 470, 22, 7], [1010, 478, 330, 12, 5], [190, 474, 300, 11, -5], [840, 232, 260, 10, 3], [300, 214, 240, 9, -4], [1320, 204, 280, 11, 6]]

function scene({ poses, ship }) {
  const random = seeded(11)
  const haze = `<rect x="0" y="${HZ - 240}" width="${W}" height="240" fill="url(#ID-haze)" opacity="@hazeS"/>`
  const stop = (offset, paint, opacity) => `<stop offset="${offset}" stop-color="@${paint}"${opacity === undefined ? '' : ` stop-opacity="${opacity}"`}/>`

  let defs = `<linearGradient id="ID-sky" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${HZ}">${stop(0, 'sky0')}${stop(0.38, 'sky1')}${stop(0.76, 'sky2')}${stop(1, 'sky3')}</linearGradient>`
  defs += `<linearGradient id="ID-haze" gradientUnits="userSpaceOnUse" x1="0" y1="${HZ - 240}" x2="0" y2="${HZ}">${stop(0, 'haze', 0)}${stop(1, 'haze', 1)}</linearGradient>`
  defs += `<linearGradient id="ID-water" gradientUnits="userSpaceOnUse" x1="0" y1="${HZ}" x2="0" y2="${H}">${stop(0, 'water0')}${stop(0.4, 'water1')}${stop(1, 'water2')}</linearGradient>`
  defs += `<linearGradient id="ID-deep" gradientUnits="userSpaceOnUse" x1="0" y1="${HZ}" x2="0" y2="${H}">${stop(0, 'deep', 0)}${stop(0.35, 'deep', 0.5)}${stop(0.68, 'deep', 0.9)}${stop(1, 'deep', 0.98)}</linearGradient>`
  defs += `<radialGradient id="ID-glow">${stop(0, 'glowC', 1)}${stop(0.45, 'glowC', 0.35)}${stop(1, 'glowC', 0)}</radialGradient>`
  defs += `<radialGradient id="ID-lamp"><stop offset="0" stop-color="#ffce62"/><stop offset="0.5" stop-color="#ffce62" stop-opacity="0.38"/><stop offset="1" stop-color="#ffce62" stop-opacity="0"/></radialGradient>`
  defs += `<radialGradient id="ID-windowglow"><stop offset="0" stop-color="#ffce62" stop-opacity="0.6"/><stop offset="0.5" stop-color="#ffce62" stop-opacity="0.22"/><stop offset="1" stop-color="#ffce62" stop-opacity="0"/></radialGradient>`
  defs += `<radialGradient id="ID-moonglow"><stop offset="0" stop-color="#ffe9a8" stop-opacity="0.32"/><stop offset="0.5" stop-color="#ffe9a8" stop-opacity="0.1"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient>`
  defs += `<filter id="ID-mistblur" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="14 5"/></filter>`
  defs += `<linearGradient id="ID-curtain" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7b6cff" stop-opacity="0"/><stop offset="0.3" stop-color="#4fd6c8" stop-opacity="0.2"/><stop offset="0.74" stop-color="#5cffb0" stop-opacity="0.75"/><stop offset="0.94" stop-color="#c9ffd9" stop-opacity="0.95"/><stop offset="1" stop-color="#ff9fe0" stop-opacity="0.3"/></linearGradient>`
  defs += `<filter id="ID-soft" x="-10%" y="-20%" width="120%" height="140%"><feGaussianBlur stdDeviation="6 2"/></filter>`
  defs += `<filter id="ID-bloom" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="34"/></filter>`
  defs += `<mask id="ID-crescent"><rect x="-50" y="-50" width="100" height="100" fill="#fff"/><circle cx="-12" cy="-9" r="27" fill="#000"/></mask>`
  defs += `<g id="ID-fir"><path d="M0-62L-8-42H-3L-13-22H-6L-18 0H18L6-22H13L3-42H8Z" fill="@tree0"/><path d="M0-62L-8-42H-3L-13-22H-6L-18 0H-3L-6-22L-1-42Z" fill="@tree1"/></g>`
  const fir = (x, y, scale) => `<use href="#ID-fir" transform="translate(${n1(x)} ${n1(y)}) scale(${n2(scale)})"/>`

  let sky = `<rect width="${W}" height="${HZ + 2}" fill="url(#ID-sky)"/><g opacity="@stars">`
  for (let star = 0; star < 150; star++) sky += `<circle cx="${n1(random() * W)}" cy="${n1(random() * HZ * 0.9)}" r="${n1(0.7 + random() * 1.1)}" fill="#ffffee" opacity="${n2(0.3 + random() * 0.65)}"/>`
  for (let star = 0; star < 7; star++) sky += `<path transform="translate(${n1(random() * W)} ${n1(40 + random() * 330)}) scale(${n2(0.25 + random() * 0.3)})" d="M0-12C1-3 2-2 9 0C2 1 1 3 0 12C-1 3-2 1-9 0C-2-2-1-3 0-12" fill="#fff5d8"/>`
  sky += `<path transform="translate(1307 162) scale(0.95)" d="M0-12C1-3 2-2 9 0C2 1 1 3 0 12C-1 3-2 1-9 0C-2-2-1-3 0-12" fill="#fffbe6"/></g>`
  sky += `<use href="#ID-aurora" filter="url(#ID-bloom)" opacity="0.55"/>` + aurora()
  sky += `<g transform="@glowAt"><circle r="100" fill="url(#ID-glow)" opacity="@glowS"/></g>`
  sky += `<g transform="@sunAt"><circle r="10" fill="@sunC" opacity="@sunS"/></g>`
  sky += `<g transform="@moonAt" opacity="@moonS"><circle r="120" fill="url(#ID-moonglow)"/><g transform="rotate(-28)"><circle r="30" fill="#ffd98a" mask="url(#ID-crescent)"/></g></g>`
  sky += `<g fill="@cloud" opacity="@cloudS">`
  for (const [x, y, length, thick, turn] of WISPS) sky += `<path transform="translate(${x} ${y}) rotate(${turn})" d="M0 0Q${n1(length * 0.45)} ${-thick} ${length} 0Q${n1(length * 0.55)} ${n1(thick * 0.35)} 0 0Z"/>`
  sky += `</g><g fill="none" stroke="@shore0" stroke-width="2" stroke-linecap="round" opacity="@gulls"><path d="M612 300q7-8 13-1q7-7 14 0"/><path d="M652 322q5-6 10-1q5-5 11 0"/><path d="M585 330q4-5 8-1q4-4 9 0"/></g>`

  let land = mountain(FAR, [1, 3, 5, 7, 9], [], 'far', 0, 0.3, random) + haze
  land += mountain(MID_LEFT, [4, 6], [2, 3], 'mid', 440, 0.26, random)
  land += mountain(MID_RIGHT, [5, 7], [2, 4], 'mid', 440, 0.26, random) + haze
  land += mountain(WALL_LEFT, [4, 6], [2, 3], 'wall', 330, 0.24, random)
  land += mountain(WALL_RIGHT, [6, 9], [3, 5], 'wall', 360, 0.24, random)
  land += `<g fill="@cloud" opacity="@cloudS"><path transform="translate(30 392) rotate(-3)" d="M0 0Q110-16 270 0Q140 9 0 0Z"/><path transform="translate(1090 428) rotate(4)" d="M0 0Q80-13 190 0Q100 7 0 0Z"/></g>`
  land += forest(-10, 600, (x) => Math.max(0, (600 - x) / 600) * 56, random)
  land += forest(1010, W + 10, (x) => Math.max(0, (x - 1010) / 580) * 56, random)
  land += `<g fill="#ffffff" opacity="@fall"><path d="M367 420L371 420L374 466L379 470L377 520L383 526L380 612L364 612L369 528L366 520L370 472L367 466Z"/><path d="M372 470L374 470L373 520L371 520Z" opacity="0.5"/><ellipse cx="371" cy="617" rx="30" ry="8" opacity="0.6"/></g>`
  land += poly(SHORE_LEFT, 'shore0') + poly([...SHORE_LEFT.slice(1), ...SHORE_LEFT.slice(1).reverse().map(([x, y]) => [x, y + 7])], 'shore1')
  land += poly(SHORE_RIGHT, 'shore0') + poly([...SHORE_RIGHT.slice(0, -1), ...SHORE_RIGHT.slice(0, -1).reverse().map(([x, y]) => [x, y + 7])], 'shore1')
  for (const x of [1574, 1496, 1404, 1338, 1245]) land += fir(x, heightAt(SHORE_RIGHT, x) + 3, 0.55 + random() * 0.5)
  for (const x of [14, 46, 80, 112, 150, 182, 222, 262, 304, 338]) land += fir(x, heightAt(SHORE_LEFT, x) + 3, 0.6 + random() * 0.85)
  land += cabin(1536, heightAt(SHORE_RIGHT, 1536) + 4, 1)
  land += cabin(1452, heightAt(SHORE_RIGHT, 1452) + 4, 1.25)
  land += church(1372, Math.round(heightAt(SHORE_RIGHT, 1372) + 4))
  land += cabin(1288, 626, 0.95, 4)
  land += `<g fill="@trim" opacity="@smoke"><ellipse cx="1472" cy="528" rx="5" ry="4"/><ellipse cx="1479" cy="514" rx="7" ry="5" opacity="0.8"/><ellipse cx="1490" cy="497" rx="10" ry="6" opacity="0.55"/><ellipse cx="1506" cy="478" rx="13" ry="7" opacity="0.3"/></g>`

  let water = `<rect x="0" y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#ID-water)"/>`
  water += `<use href="#ID-aurora" transform="translate(0 ${HZ * 2}) scale(1 -1)" opacity="0.45"/>`
  water += `<g opacity="@mirror"><use href="#ID-land" transform="translate(0 ${HZ * 2}) scale(1 -1)"/></g>`
  water += `<rect x="0" y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#ID-deep)"/>`
  water += `<rect x="0" y="${HZ - 1}" width="${W}" height="2.5" fill="@rip0" opacity="0.35"/>`
  water += `<g fill="none" stroke="@rip0" stroke-width="1.6" stroke-linecap="round" opacity="0.7"><path d="M722 ${HZ + 2}h70M730 ${HZ + 6}h96M748 ${HZ + 11}h120"/></g>`
  const ripples = ['', '']
  for (let ripple = 0; ripple < 190; ripple++) {
    const depth = random() ** 1.6, light = random() < 0.45
    ripples[light ? 0 : 1] += lens(random() * (W + 200) - 100, HZ + 6 + depth * (H - HZ - 10), (18 + 190 * depth) * (0.5 + random()), 1.2 + 3.4 * depth, light ? 0.12 + 0.3 * random() : 0.12 + 0.26 * random())
  }
  water += `<g fill="@rip0">${ripples[0]}</g><g fill="@rip1">${ripples[1]}</g>`
  const glints = (count, narrow, strength) => {
    let out = ''
    for (let glint = 0; glint < count; glint++) {
      const depth = random() ** 1.2, width = 10 + 70 * depth
      out += lens((random() - 0.5) * (narrow + 300 * depth) - width / 2, HZ + 5 + depth * (H - HZ) * 0.82, width, 1.4 + 3 * depth, strength + random() * 0.45)
    }
    return out
  }
  water += `<g transform="@sunGlintAt" opacity="@sunGlintS" fill="@glint">${glints(70, 40, 0.35)}</g>`
  water += `<g transform="@moonGlintAt" opacity="@moonGlintS" fill="@glint">${glints(45, 30, 0.3)}</g>`
  water += `<g fill="#ffffff" filter="url(#ID-mistblur)" opacity="@mist"><ellipse cx="760" cy="${HZ - 4}" rx="330" ry="9"/><ellipse cx="300" cy="${HZ + 2}" rx="260" ry="7"/><ellipse cx="1130" cy="${HZ}" rx="210" ry="6"/></g>`
  if (ship) {
    defs += yarcShip() + `<clipPath id="ID-afloat"><rect x="-500" y="0" width="1000" height="714"/></clipPath><clipPath id="ID-sunk"><rect x="-500" y="714" width="1000" height="278"/></clipPath>`
    let wake = ''
    for (let step = 0; step < 11; step++) {
      const fade = 0.85 - step * 0.07, delay = n2(-step * 0.22)
      wake += `<g class="wk" style="animation-delay: ${delay}s">${lens(136 + step * 50 + random() * 14, 719 + step * 4, 84 + step * 14, 3.4, fade)}${lens(156 + step * 54 + random() * 14, 715 + step * 0.6, 66 + step * 11, 2.4, fade * 0.8)}</g>`
    }
    for (let step = 0; step < 5; step++) wake += `<g class="wk" style="animation-delay: ${n2(-step * 0.4)}s">${lens(-178 + step * 15, 716 + step * 2.6, 58 - step * 5, 3.6, 0.8 - step * 0.1)}</g>`
    water += `<g transform="@shipX">` +
      `<g fill="none" stroke="@rip0" stroke-width="1.6"><ellipse class="rg" cx="0" cy="722" rx="250" ry="11" opacity="0.4"/><ellipse class="rg" style="animation-delay: -1.8s" cx="0" cy="727" rx="340" ry="19" opacity="0.26"/></g>` +
      `<g clip-path="url(#ID-sunk)" opacity="0.32"><use href="#ID-ship" transform="translate(0 714) scale(1 -1)"/></g>` +
      `<g fill="@deep" opacity="0.5">${lens(-150, 721, 300, 6, 0.9)}${lens(-90, 733, 210, 5, 0.6)}</g>` +
      `<g clip-path="url(#ID-afloat)"><use href="#ID-ship" transform="translate(0 714)"/></g>` +
      `<circle cx="150" cy="603" r="26" fill="url(#ID-windowglow)" opacity="@dark"/><circle cx="92" cy="660" r="44" fill="url(#ID-windowglow)" opacity="@dark"/>` +
      `<path d="M-126 715q128 7 258 0" fill="none" stroke="@rip0" stroke-width="2" opacity="0.75"/>` +
      `<g fill="@rip0">${wake}</g></g>`
  }
  const rock = (x, y, scale) => `<g transform="translate(${x} ${y}) scale(${scale})"><ellipse cx="6" cy="5" rx="62" ry="7" fill="@deep" opacity="0.45"/><path d="M-52 4L-40-16L-18-30L8-26L30-34L50-12L58 4Z" fill="@shore0"/><path d="M-40-16L-18-30L8-26L-6-12L-30-6Z" fill="@shore1"/><path d="M30-34L50-12L34-10L22-22Z" fill="@shore1" opacity="0.7"/><path d="M-60 8q14 5 30 2M34 9q16 4 30 0" fill="none" stroke="@rip0" stroke-width="1.5" opacity="0.5"/></g>`
  water += rock(120, 902, 1.25) + rock(236, 948, 0.8) + rock(40, 962, 1)

  const topFar = [1236, 813], topNear = [1586, 716], lipFar = [1234, 826], lipNear = [1586, 876]
  const post = (x, top, bottom, width) => `<rect x="${n1(x - width / 2)}" y="${top}" width="${width}" height="${bottom - top}" fill="@post"/><rect x="${n1(x - width / 2)}" y="${top}" width="${n1(width * 0.3)}" height="${bottom - top}" fill="@postHi"/><ellipse cx="${x}" cy="${top}" rx="${width / 2}" ry="${n1(width * 0.2)}" fill="@postHi"/><rect x="${n1(x - width / 2)}" y="${top + 11}" width="${width}" height="3" fill="@lip" opacity="0.55"/>`
  let jetty = poly([[1586, 935], [1234, 866], [1196, 884], [1320, 915], [1586, 992]], 'deep', ' opacity="0.45"')
  jetty += `<g transform="translate(1088 908)"><path d="M-96 18Q0 30 92 16L60 26Q0 34-70 27Z" fill="@deep" opacity="0.5"/><path d="M-92-8Q-40 6 0 7Q52 6 94-13L74 15Q0 24-70 15Z" fill="@boat"/><path d="M-80-5Q-20 7 82-9L70 2Q0 11-66 4Z" fill="@boatIn"/><path d="M-92-8Q-40 6 0 7Q52 6 94-13" fill="none" stroke="@lip" stroke-width="2.4" stroke-linecap="round"/><path d="M-34 1L-30 7M18 3L22 9" fill="none" stroke="@boat" stroke-width="5" stroke-linecap="round"/><path d="M94-13Q130-30 150-70" fill="none" stroke="@post" stroke-width="1.6"/></g>`
  jetty += post(1484, 688, 752, 18) + post(1340, 752, 792, 14)
  jetty += poly([topNear, topFar, lipFar, lipNear], 'deck')
  let planks = ''
  for (let plank = 1; plank <= 13; plank++) { const from = lerp(topNear, topFar, (plank / 14) ** 0.85), to = lerp(lipNear, lipFar, (plank / 14) ** 0.85); planks += `M${n1(from[0])} ${n1(from[1])}L${n1(to[0])} ${n1(to[1])}` }
  jetty += `<path d="${planks}" fill="none" stroke="@plank" stroke-width="1.5" opacity="0.7"/>`
  jetty += poly([lipNear, lipFar, [1234, 836], [1586, 890]], 'lip') + poly([[1586, 890], [1234, 836], [1234, 866], [1586, 935]], 'side')
  jetty += post(1546, 838, 992, 26) + post(1452, 826, 968, 21) + post(1238, 792, 884, 14)
  jetty += `<path d="M1232 884q10 5 26 2" fill="none" stroke="@rip0" stroke-width="1.5" opacity="0.5"/>`
  jetty += `<g transform="translate(1404 820)"><circle cy="-14" r="95" fill="url(#ID-lamp)" opacity="@lampS"/><ellipse cx="4" cy="1" rx="14" ry="3" fill="#09152d" opacity="0.4"/><rect x="-8" y="-4" width="16" height="5" fill="@post"/><rect x="-6" y="-24" width="12" height="20" fill="@glass"/><rect x="-6.6" y="-24" width="1.8" height="20" fill="@post"/><rect x="4.8" y="-24" width="1.8" height="20" fill="@post"/><path d="M-9-24H9L5-31H-5Z" fill="@post"/><path d="M-5-31Q0-43 5-31" fill="none" stroke="@post" stroke-width="1.8"/></g>`
  const seat = 'transform="translate(1269 779) scale(-1 1)"'
  if (poses.includes('day')) jetty += `<g ${seat} opacity="@poseRest">${captain('rest-day')}</g>`
  if (poses.includes('watch')) jetty += `<g ${seat} opacity="@poseWatch">${captain('watch')}</g>`
  if (poses.includes('lit')) jetty += `<g ${seat} opacity="@poseLit">${captain('rest-lit')}</g>`

  return `<defs>${defs}</defs>${sky}<g id="ID-land">${land}</g>${water}${jetty}`
}

const TOKEN = / (fill|stroke|stop-color|opacity|transform)="@(\w+)"/g
const still = (key, light, ship) => scene({ poses: [light.poseLit > 0.5 ? 'lit' : light.poseWatch ? 'watch' : 'day'], ship }).replaceAll('ID-', key + '-').replace(TOKEN, (_, attribute, name) => ` ${attribute}="${light[name]}"`)

const names = [...new Set([...scene({ poses: ['day', 'watch', 'lit'], ship: true }).matchAll(TOKEN)].filter(([, attribute]) => attribute !== 'transform').map(([, , name]) => name))].concat(['field', 'fieldText'])
const short = Object.fromEntries(names.map((name, index) => [name, 'v' + index.toString(36)]))
const PREFIX = { fill: 'f', stroke: 's', 'stop-color': 'c', opacity: 'o' }
function live() {
  const rules = new Set()
  const markup = scene({ poses: ['day', 'watch', 'lit'], ship: true }).replaceAll('ID-', 'live-').replace(/<[a-zA-Z][^<>]*>/g, (tag) => {
    const classes = []
    const bare = tag.replace(TOKEN, (_, attribute, name) => {
      if (attribute === 'transform') return ` transform="{{${name}}}"`
      classes.push(`${PREFIX[attribute]}-${short[name]}`)
      rules.add(`.${PREFIX[attribute]}-${short[name]}{${attribute}:var(--${short[name]})}`)
      return ''
    })
    return classes.length ? bare.replace(/(\/?>)$/, ` class="${classes.join(' ')}"$1`) : bare
  })
  return { markup, css: [...rules].join('') }
}

const HOURS = { dawn: [6.3, 1, 'Dawn', 'Main'], day: [13, 1, 'Day', 'Day'], sunset: [18.2, 1, 'Sunset', 'Sunset'], night: [23, 1, 'Night, strong northern lights', 'Night'], faint: [23, 0.33, 'Night, faint northern lights', 'NightFaint'], ship: [17.15, 1, 'The YARC ship passes', 'ShipPasses'] }
const frame = (inner, attributes) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" ${attributes}>${inner}</svg>`
const closeAll = (markup) => markup.replace(' xmlns="http://www.w3.org/2000/svg"', '').replace(/<(\w+)([^<>]*?)\/>/g, '<$1$2></$1>')

const out = join(here, 'out')
mkdirSync(join(out, 'svg'), { recursive: true })
mkdirSync(join(out, 'root', 'project'), { recursive: true })
const keys = Object.keys(HOURS)
const lightOf = (key) => FjordLight.at(LOOKS, HOURS[key][0], HOURS[key][1], key === 'ship')
writeFileSync(join(out, 'svg', 'sheet.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W * 2 + 40} ${H * 3 + 80}" width="${W * 2 + 40}" height="${H * 3 + 80}"><rect width="100%" height="100%" fill="#222"/>` +
  keys.map((key, index) => frame(still(key, lightOf(key), key === 'ship'), `x="${(index % 2) * (W + 40)}" y="${Math.floor(index / 2) * (H + 40)}" width="${W}" height="${H}"`)).join('') + '</svg>')
if (process.argv[2]) writeFileSync(join(out, 'svg', 'one.svg'), frame(still('one', FjordLight.at(LOOKS, Number(process.argv[2]), Number(process.argv[3] ?? 1))), `width="${W}" height="${H}"`))

const searchField = (background, color) => `<div style="position: absolute; left: 257px; top: 280px; width: 766px; height: 64px; box-sizing: border-box; border-radius: 12px; background: ${background}; box-shadow: 0 14px 44px rgba(8, 16, 44, 0.3); display: flex; align-items: center; gap: 14px; padding: 0 20px; font: 17px system-ui, sans-serif; color: ${color}"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg><span style="flex: 1">Search or Enter URL…</span></div>`
const page = ({ title, helmet = '', root, body, script }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<style>
body{margin:0}
${helmet}</style>
</helmet>
<div ${root}>
${body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":1280,"height":800}}'>
${script}
</script>
</body>
</html>
`
const art = (inner, label) => closeAll(frame(inner, `preserveAspectRatio="xMidYMid slice" role="img" aria-label="${label}" style="position: absolute; left: 0; top: 0; width: 100%; height: 100%"`))

const MOTION = '@keyframes wk{from{opacity:1;transform:translateX(0)}to{opacity:0;transform:translateX(52px)}}.wk{animation:wk 2.4s linear infinite}\n@keyframes rg{from{opacity:1;transform:scale(.72)}to{opacity:0;transform:scale(1.22)}}.rg{transform-box:fill-box;transform-origin:center;animation:rg 3.6s ease-out infinite}\n@keyframes ar{0%,100%{opacity:1;transform:scaleY(1)}50%{opacity:.28;transform:scaleY(.8)}}.ar{transform-box:fill-box;transform-origin:50% 100%;animation:ar 8s ease-in-out infinite;animation-play-state:var(--ap,running)}\n@keyframes sw{0%,100%{transform:translateX(-18px)}50%{transform:translateX(18px)}}.sw{animation:sw 20s ease-in-out infinite;animation-play-state:var(--ap,running)}\n@media (prefers-reduced-motion:reduce){.wk,.rg,.ar,.sw{animation:none}}\n'
for (const key of keys) {
  const light = lightOf(key), [, , title, file] = HOURS[key]
  writeFileSync(join(out, 'root', 'project', file + '.dc.html'), page({
    title: 'Fjord: ' + title,
    helmet: light.aur > 0 || key === 'ship' ? MOTION : '',
    root: `style="position: relative; width: 1280px; height: 800px; overflow: hidden; background: ${light.sky0}; --ap: ${light.aur > 0 ? 'running' : 'paused'}"`,
    body: art(still(key, light, key === 'ship'), 'The Fjord: ' + title.toLowerCase()) + '\n' + searchField(light.field, light.fieldText),
    script: 'class Component extends DCLogic {\nrenderVals() {\nreturn {};\n}\n}'
  }))
}

const { markup, css } = live()
const panel = `<div style="position: absolute; left: 24px; bottom: 24px; width: 400px; box-sizing: border-box; padding: 16px 18px; border-radius: 12px; background: rgba(10, 16, 38, 0.78); color: #f2f4fa; font: 14px system-ui, sans-serif; display: flex; flex-direction: column; gap: 12px">
<div style="display: flex; align-items: center; gap: 14px"><button type="button" onClick="{{ togglePlay }}" style="min-width: 112px; min-height: 44px; border: 0; border-radius: 8px; background: #ffbe32; color: #1a1a2e; font: 600 14px system-ui, sans-serif; cursor: pointer">{{ playLabel }}</button><span style="font-size: 26px; font-weight: 600; font-variant-numeric: tabular-nums">{{ clock }}</span></div>
<label style="display: flex; flex-direction: column; gap: 6px">Hour of the day<input type="range" min="0" max="24" step="0.05" value="{{ hour }}" onChange="{{ setHour }}" style="width: 100%; min-height: 28px; margin: 0; accent-color: #ffbe32"></label>
<label style="display: flex; flex-direction: column; gap: 6px">Northern lights tonight<input type="range" min="0" max="1" step="0.01" value="{{ lights }}" onChange="{{ setLights }}" style="width: 100%; min-height: 28px; margin: 0; accent-color: #5cffb0"></label>
<label style="display: flex; align-items: center; gap: 10px; min-height: 44px"><input type="checkbox" checked="{{ sails }}" onChange="{{ setSails }}" style="width: 20px; height: 20px; margin: 0; accent-color: #a583f5">The YARC ship sails today, 16:12 to 18:00</label>
</div>`
writeFileSync(join(out, 'root', 'project', 'AnyHour.dc.html'), page({
  title: 'Fjord: any hour',
  helmet: css + '\n' + MOTION,
  root: `ref="{{ rootRef }}" style="position: relative; width: 1280px; height: 800px; overflow: hidden; background: #040a1f"`,
  body: art(markup, 'The Fjord, lit for the chosen hour') + '\n' + searchField(`var(--${short.field})`, `var(--${short.fieldText})`) + '\n' + panel,
  script: `class Component extends DCLogic {
light() {
if (!this.fjord) this.fjord = (function () {
${lightSource}
return { light: FjordLight, looks: ${JSON.stringify(LOOKS)}, names: ${JSON.stringify(short)} };
})();
return this.fjord;
}
paint() {
if (!this.root || !this.values) return;
var names = this.light().names;
for (var name in names) this.root.style.setProperty('--' + names[name], String(this.values[name]));
this.root.style.setProperty('--ap', this.values.aur > 0 ? 'running' : 'paused');
}
componentDidMount() { this.paint(); }
componentDidUpdate() { this.paint(); }
componentWillUnmount() { clearInterval(this.timer); }
renderVals() {
var self = this, state = this.state || {};
var hour = state.hour == null ? 17 : state.hour, lights = state.lights == null ? 1 : state.lights, sails = state.sails == null ? true : state.sails;
var fjord = this.light();
this.values = fjord.light.at(fjord.looks, hour, lights, sails);
this.paint();
var minutes = Math.round(hour * 60) % 1440;
var two = function (value) { return (value < 10 ? '0' : '') + value; };
return {
rootRef: function (element) { self.root = element; self.paint(); },
sunAt: this.values.sunAt, glowAt: this.values.glowAt, moonAt: this.values.moonAt,
sunGlintAt: this.values.sunGlintAt, moonGlintAt: this.values.moonGlintAt, shipX: this.values.shipX,
sails: sails, setSails: function (event) { self.setState({ sails: event.target.checked }); },
hour: hour, lights: lights, clock: two(Math.floor(minutes / 60)) + ':' + two(minutes % 60),
playLabel: state.playing ? 'Pause' : 'Play a day',
setHour: function (event) { self.setState({ hour: Number(event.target.value) }); },
setLights: function (event) { self.setState({ lights: Number(event.target.value) }); },
togglePlay: function () {
clearInterval(self.timer);
if (!(self.state || {}).playing) self.timer = setInterval(function () {
var now = (self.state || {}).hour;
self.setState({ hour: Math.round((((now == null ? 17 : now) + 0.02) % 24) * 100) / 100 });
}, 50);
self.setState({ playing: !(self.state || {}).playing });
}
};
}
}`
}))

const boards = {}, order = []
keys.forEach((key, index) => {
  const path = HOURS[key][3] + '.dc.html'
  if (key === 'ship') index = 6
  boards[path] = { x: (index % 3) * 1360, y: Math.floor(index / 3) * 920, w: 1280, h: 800, title: HOURS[key][2] }
  order.push(path)
})
boards['AnyHour.dc.html'] = { x: 2720, y: 920, w: 1280, h: 800, title: 'Any hour, computed', is_interactive: true }
order.push('AnyHour.dc.html')
writeFileSync(join(out, 'root', 'project', 'canvas.json'), JSON.stringify({
  v: 3, createdOnFiles: { v: 1, at: new Date().toISOString() }, title: 'YARC Fjord scene', launch: { view: 'canvas' }, pages: [], boards, order,
  notes: { heading: { x: 0, y: -300, text: 'The Fjord', kind: 'title1', maxW: 4000 } }, designSystems: []
}))
for (const path of order) console.log(path, readFileSync(join(out, 'root', 'project', path)).length, 'bytes')
console.log('variables', names.length)
