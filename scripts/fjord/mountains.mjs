import { W, H, HZ, seeded, n1, n2, P, lerp, poly, crag, snowline, shadedFaces, snowCaps, heightAt, lens } from './draw.mjs'

const stop = (offset, paint, opacity) => `<stop offset="${offset}" stop-color="{${paint}}"${opacity === undefined ? '' : ` stop-opacity="${opacity}"`}/>`
const FAR = [[540, 640], [590, 600], [640, 612], [700, 566], [745, 592], [792, 546], [838, 588], [884, 558], [935, 604], [990, 584], [1050, 640]]
const MID_LEFT = [[130, 640], [250, 560], [330, 470], [395, 400], [450, 345], [500, 398], [540, 380], [600, 455], [660, 520], [720, 575], [800, 640]]
const MID_RIGHT = [[810, 640], [875, 585], [940, 520], [990, 468], [1040, 400], [1085, 358], [1130, 412], [1180, 384], [1240, 450], [1300, 500], [1380, 560], [1490, 640]]
const WALL_LEFT = [[-30, 640], [-30, 300], [60, 240], [130, 196], [205, 150], [250, 206], [290, 188], [345, 280], [400, 370], [450, 450], [500, 520], [545, 580], [610, 640]]
const WALL_RIGHT = [[1000, 640], [1055, 590], [1110, 522], [1170, 442], [1230, 382], [1290, 330], [1340, 284], [1385, 332], [1430, 300], [1480, 254], [1530, 302], [1616, 268], [1616, 640]]
function mountain(keyPoints, peaks, gullies, rock, snowLevel, lean, random) {
  const outline = crag(keyPoints, random)
  let out = poly(outline, rock + '0')
  for (const gully of gullies) {
    const [x, y] = outline[gully * 2], length = Math.min(210, (HZ - y) * 0.62)
    out += poly([[x, y], [x + length * 0.2, y + length * 0.36], [x + length * 0.46, y + length], [x + length * 0.1, y + length * 0.8], [x - length * 0.04, y + length * 0.4]], rock + '0/' + rock + '1/55')
  }
  for (const face of shadedFaces(outline, peaks, HZ, lean, false, random)) {
    out += poly(face, rock + '1')
    const [x, y] = face[0], height = HZ - y
    out += poly([[x + height * 0.2, y + height * 0.34], [x + height * 0.36, y + height * 0.5], [x + height * 0.4, y + height * 0.86], [x + height * 0.27, y + height * 0.66]], rock + '0/' + rock + '1/55', ' opacity="0.55"')
  }
  if (!snowLevel) return out
  for (const cap of snowCaps(outline, snowLevel, random)) out += poly(cap, 'snow0')
  for (const face of shadedFaces(outline, peaks, snowLevel, lean, true, random)) out += poly(face, 'snow1')
  return out
}


export function draw() {
  const random = seeded(23)
  const haze = `<rect x="0" y="${HZ - 240}" width="${W}" height="240" fill="url(#haze)" opacity="{hazeS}"/>`
  let land = mountain(FAR, [1, 3, 5, 7, 9], [], 'far', 0, 0.3, random) + haze
  land += mountain(MID_LEFT, [4, 6], [2, 3], 'mid', 440, 0.26, random)
  land += mountain(MID_RIGHT, [5, 7], [2, 4], 'mid', 440, 0.26, random) + haze
  land += mountain(WALL_LEFT, [4, 6], [2, 3], 'wall', 330, 0.24, random)
  land += mountain(WALL_RIGHT, [6, 9], [3, 5], 'wall', 360, 0.24, random)
  land += `<g fill="{cloud}" opacity="{cloudS}"><path transform="translate(30 392) rotate(-3)" d="M0 0Q110-16 270 0Q140 9 0 0Z"/><path transform="translate(1090 428) rotate(4)" d="M0 0Q80-13 190 0Q100 7 0 0Z"/></g>`
  land += `<g fill="#ffffff" opacity="{fall}"><path d="M367 420L371 420L374 466L379 470L377 520L383 526L380 612L364 612L369 528L366 520L370 472L367 466Z"/><ellipse cx="371" cy="617" rx="30" ry="8" opacity="0.6"/></g>`
  return `<defs><linearGradient id="haze" x2="0" y2="1">${stop(0, 'haze', 0)}${stop(1, 'haze', 1)}</linearGradient></defs>${land}`
}
