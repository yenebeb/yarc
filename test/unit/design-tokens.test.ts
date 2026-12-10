import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

const styles = 'src/renderer/src'
const ownColours = ['tokens.css', 'canvas.css', 'panels/spotlights.css']

const hexColour = /#[0-9a-f]{3,8}\b/i

const exceptions: { why: string; file: string; declaration: RegExp }[] = [
  { why: "the permission prompt's neutral greys ignore the space", file: 'prompt.css', declaration: /^--perm-/ },
  { why: 'Settings has its own surfaces', file: 'panels/settings.css', declaration: /^--set-/ },
  { why: 'the Little Window bar is always dark', file: 'little.css', declaration: /^--little-bar:/ },
  { why: 'the hue wheel and the hue slider show every colour', file: 'panels/color-picker.css', declaration: /^background: (conic|linear)-gradient\(/ },
  { why: 'an extension without an icon gets a grey letter tile, whatever the space', file: 'extension-bar.css', declaration: /^background: #757575$/ },
  { why: "an extension's badge has a grey edge, whatever the space", file: 'extension-bar.css', declaration: /^box-shadow: 0 0 1px 1px #444$/ },
  { why: "the selected result's icon is dark on a white tile in light and dark", file: 'panels/command-bar.css', declaration: /^color: #1d1b22$/ }
]

const isException = (file: string, declaration: string) =>
  exceptions.some((exception) => exception.file === file && exception.declaration.test(declaration))

const declarationsIn = (css: string) =>
  css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split(/[;{}]/)
    .map((part) => part.trim().replace(/\s+/g, ' ').replace(/^([\w-]+) ?: ?/, '$1: '))
    .filter((part) => /^[\w-]+: /.test(part))

const literalsIn = (file: string) =>
  declarationsIn(readFileSync(`${styles}/${file}`, 'utf8'))
    .filter((declaration) => hexColour.test(declaration) && !isException(file, declaration))
    .map((declaration) => `${file} ${declaration}`)

test('a hex colour is a token, not a literal in a stylesheet', () => {
  const stylesheets = globSync('**/*.css', { cwd: styles }).map((file) => file.replaceAll('\\', '/'))
  assert.deepEqual(stylesheets.filter((file) => !ownColours.includes(file)).flatMap(literalsIn), [])
})

// A surface's own tokens (`--set-*`, `--perm-*`, `--pane-*`) may be colours; a declaration that isn't a token names one.
const rgbColour = /^(?!--)[\w-]+: .*\b(rgba?|hsla?)\(/
const onAScale = /^(border(-[a-z]+)*-radius|font|font-size|transition|transition-duration|animation|animation-duration): /
const withUnit = /\d(px|rem|em|ms|s)\b/

const offScale = (declaration: string) => onAScale.test(declaration) && withUnit.test(declaration.replace(/var\([^)]*\)/g, ''))

const untokenedIn = (file: string) =>
  declarationsIn(readFileSync(`${styles}/${file}`, 'utf8'))
    .filter((declaration) => rgbColour.test(declaration) || offScale(declaration))
    .map((declaration) => `${file} ${declaration}`)

test('an rgb colour, a radius, a type size and a duration are tokens, not literals in a stylesheet', () => {
  const stylesheets = globSync('**/*.css', { cwd: styles }).map((file) => file.replaceAll('\\', '/'))
  assert.deepEqual(stylesheets.filter((file) => !ownColours.includes(file)).flatMap(untokenedIn), [])
})

test('a radius or duration from a token passes, and one written out does not', () => {
  assert.equal(offScale('border-radius: var(--radius-md) var(--radius-md) 0 0'), false)
  assert.equal(offScale('transition: transform var(--duration-slide) cubic-bezier(0.3, 0.7, 0.4, 1)'), false)
  assert.equal(offScale('border-radius: 9px'), true)
  assert.equal(offScale('animation: spin 0.7s linear infinite'), true)
  assert.equal(rgbColour.test('--set-input: rgb(0 0 0 / 0.045)'), false)
  assert.equal(rgbColour.test('color: rgb(255 255 255 / 0.85)'), true)
})

test('a declaration is found however it is laid out', () => {
  assert.deepEqual(declarationsIn('.tab {\n  background:\n    #fff;\n  color : red; /* #000 */ }'), ['background: #fff', 'color: red'])
})
