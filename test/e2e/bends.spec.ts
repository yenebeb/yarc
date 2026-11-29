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

const editor = () => pageWithUrl('overlay.html')
const bendNamed = async (name: string) => (await bends()).find((bend) => bend.name === name)
const styleOf = (selector: string, property: string) => inPage<string>(`getComputedStyle(document.querySelector(${JSON.stringify(selector)}))[${JSON.stringify(property)}]`)

test('a Bend is made for the page in front and edited live: look, a zap picked on the page, and styles', async () => {
  for (const bend of await bends()) await dispatch({ type: 'bend', op: 'delete', id: bend.id })
  await open('made-here')
  await inPage('window.stillTheSamePage = true')
  await dispatch({ type: 'command', id: 'bendSite' })
  const panel = await editor()
  await expect(panel.locator('.bend-name')).toHaveValue(site())
  await panel.locator('.bend-name').fill('Calm test site')

  await panel.getByRole('radio', { name: 'UPPER' }).click()
  await expect.poll(() => styleOf('p', 'textTransform')).toBe('uppercase')
  await panel.getByLabel('Amount').fill('60')
  await expect.poll(() => styleOf('html', 'filter')).toContain('#wash')
  await panel.getByLabel('Font').selectOption('Georgia')
  await expect.poll(() => styleOf('p', 'fontFamily')).toContain('Georgia')

  await panel.getByRole('tab', { name: 'Zap' }).click()
  await panel.getByRole('button', { name: 'Pick on the Page' }).click()
  await expect(panel.locator('.bend-picker')).toBeVisible()
  await panel.mouse.move(40, 44)
  await expect(panel.locator('.bend-picked')).toBeVisible()
  await panel.mouse.click(40, 44)
  await expect(panel.locator('.bend-pick-chip code')).toHaveText('h1')
  await panel.locator('.bend-pick-chip').getByRole('button', { name: 'Zap', exact: true }).click()
  await expect.poll(() => displayOf('h1')).toBe('none')
  await expect(panel.locator('.bend-zap')).toContainText('h1 · 1 here')
  await panel.getByLabel('What happens to').selectOption('blur')
  await expect.poll(() => styleOf('h1', 'filter')).toBe('blur(8px)')

  await panel.getByRole('tab', { name: 'Code' }).click()
  await panel.getByLabel('Styles').fill('p { letter-spacing: 3px }')
  await expect.poll(() => styleOf('p', 'letterSpacing')).toBe('3px')
  expect(await inPage('window.stillTheSamePage')).toBe(true)

  await panel.getByRole('button', { name: 'Done' }).click()
  const made = await bendNamed('Calm test site')
  expect(made).toMatchObject({ sites: [site()], look: { case: 'uppercase', font: { family: 'Georgia' } }, zaps: [{ selector: 'h1', mode: 'blur' }], css: 'p { letter-spacing: 3px }' })
  expect(made.look.wash.amount).toBeCloseTo(0.6)
  expect(made.when.spaces).toEqual([(await space()).id])
})

test('a Bend made and left empty is not kept', async () => {
  const before = (await bends()).length
  await dispatch({ type: 'bend', op: 'new', site: 'left-empty.test' })
  expect(await bends()).toHaveLength(before + 1)
  await dispatch({ type: 'overlay', mode: { kind: 'none' } })
  expect(await bends()).toHaveLength(before)
})

test('the address field’s button lists the site’s Bends; holding shows the original, and the page can reload without them', async () => {
  const sidebar = await pageWithUrl('index.html')
  await expect(sidebar.locator('.urlbar .bend-button.on')).toBeVisible()
  await sidebar.locator('.urlbar .bend-button').click()
  const popover = await pageWithUrl('overlay.html')
  await expect(popover.locator('.bends-item')).toHaveCount(1)
  await expect(popover.locator('.bends-title')).toHaveText(`Bends on ${site()}`)

  const hold = popover.getByRole('button', { name: 'Hold to See the Original' })
  await hold.dispatchEvent('mousedown')
  await expect.poll(() => styleOf('p', 'letterSpacing')).toBe('normal')
  await hold.dispatchEvent('mouseup')
  await expect.poll(() => styleOf('p', 'letterSpacing')).toBe('3px')

  await popover.getByRole('button', { name: 'Reload Without Bends' }).click()
  await loaded()
  await expect.poll(() => styleOf('p', 'letterSpacing')).toBe('normal')
  await expect(sidebar.locator('.urlbar .bend-button.on')).toHaveCount(0)
  await dispatch({ type: 'reload' })
  await expect.poll(() => styleOf('p', 'letterSpacing')).toBe('3px')
})

test('a zap that finds nothing says so, and Pick Again replaces it', async () => {
  const bend = await bendNamed('Calm test site')
  await dispatch({ type: 'bend', op: 'zap', id: bend.id, selector: 'aside.gone', mode: 'hide', label: 'Promo', anchors: {} })
  await dispatch({ type: 'bend', op: 'edit', id: bend.id, tab: 'zap' })
  const panel = await editor()
  const lost = panel.locator('.bend-zap.lost')
  await expect(lost).toContainText('Not found here')
  await lost.getByRole('button', { name: 'Pick again' }).click()
  await expect(panel.locator('.bend-picker')).toBeVisible()
  const paragraph = JSON.parse(await inPage<string>('JSON.stringify(document.querySelector("p").getBoundingClientRect())'))
  await panel.mouse.click(paragraph.x + 10, paragraph.y + paragraph.height / 2)
  await panel.locator('.bend-pick-chip').getByRole('button', { name: 'Zap', exact: true }).click()
  await expect(panel.locator('.bend-zap.lost')).toHaveCount(0)
  expect((await bendNamed('Calm test site')).zaps.map((zap: { selector: string }) => zap.selector)).not.toContain('aside.gone')
  await dispatch({ type: 'overlay', mode: { kind: 'none' } })
})

test('the command bar finds the Bend commands, also by the word boost', async () => {
  const results = (query: string): Promise<string[]> =>
    app.evaluate(async (_electron, typed) => {
      const browser = (globalThis as any).arcBrowser
      const overlay = browser.window.overlay.webContents
      return (await overlay.executeJavaScript(`window.arc.search(${JSON.stringify(typed)})`)).map((result: { title: string }) => result.title)
    }, query)
  await dispatch({ type: 'overlay', mode: { kind: 'command', target: 'tab' } })
  expect(await results('boost')).toEqual(expect.arrayContaining(['Bend This Site', 'All Bends', 'Zap Something', 'Reload Without Bends']))
  expect(await results('bend this')).toContain('Bend This Site')
  await dispatch({ type: 'overlay', mode: { kind: 'none' } })
})

const scriptState = (id: string): Promise<string> => app.evaluate((_electron, bendId) => { const bends = (globalThis as any).arcBrowser.bends; return bends.scriptState(bends.get(bendId)) }, id)
const marked = (name: string) => inPage<string | null>(`document.documentElement.getAttribute(${JSON.stringify(name)})`)

test('a script arrives off, is read in the editor before it is turned on, then runs on the next load and reports to its console', async () => {
  const bend = await bendNamed('Calm test site')
  await dispatch({ type: 'bend', op: 'edit', id: bend.id, tab: 'code' })
  const panel = await editor()
  await panel.getByRole('tab', { name: 'Script' }).click()
  await panel.getByLabel('Script', { exact: true }).fill('document.documentElement.setAttribute("data-script-ran", "yes"); console.log("hello from the Bend")')
  await expect(panel.getByRole('switch', { name: /Run this script on/ })).not.toBeChecked()
  await expect(panel.locator('.bend-console-status')).toContainText('Off on')
  await dispatch({ type: 'reload' })
  await loaded()
  expect(await marked('data-script-ran')).toBeNull()

  await panel.getByRole('switch', { name: /Run this script on/ }).click()
  await expect.poll(() => scriptState(bend.id)).toBe('on')
  await dispatch({ type: 'reload' })
  await expect.poll(() => marked('data-script-ran')).toBe('yes')
  await expect(panel.locator('.bend-console-status')).toContainText('Ran on this page in')
  await expect(panel.locator('.bend-console')).toContainText('hello from the Bend')
  await dispatch({ type: 'overlay', mode: { kind: 'none' } })
})

test('a script that changes outside this computer’s editor is off again, and one that fails three loads running pauses itself', async () => {
  const bend = await bendNamed('Calm test site')
  await app.evaluate((_electron, id) => {
    const bends = (globalThis as any).arcBrowser.bends
    bends.takeSynced({ [`bend/${id}`]: { time: Date.now(), device: 'another-computer', value: { ...bends.get(id), script: { code: 'throw new Error("changed elsewhere")', runAt: 'ready', on: true } } } }, {})
  }, bend.id)
  expect(await scriptState(bend.id)).toBe('off')

  await dispatch({ type: 'bend', op: 'scriptHere', id: bend.id, on: true })
  for (const load of [1, 2, 3]) {
    await dispatch({ type: 'reload' })
    await expect.poll(() => app.evaluate((_electron, id) => (globalThis as any).arcBrowser.bends.local.failures[id] ?? 0, bend.id), { message: `load ${load}` }).toBe(load)
  }
  expect(await scriptState(bend.id)).toBe('paused')
  await expect.poll(async () => (await state()).live[(await space()).activeItemId!].bendsAttention).toBe(true)
  await dispatch({ type: 'bend', op: 'save', bend: { ...(await bendNamed('Calm test site')), script: undefined } })
})

test('When: a Bend can be kept to some sites, Spaces and YARC’s appearance, and put in order among the Bends of a page', async () => {
  const bend = await bendNamed('Calm test site')
  await dispatch({ type: 'bend', op: 'edit', id: bend.id, tab: 'when' })
  const panel = await editor()
  await panel.getByRole('button', { name: 'Add a site' }).click()
  await panel.getByLabel('Site to add').fill('https://www.Trailhead.test/stories/')
  await panel.getByLabel('Site to add').press('Enter')
  await expect(panel.locator('.bend-site code')).toHaveText([site(), 'trailhead.test/stories'])
  await panel.getByRole('switch', { name: 'In Incognito windows' }).click()
  await panel.getByRole('radio', { name: 'Dark', exact: true }).click()
  await expect.poll(async () => (await bendNamed('Calm test site')).when).toMatchObject({ appearance: 'dark', incognito: true })
  await expect.poll(() => styleOf('p', 'letterSpacing')).toBe('normal')
  await panel.getByRole('radio', { name: 'Light or dark' }).click()
  await expect.poll(() => styleOf('p', 'letterSpacing')).toBe('3px')

  await panel.locator('.bend-pills').getByRole('button', { name: 'All' }).click()
  await expect.poll(async () => (await bendNamed('Calm test site')).when.spaces).toEqual([])

  await app.evaluate((_electron, host) => {
    (globalThis as any).arcBrowser.bends.put({ bend: 1, id: 'wider', name: 'Wider letters', by: '', on: true, sites: [host], when: { spaces: [], appearance: 'any', frames: false, incognito: false }, look: {}, zaps: [], css: 'p { letter-spacing: 9px }', network: ['*'], order: 999 })
  }, site())
  await expect.poll(() => styleOf('p', 'letterSpacing')).toBe('9px')
  await expect(panel.locator('.bend-order')).toHaveCount(2)
  await dispatch({ type: 'bend', op: 'order', ids: ['wider', bend.id] })
  await expect.poll(() => styleOf('p', 'letterSpacing')).toBe('3px')
  await expect(panel.locator('.bend-order.chosen .bend-order-place')).toHaveText('2')
  await dispatch({ type: 'bend', op: 'delete', id: 'wider' })
})
