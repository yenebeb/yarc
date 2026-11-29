import { expect, test } from '@playwright/test'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { boostKey, document as boostDocument, put, table } from '../unit/arc-cache-fixture.ts'
import { app, base, dispatch, pageWithUrl, restart, space, state, useApp } from './app'

useApp()

const site = () => new URL(base).host
const inPage = <T>(code: string): Promise<T> => app.evaluate((_electron, source) => (globalThis as any).arcBrowser.activeTab().wc.mainFrame.executeJavaScript(source), code)
const loaded = () => expect.poll(async () => (await state()).live[(await space()).activeItemId!]?.loading).toBe(false)
const bends = (): Promise<any[]> => app.evaluate(() => (globalThis as any).arcBrowser.bends.all())
const displayOf = (selector: string) => inPage<string>(`getComputedStyle(document.querySelector(${JSON.stringify(selector)})).display`)

async function open(path: string): Promise<void> {
  await dispatch({ type: 'open', url: `${base}/${path}`, where: 'tab' })
  await loaded()
}

/** Arc's copy of two Boosts, as synthetic bytes: one for the test server with a zap, styles, a font, a case and a text size, and an empty one. */
function arcCache(): string {
  const dir = mkdtempSync(join(tmpdir(), 'yarc-arc-cache-'))
  mkdirSync(dir, { recursive: true })
  const boost = (hostPattern: string, isActive: boolean, data: object) => boostDocument({ hostPattern, title: '', author: '', type: 'edited', isActive: String(isActive), creatorID: 'arc-account', featuresUsed: [], data: JSON.stringify(data) })
  const styled = { zaps: ['#same'], css: 'h1 { color: rgb(0, 128, 128) }', font: { family: 'Georgia' }, textTransform: 'uppercase', textZoom: { level: 150 }, colorScheme: { colorWheelDriven: { _0: { primaryHueDegrees: 120, primarySaturation: 1, invertLightness: false, baseAppearance: { dark: {} } } } } }
  writeFileSync(join(dir, '000005.ldb'), table([[put(1, boostKey('boost-styled'), boost(site(), true, styled)), put(2, boostKey('boost-empty'), boost('empty.test', false, { zaps: [] }))]]))
  return dir
}

test('Boosts in Arc’s copy become Bends, and a page on their site shows them before it paints', async () => {
  await restart({ YARC_ARC_BOOSTS: arcCache() })
  // So "dark" below is the Bend's doing, whatever this computer's appearance.
  await dispatch({ type: 'settings', patch: { theme: 'light' } })
  await dispatch({ type: 'bend', op: 'scanBoosts' })
  const sheet = await pageWithUrl('overlay.html')
  await expect(sheet.locator('.bend-pick')).toHaveCount(2)
  await expect(sheet.locator('.bend-pick.empty')).toContainText('Empty: nothing to bring')
  await expect(sheet.locator('.bend-pick').filter({ hasText: site() })).toContainText('Colours, font, uppercase, text at 150%, 1 zap, 1 line of styles')
  await sheet.getByRole('button', { name: 'Bring 1 Over' }).click()
  await expect(sheet.locator('.bend-row')).toHaveCount(1)
  await expect(sheet.locator('.bend-row')).toContainText('From Arc')
  expect((await bends()).map((bend) => [bend.sites, bend.on, bend.when.spaces, bend.from.arc])).toEqual([[[site()], true, [], 'boost-styled']])
  await dispatch({ type: 'overlay', mode: { kind: 'none' } })

  await open('bent')
  expect(await displayOf('#same')).toBe('none')
  expect(await inPage('getComputedStyle(document.querySelector("h1")).color')).toBe('rgb(0, 128, 128)')
  expect(await inPage('getComputedStyle(document.querySelector("p")).fontFamily')).toContain('Georgia')
  expect(await inPage('getComputedStyle(document.querySelector("p")).textTransform')).toBe('uppercase')
  expect(await inPage('getComputedStyle(document.documentElement).filter')).toContain('#wash')
  await expect.poll(() => inPage('matchMedia("(prefers-color-scheme: dark)").matches')).toBe(true)
  expect(await app.evaluate(() => (globalThis as any).arcBrowser.activeTab().wc.getZoomFactor())).toBeCloseTo(1.5)
  expect((await state()).live[(await space()).activeItemId!].bends).toBe(1)
})

test('switching a Bend off in the Library changes the open page without a reload', async () => {
  await inPage('window.stillTheSamePage = true')
  await dispatch({ type: 'overlay', mode: { kind: 'library', tab: 'bends' } })
  const library = await pageWithUrl('overlay.html')
  await library.locator('.bend-row .switch').click()
  await expect(library.locator('.bend-row .switch')).not.toBeChecked()
  await expect.poll(() => displayOf('#same')).not.toBe('none')
  expect(await inPage('window.stillTheSamePage')).toBe(true)
  await expect.poll(() => inPage('matchMedia("(prefers-color-scheme: dark)").matches')).toBe(false)
  expect(await app.evaluate(() => (globalThis as any).arcBrowser.activeTab().wc.getZoomFactor())).toBeCloseTo(1)
  await expect.poll(async () => (await state()).live[(await space()).activeItemId!].bends).toBe(0)
  await library.locator('.bend-row .switch').click()
  await expect(library.locator('.bend-row .switch')).toBeChecked()
  await expect.poll(() => displayOf('#same')).toBe('none')
  await dispatch({ type: 'overlay', mode: { kind: 'none' } })
})

test('a Bend is kept as files and is back after a restart; importing again updates it instead of adding a second', async () => {
  await restart({ YARC_ARC_BOOSTS: arcCache() })
  expect(await bends()).toHaveLength(1)
  await dispatch({ type: 'bend', op: 'scanBoosts' })
  const sheet = await pageWithUrl('overlay.html')
  await sheet.getByRole('button', { name: 'Bring 1 Over' }).click()
  await expect.poll(async () => (await bends()).length).toBe(1)
  await dispatch({ type: 'overlay', mode: { kind: 'none' } })
})
