import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bendFromFile, bendToFile, fileKind, fromHidingRules, fromUserCss, fromUserJs, toHidingRules, toUserCss, toUserJs } from '../../src/shared/bend-formats.ts'
import { newBend, validBend, type Bend } from '../../src/shared/bends.ts'

const calm: Bend = validBend({
  ...newBend('calm', 'trailhead.test', 7),
  name: 'Calm Trailhead',
  by: 'mossy',
  sites: ['trailhead.test', 'trailhead.blog/stories'],
  when: { spaces: ['personal'], appearance: 'dark', frames: true, incognito: true },
  look: { zoom: 110, font: { family: 'Charter', fallbacks: ['Georgia', 'serif'] }, case: 'lowercase' },
  zaps: [{ selector: 'aside.trending', mode: 'hide', label: 'Trending' }, { selector: '.count', mode: 'blur' }],
  css: 'article { max-width: 62ch }',
  script: { code: 'console.log("next story")', runAt: 'idle', on: true },
  from: { arc: 'boost-1' },
  network: ['*']
})!

let made = 0
const newId = () => `new-${++made}`

test('a shared .bend file holds the Bend, and not what belongs to its maker’s computer', () => {
  const file = JSON.parse(bendToFile(calm))
  assert.deepEqual(Object.keys(file), ['bend', 'id', 'name', 'by', 'sites', 'when', 'look', 'zaps', 'css', 'script'])
  assert.deepEqual(file.when, { appearance: 'dark', frames: true })
  assert.equal('from' in file || 'network' in file || 'order' in file || 'on' in file, false)
})

test('a Bend added from a file is a new one: its own id, every Space, not in Incognito, loading nothing from other sites', () => {
  const added = bendFromFile(bendToFile(calm), 'fresh-id')!
  assert.deepEqual({ ...added, id: calm.id }, { ...calm, on: true, when: { spaces: [], appearance: 'dark', frames: true, incognito: false }, from: undefined, network: [], order: 0 })
  assert.equal(added.id, 'fresh-id')
})

test('a file can’t smuggle in what a shared file never carries', () => {
  const hostile = JSON.stringify({ ...JSON.parse(bendToFile(calm)), network: ['*'], when: { spaces: ['work'], incognito: true }, from: { arc: 'x' }, scriptRunsHere: true })
  const added = bendFromFile(hostile, 'fresh-id')!
  assert.deepEqual([added.network, added.when.spaces, added.when.incognito, added.from], [[], [], false, undefined])
  assert.equal('scriptRunsHere' in added, false)
})

test('what isn’t a Bend file is no Bend', () => {
  assert.equal(bendFromFile('not json', 'id'), undefined)
  assert.equal(bendFromFile('{"bend": 3}', 'id'), undefined)
  assert.equal(bendFromFile('[]', 'id'), undefined)
})

test('a user style carries the zaps, font, case and styles for the Bend’s sites, and comes back as one Bend', () => {
  const style = toUserCss(calm)
  assert.match(style, /@name {8}Calm Trailhead/)
  assert.match(style, /@-moz-document domain\("trailhead\.test"\), url-prefix\("https:\/\/trailhead\.blog\/stories"\) \{/)
  for (const part of ['aside.trending { display: none !important; }', 'font-family: "Charter"', 'text-transform: lowercase', 'article { max-width: 62ch }']) assert.ok(style.includes(part), part)
  const back = fromUserCss(style, 'back', 'file name')!
  assert.deepEqual([back.name, back.by, back.sites, back.network], ['Calm Trailhead', 'mossy', ['trailhead.test', 'trailhead.blog/stories'], []])
  assert.ok(back.css.includes('article { max-width: 62ch }') && back.css.includes('aside.trending'))
  assert.equal(back.css.includes('@-moz-document'), false)
})

test('a user style without sites is for every site, and one without a name takes its file’s', () => {
  const plain = fromUserCss('body { margin: 0 }', 'plain', 'tidy')!
  assert.deepEqual([plain.name, plain.sites, plain.css], ['tidy', ['*'], 'body { margin: 0 }'])
  assert.equal(toUserCss({ ...calm, sites: ['*'] }).includes('@-moz-document'), false)
})

test('a userscript says where and when it runs, and comes back as a Bend with that script', () => {
  const script = toUserJs(calm)
  for (const line of ['// @name        Calm Trailhead', '// @match       *://trailhead.test/*', '// @match       *://*.trailhead.test/*', '// @match       *://trailhead.blog/stories/*', '// @run-at      document-idle']) assert.ok(script.includes(line), line)
  const back = fromUserJs(script, 'back', 'file name')!
  assert.deepEqual([back.name, back.sites, back.script?.runAt], ['Calm Trailhead', ['trailhead.test', 'trailhead.blog/stories'], 'idle'])
  assert.ok(back.script?.code.includes('console.log("next story")'))
})

test('hiding rules give one line per zap and site, and come back as one Bend per site', () => {
  assert.equal(toHidingRules(calm), '! Calm Trailhead\ntrailhead.test##aside.trending\ntrailhead.blog##aside.trending\ntrailhead.test##.count\ntrailhead.blog##.count\n')
  const { bends, skipped } = fromHidingRules('! a comment\n[Adblock Plus 2.0]\ntrailhead.test,skyline.test##.promo\ntrailhead.test##aside.trending\n##.cookie-bar\nskyline.test#@#.kept\nexample.com##div:has-text(Sponsored)\n||ads.test^\n', newId)
  assert.deepEqual(bends.map((bend) => [bend.sites, bend.zaps.map((zap) => zap.selector)]), [[['trailhead.test'], ['.promo', 'aside.trending']], [['skyline.test'], ['.promo']], [['*'], ['.cookie-bar']]])
  assert.equal(skipped, 3)
})

test('a file’s name says which format it holds', () => {
  assert.deepEqual(['tally.bend', 'Reading.user.css', 'next.USER.JS', 'rules.txt', 'photo.png'].map(fileKind), ['bend', 'user.css', 'user.js', 'rules', undefined])
})
