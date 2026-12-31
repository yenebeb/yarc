import { W, H, HZ, seeded, n1, n2, P, lerp, poly, crag, snowline, shadedFaces, snowCaps, heightAt, lens } from './draw.mjs'

const rock = (x, y, scale) => `<g transform="translate(${x} ${y}) scale(${scale})"><ellipse cx="6" cy="5" rx="62" ry="7" fill="{deep}" opacity="0.45"/><path d="M-52 4L-40-16L-18-30L8-26L30-34L50-12L58 4Z" fill="{shore0}"/><path d="M-40-16L-18-30L8-26L-6-12L-30-6Z" fill="{shore1}"/><path d="M30-34L50-12L34-10L22-22Z" fill="{shore1}" opacity="0.7"/><path d="M-60 8q14 5 30 2M34 9q16 4 30 0" fill="none" stroke="{rip0}" stroke-width="1.5" opacity="0.5"/></g>`

export function draw() {
  const topFar = [1236, 813], topNear = [1586, 716], lipFar = [1234, 826], lipNear = [1586, 876]
  const post = (x, top, bottom, width) => `<rect x="${n1(x - width / 2)}" y="${top}" width="${width}" height="${bottom - top}" fill="{post}"/><rect x="${n1(x - width / 2)}" y="${top}" width="${n1(width * 0.3)}" height="${bottom - top}" fill="{postHi}"/><ellipse cx="${x}" cy="${top}" rx="${width / 2}" ry="${n1(width * 0.2)}" fill="{postHi}"/><rect x="${n1(x - width / 2)}" y="${top + 11}" width="${width}" height="3" fill="{lip}" opacity="0.55"/>`
  let jetty = poly([[1586, 935], [1234, 866], [1196, 884], [1320, 915], [1586, 992]], 'deep', ' opacity="0.45"')
  jetty += post(1484, 688, 752, 18) + post(1340, 752, 792, 14)
  jetty += poly([topNear, topFar, lipFar, lipNear], 'deck')
  let planks = ''
  for (let plank = 1; plank <= 13; plank++) { const from = lerp(topNear, topFar, (plank / 14) ** 0.85), to = lerp(lipNear, lipFar, (plank / 14) ** 0.85); planks += `M${n1(from[0])} ${n1(from[1])}L${n1(to[0])} ${n1(to[1])}` }
  jetty += `<path d="${planks}" fill="none" stroke="{plank}" stroke-width="1.5" opacity="0.7"/>`
  jetty += poly([lipNear, lipFar, [1234, 836], [1586, 890]], 'lip') + poly([[1586, 890], [1234, 836], [1234, 866], [1586, 935]], 'side')
  jetty += post(1546, 838, 992, 26) + post(1452, 826, 968, 21) + post(1238, 792, 884, 14)
  jetty += `<path d="M1232 884q10 5 26 2" fill="none" stroke="{rip0}" stroke-width="1.5" opacity="0.5"/>`
  jetty += `<g transform="translate(1404 820)"><circle cy="-14" r="95" fill="url(#lamp)" opacity="{lampS}"/><ellipse cx="4" cy="1" rx="14" ry="3" fill="#09152d" opacity="0.4"/><rect x="-8" y="-4" width="16" height="5" fill="{post}"/><rect x="-6" y="-24" width="12" height="20" fill="{glass}"/><rect x="-6.6" y="-24" width="1.8" height="20" fill="{post}"/><rect x="4.8" y="-24" width="1.8" height="20" fill="{post}"/><path d="M-9-24H9L5-31H-5Z" fill="{post}"/><path d="M-5-31Q0-43 5-31" fill="none" stroke="{post}" stroke-width="1.8"/></g>`
  return `<defs><radialGradient id="lamp"><stop offset="0" stop-color="#ffce62"/><stop offset="0.5" stop-color="#ffce62" stop-opacity="0.38"/><stop offset="1" stop-color="#ffce62" stop-opacity="0"/></radialGradient></defs>` +
    rock(120, 902, 1.25) + rock(236, 948, 0.8) + rock(40, 962, 1) + jetty
}
