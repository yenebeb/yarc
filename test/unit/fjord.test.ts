import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fjordAt, light, northernLights, voyageAt } from '../../src/renderer/src/sea/fjord-light.ts'
import { voyageFrom } from '../../src/renderer/src/sea/fjord-ship.ts'
import { FIXED_DAY } from '../../src/shared/sun.ts'

const at = (hours: number, localDay = 20_801) => fjordAt({ hours, day: FIXED_DAY }, localDay)
const brightness = (hex: string) => [1, 3, 5].reduce((sum, start) => sum + parseInt(hex.slice(start, start + 2), 16), 0)
const MINUTES = Array.from({ length: 1440 }, (_none, minute) => minute / 60)
const DAYS = Array.from({ length: 3000 }, (_none, day) => 20_000 + day)

test('in the evening the sun in the fjord lights the sides that face it and leaves the others in shade', () => {
  const evening = at(17.5)
  const facingTheSun = light('{wall~6,4,4,300,300}', evening), turnedAway = light('{wall~-6,4,4,300,300}', evening)
  assert.ok(brightness(facingTheSun) > brightness(turnedAway) + 30)
})

test('at sunrise the light reaches the peaks before the foot of the mountains', () => {
  const morning = at(7.8)
  const peak = light('{wall~-6,5,4,1300,200}', morning), foot = light('{wall~-6,5,4,1300,600}', morning)
  assert.ok(brightness(peak) > brightness(foot))
})

test('no colour jumps from one minute to the next, all day and across midnight', () => {
  const today = MINUTES.map((hours) => at(hours).look)
  const lastMinuteYesterday = at(MINUTES.at(-1)!, 20_800).look
  for (const [minute, now] of today.entries()) {
    const before = today[minute - 1] ?? lastMinuteYesterday
    for (const name of ['sky0', 'sky3', 'wall0', 'snow0', 'water1', 'deep']) {
      const change = [1, 3, 5].map((start) => Math.abs(parseInt(String(now[name]).slice(start, start + 2), 16) - parseInt(String(before[name]).slice(start, start + 2), 16)))
      assert.ok(Math.max(...change) <= 8, `${name} at ${MINUTES[minute]}`)
    }
  }
})

test('the ship passes about one day in eleven, once, sailing in from the edge, between nine in the morning and ten at night, and never two days running', () => {
  const sailings = DAYS.filter((day) => MINUTES.some((hours) => voyageAt(day, hours) !== undefined))
  assert.ok(sailings.length > DAYS.length / 16 && sailings.length < DAYS.length / 9)
  assert.ok(sailings.every((day, index) => day - 1 !== sailings[index - 1]))
  for (const day of sailings) {
    const minutes = MINUTES.filter((hours) => voyageAt(day, hours) !== undefined)
    assert.deepEqual(minutes.map((hours) => voyageAt(day, hours)), [0, 0.25, 0.5, 0.75])
    assert.ok(minutes[0] >= 9 && minutes[3] < 22.2)
  }
})

test('the ship sails on without a jump when the minute turns', (context) => {
  context.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 5, 1, 12, 0, 59) })
  const sailed = voyageFrom(0.25)
  const before = sailed()
  context.mock.timers.tick(2000)
  assert.ok(Math.abs(sailed() - before - 2 / 240) < 1e-9)
})

test('the northern lights keep their strength through one night, midnight included, and differ between nights', () => {
  assert.equal(northernLights(20_803, 23), northernLights(20_804, 2))
  const strengths = DAYS.map((day) => northernLights(day, 23))
  assert.ok(strengths.some((strength) => strength < 0.05) && strengths.some((strength) => strength > 0.95))
})

test('the northern lights only show once it is dark', () => {
  assert.equal(at(13, 20_803).aurora, 0)
  assert.ok(at(23, 20_803).aurora > 0.9)
})

test('the path of light on the water fades out with the sun and in with the moon', () => {
  const strengths = MINUTES.map((hours) => at(hours)).map(({ sunIsUp, sun, moon }) => (sunIsUp ? sun : moon).strength)
  assert.ok(strengths.every((strength, minute) => Math.abs(strength - strengths.at(minute - 1)!) < 0.06))
})

test('every picture of the fjord is filled in completely at every hour, on the shortest and the longest day', () => {
  const folder = join(import.meta.dirname, '../../src/renderer/public/fjord')
  const drawings = readdirSync(folder).map((name) => readFileSync(join(folder, name), 'utf8'))
  for (const day of [{ sunrise: 9.5, sunset: 14.5 }, FIXED_DAY, { sunrise: 2, sunset: 22 }]) {
    for (let hours = 0; hours < 24; hours++) {
      const view = fjordAt({ hours, day }, 20_803)
      for (const drawing of drawings) assert.doesNotMatch(light(drawing, view), /undefined|NaN|[{}]/)
    }
  }
})
