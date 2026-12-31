import { angular, fill, lerp, line, placed, ripple, rounded, stop } from './draw.mjs'

const BACK = [[1238, 800], [1590, 741]]
const FRONT = [[1252, 838], [1690, 886]]
const deckAt = (out, across) => lerp(lerp(...BACK, out), lerp(...FRONT, out), across)
const down = ([x, y], drop) => [x, y + drop]
/** A strip along the deck's front edge, which looks thicker toward the viewer. */
const front = (from, to) => angular([down(deckAt(0, 1), from * 0.62), down(deckAt(1, 1), from), down(deckAt(1, 1), to), down(deckAt(0, 1), to * 0.62)])
const SEAMS = [0, 0.09, 0.18, 0.28, 0.38, 0.49, 0.6, 0.72, 0.84, 1]
const plank = (index) => angular([deckAt(SEAMS[index], 0), deckAt(SEAMS[index + 1], 0), deckAt(SEAMS[index + 1], 1), deckAt(SEAMS[index], 1)])
const seam = (out) => [deckAt(out, 0), deckAt(out, 1), down(deckAt(out, 1), 5 + 4 * out)].map(([x, y]) => rounded(x) + ' ' + rounded(y)).join('L')

function deck() {
  const [back, corner, farCorner] = [deckAt(0, 0), deckAt(0, 1), deckAt(1, 0)]
  return fill('side', angular([back, corner, down(corner, 25), down(back, 22)]) + front(0, 40)) +
    fill('post', front(9, 21) + angular([[1262, 868], [1300, 866], [1586, 926], [1586, 940]])) +
    fill('deck', angular([back, farCorner, deckAt(1, 1), corner])) +
    fill('deck/plank/18', [1, 4, 6, 8].map(plank).join('')) + fill('deck/lip/26', [2, 7].map(plank).join('')) +
    fill('lip', front(0, 10) + angular([back, corner, down(corner, 6), down(back, 5)]) + angular([back, farCorner, down(farCorner, 3.4), down(back, 2)])) +
    line('plank', 1.4, SEAMS.slice(1, -1).map((out) => 'M' + seam(out)).join(''))
}

function pole(x, top, foot, width) {
  const left = x - width / 2, right = x + width / 2, rise = rounded(width * 0.16)
  return fill('deep', ripple(rounded(left - width * 0.5), foot + rise, width * 2, rise * 2), ' opacity="0.7"') +
    fill('post', `M${left} ${top}V${foot}Q${x} ${foot + rise * 2} ${right} ${foot}V${top}Z`) +
    fill('postHi', `M${left} ${top}H${rounded(left + width * 0.2)}V${rounded(foot - width)}L${left} ${foot}Z`)
}

function post(x, top, foot, width) {
  const rise = rounded(width * 0.16), [left, right] = [x - width / 2 - 0.6, x + width / 2 + 0.6]
  const rope = [0, 4.4, 8.8].map((turn) => rounded(top + width * 0.62 + turn)).map((y) => `M${left} ${y}Q${x} ${rounded(y + rise * 2)} ${right} ${y}`)
  return pole(x, top, foot, width) + line('plank', 2.4, rope.join('')) +
    `<ellipse cx="${x}" cy="${top}" rx="${width / 2}" ry="${rise}" fill="{lip}"/><ellipse cx="${x}" cy="${top}" rx="${rounded(width * 0.26)}" ry="${rounded(rise * 0.5)}" fill="{deck}"/>`
}

const shade = () => fill('deep', 'M1246 872L1586 918V984Q1480 962 1396 950L1452 940 1300 914 1330 906 1236 894Z', ' opacity="0.6"')

const lantern = () => placed(1412, 822,
  fill('post', 'M-26 2Q-8-3 14 1Q4 6-10 5Z', ' opacity="0.4"') +
  line('post', 2.4, 'M-9-27Q-11-50 0-49T9-27') +
  fill('post', 'M-12-27L-5-35H5L12-27H8.5V-7L13-1V2H-13V-1L-8.5-7V-27Z') +
  fill('pane', 'M-6-25H6V-8H-6Z') + fill('pane/trim/40', 'M-6-25H2L-6-12Z') + fill('window', 'M-6-25H6V-8H-6Z', ' opacity="{lampS}"') +
  line('lip', 1.6, 'M-11-27H11M-9-5H9'))

const lampGlow = () => '<ellipse cx="1412" cy="824" rx="112" ry="30" fill="url(#near-lamp)" opacity="{lampS}"/><circle cx="1412" cy="804" r="70" fill="url(#near-lamp)" opacity="{lampS}"/>'

const gull = () => placed(1346, 757,
  line('beak', 1.6, 'M-1 0V-7M3 0V-7') +
  fill('trim', 'M22-14L10-12Q5-13 1-13Q-4-13-5-18Q-7-26-13-24Q-19-22-17-15Q-14-6-5-4.5Q5-2 11-8Z') +
  fill('trim/post/35', 'M24-15L6-14.5Q0-14-4-10.5Q3-6.5 11-9Z') +
  fill('beak', 'M-17-20.5L-25-17-16.5-16.5Z') + '<circle cx="-13.5" cy="-20" r="1.3" fill="{post}"/>')

const DEFS = `<defs><radialGradient id="near-lamp">${stop(0, '#ffcf73', 0.6)}${stop(0.4, '#ffcf73', 0.24)}${stop(1, '#ffcf73', 0)}</radialGradient></defs>`

export const draw = () => DEFS + shade() + pole(1284, 850, 896, 18) + deck() + fill('post', 'M1337 790L1355 790 1376 796 1350 797Z', ' opacity="0.4"') + post(1346, 757, 790, 17) + gull() + lampGlow() + lantern() +
  post(1452, 822, 930, 25) + post(1552, 790, 958, 33)
