import { LOOKS, type Paint } from './fjord-looks.ts'
import { skyPosition, type SunClock } from '../../../shared/sea.ts'

export const WIDTH = 1586
export const HEIGHT = 992
export const HORIZON = 640

type Lab = [lightness: number, greenRed: number, blueYellow: number]

const clamp = (value: number, least = 0, most = 1) => Math.min(most, Math.max(least, value))
const between = (from: number, to: number, amount: number) => from + (to - from) * amount
export function ramp(value: number, from: number, to: number) {
  const along = clamp((value - from) / (to - from))
  return along * along * (3 - 2 * along)
}

const toLinear = (channel: number) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
const toChannel = (light: number) => clamp(Math.round(255 * (light <= 0.0031308 ? 12.92 * light : 1.055 * light ** (1 / 2.4) - 0.055)), 0, 255)

const labs = new Map<string, Lab>()
function labOf(hex: string): Lab {
  const known = labs.get(hex)
  if (known) return known
  const number = parseInt(hex.slice(1), 16)
  const [red, green, blue] = [number >> 16, (number >> 8) & 255, number & 255].map((channel) => toLinear(channel / 255))
  const long = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue)
  const medium = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue)
  const short = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue)
  const lab: Lab = [
    0.2104542553 * long + 0.793617785 * medium - 0.0040720468 * short,
    1.9779984951 * long - 2.428592205 * medium + 0.4505937099 * short,
    0.0259040371 * long + 0.7827717662 * medium - 0.808675766 * short
  ]
  labs.set(hex, lab)
  return lab
}

function hexOf([lightness, greenRed, blueYellow]: Lab) {
  const long = (lightness + 0.3963377774 * greenRed + 0.2158037573 * blueYellow) ** 3
  const medium = (lightness - 0.1055613458 * greenRed - 0.0638541728 * blueYellow) ** 3
  const short = (lightness - 0.0894841775 * greenRed - 1.291485548 * blueYellow) ** 3
  const red = toChannel(4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short)
  const green = toChannel(-1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short)
  const blue = toChannel(-0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short)
  return '#' + ((1 << 24) + (red << 16) + (green << 8) + blue).toString(16).slice(1)
}

const mixLab = (from: Lab, to: Lab, amount: number): Lab => [between(from[0], to[0], amount), between(from[1], to[1], amount), between(from[2], to[2], amount)]

export function mix(from: string, to: string, amount: number) {
  if (amount <= 0 || from === to) return from
  return amount >= 1 ? to : hexOf(mixLab(labOf(from), labOf(to), amount))
}

const VIOLET = [0.55, -0.75]
const colourfulness = ([, greenRed, blueYellow]: Lab) => Math.hypot(greenRed, blueYellow)

/** Between a warm hour and a cold one a colour would pass through grey; twilight goes through violet instead. */
function mixHours(from: string, to: string, amount: number) {
  if (amount <= 0 || from === to) return from
  if (amount >= 1) return to
  const one = labOf(from), other = labOf(to)
  const [lightness, greenRed, blueYellow] = mixLab(one, other, amount)
  const lost = between(colourfulness(one), colourfulness(other), amount) - Math.hypot(greenRed, blueYellow)
  return hexOf([lightness, greenRed + lost * VIOLET[0], blueYellow + lost * VIOLET[1]])
}

function blend(from: Paint, to: Paint, amount: number): Paint {
  return Object.fromEntries(Object.entries(from).map(([name, value]) => [name, typeof value === 'number'
    ? Math.round(between(value, to[name] as number, amount) * 1000) / 1000
    : mixHours(value, to[name] as string, amount)]))
}

const DUSK = { ...blend(LOOKS.sunset, LOOKS.night, 0.55), ...LOOKS.dusk }
const blueHourOf = (look: Paint) => ({ ...blend(look, LOOKS.night, 0.5), ...LOOKS.blueHour })
const BLUE_MORNING = blueHourOf(LOOKS.dawn)
const BLUE_EVENING = blueHourOf(DUSK)
const goldenOf = (look: Paint) => ({ ...blend(look, LOOKS.day, 0.55), ...LOOKS.golden })
const GOLDEN_MORNING = { ...goldenOf(LOOKS.dawn), glintS: 0 }
const GOLDEN_EVENING = goldenOf(LOOKS.sunset)
const NORTHERN_LIGHTS = { ...LOOKS.night, ...LOOKS.lights }

/** The same day always draws the same number, so every window agrees without asking. */
function drawn(localDay: number, salt: number) {
  let bits = Math.imul(localDay ^ (salt * 0x9e3779b1), 0x85ebca6b)
  bits = Math.imul(bits ^ (bits >>> 13), 0xc2b2ae35)
  return ((bits ^ (bits >>> 16)) >>> 0) / 2 ** 32
}

/** 0 is a dark night, 1 the strongest. The night after midnight still belongs to the evening before. */
export function northernLights(localDay: number, hours: number) {
  return ramp(drawn(hours < 12 ? localDay - 1 : localDay, 1), 0.12, 0.85)
}

export const CROSSING_HOURS = 4 / 60
const sails = (localDay: number) => drawn(localDay, 2) < 0.1

/** How far the YARC ship has come, 0 to 1. She passes about one day in ten, once, and never two days in a row. */
export function voyageAt(localDay: number, hours: number) {
  if (!sails(localDay) || sails(localDay - 1)) return undefined
  const along = (hours - between(9, 22, drawn(localDay, 3))) / CROSSING_HOURS
  return along >= 0 && along < 1 ? along : undefined
}

function lookAt({ hours, day }: SunClock, lights: number): Paint {
  const night = blend(LOOKS.night, NORTHERN_LIGHTS, lights)
  const { sunrise, sunset } = day
  const noon = (sunrise + sunset) / 2
  // A far northern summer night or winter day is too short for every look at its usual length.
  const daytime = Math.min(1, (sunset - sunrise) / 6), nighttime = Math.min(1, (24 - sunset + sunrise) / 4.4)
  const nextSunrise = sunrise + 24
  const turns: [hour: number, look: Paint][] = [
    [noon, LOOKS.day],
    [sunset - 3 * daytime, LOOKS.day],
    [sunset - 1.5 * daytime, GOLDEN_EVENING],
    [sunset - 0.35 * daytime, LOOKS.sunset],
    [sunset + 0.6 * nighttime, DUSK],
    [sunset + 1.35 * nighttime, BLUE_EVENING],
    [sunset + 2.2 * nighttime, night],
    [nextSunrise - 2 * nighttime, night],
    [nextSunrise - nighttime, BLUE_MORNING],
    [nextSunrise - 0.1 * nighttime, LOOKS.dawn],
    [nextSunrise + 1.3 * daytime, GOLDEN_MORNING],
    [nextSunrise + 3 * daytime, LOOKS.day],
    [noon + 24, LOOKS.day]
  ]
  const now = hours < noon ? hours + 24 : hours
  const next = Math.max(1, turns.findIndex(([hour]) => hour > now))
  const [fromHour, from] = turns[next - 1]
  const [toHour, to] = turns[next]
  return from === to ? from : blend(from, to, ramp(now, fromHour, toHour))
}

export function fjordAt(clock: SunClock, localDay: number) {
  const { sunIsUp, crossed } = skyPosition(clock.hours, clock.day)
  const lift = Math.sin(Math.PI * crossed)
  const sunLift = sunIsUp ? lift : 0
  const sunCrossed = sunIsUp ? crossed : Math.round(1 - crossed)
  const moonlight = sunIsUp ? 0 : ramp(Math.min(crossed, 1 - crossed), 0.01, 0.12)
  const lights = northernLights(localDay, clock.hours)
  const colours = lookAt(clock, lights)
  const sun = {
    x: between(430, 822, ramp(sunCrossed, -0.15, 1)),
    y: HORIZON + 58 - 574 * sunLift ** 0.8,
    size: 30 + 10 * (1 - sunLift) ** 2,
    shown: sunIsUp ? ramp(Math.min(crossed, 1 - crossed), 0, 0.004) : 0,
    colour: String(colours.glint),
    strength: Number(colours.glintS)
  }
  const moon = {
    x: between(950, 520, crossed),
    y: 330 - 200 * lift ** 0.7,
    shown: moonlight,
    colour: '#ffe7ad',
    strength: 0.4 * moonlight
  }
  const aurora = lights < 0.05 ? 0 : lights * ramp(colours.dark as number, 0.55, 1)
  const asleep = clock.hours > 12 ? 0 : ramp(clock.hours, 0.7, 1.2) * (1 - ramp(clock.hours, clock.day.sunrise - 1.5, clock.day.sunrise - 1))
  const look: Paint = {
    ...colours,
    lit: Number(colours.lit) * (1 - asleep),
    sunX: Math.round(sun.x), sunY: Math.round(sun.y), sunR: Math.round(sun.size), sunS: sun.shown, glowR: Math.round(150 + 170 * (1 - sunLift) ** 2),
    moonX: Math.round(moon.x), moonY: Math.round(moon.y), moonS: Math.round(moon.shown * 100) / 100
  }
  return { look, sunIsUp, crossed, lift, sunLift, moonlight, sun, moon, aurora, gulls: sunIsUp && Math.min(crossed, 1 - crossed) < 0.25, voyage: voyageAt(localDay, clock.hours) }
}

export type FjordView = ReturnType<typeof fjordAt>

const FULL_SHADE = 0.06
const SKYLIGHT = 0.2
const NOTCH = 822

/** How squarely a face looks at a light, from 0 to 1. */
function facing([right, up, near, x]: number[], lightX: number, height: number) {
  const across = clamp((lightX - x) / 420, -1.6, 1.6), towards = 0.5
  return ramp((right * across + up * height + near * towards) / (Math.hypot(across, height, towards) * Math.hypot(right, up, near)), -0.05, 0.85)
}

/** The sun's light climbs down the mountains as it rises, and up them again until some time after it has set. */
function sunlight({ sun, sunLift }: FjordView, geometry: number[]) {
  const shadowTop = 420 * (1 - ramp(sunLift, 0, 0.38))
  return facing(geometry, sun.x, 0.3 + 1.1 * sunLift) * ramp(HORIZON - geometry[4], shadowTop - 110, shadowTop + 50)
}

const WARMTH = '#ff9a5c'

function face(view: FjordView, name: string, geometry: number[]) {
  const { look, sunLift, moonlight, moon } = view
  const fromSun = moonlight === 1 ? 0 : sunlight(view, geometry) * (1 - moonlight)
  const fromMoon = moonlight === 0 ? 0 : facing(geometry, moon.x, 0.8) * 0.88 * moonlight
  const shaded = FULL_SHADE + SKYLIGHT * facing(geometry, NOTCH, 0.9)
  const lit = mix(look[name + '1'] as string, look[name + '0'] as string, shaded + (1 - shaded) * (fromSun + fromMoon))
  return mix(lit, WARMTH, fromSun * (1 - ramp(sunLift, 0.1, 0.5)) * (name.startsWith('snow') ? 0.2 : 0.12))
}

/**
 * Fills in a drawing's colours for this minute.
 * `{name}` is a colour or strength, `{one/other/40}` is 40% of the way from one to the other,
 * `{rock~right,up,near,x,y}` a rock face with that direction and place.
 */
export function light(drawing: string, view: FjordView) {
  return drawing.replace(/\{([^{}]+)\}/g, (_token, inside: string) => {
    const [rock, geometry] = inside.split('~')
    if (geometry) return face(view, rock, geometry.split(',').map(Number))
    const [one, other, percent] = inside.split('/')
    return other ? mix(String(view.look[one]), String(view.look[other]), Number(percent) / 100) : String(view.look[one])
  })
}

export const asPicture = (drawing: string) => 'data:image/svg+xml,' + encodeURIComponent(drawing)
