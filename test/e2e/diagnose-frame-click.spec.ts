import { expect, test } from '@playwright/test'
import { app, dispatch, pageWithUrl, useApp } from './app'

useApp()

// Temporary: tabs.spec.ts "a third-party frame and popup links…" fails on macOS only. This prints where the click in the frame gets lost.
test('diagnose: a click on a button inside a frame from another site', async () => {
  await app.evaluate(({ dialog, shell }) => {
    const browser = (globalThis as any).arcBrowser
    const profileSession = browser.profiles.get(browser.space.profileId).session
    const framePage = `<!doctype html><title>Frame</title>
      <button type="button" onclick="window.clicks = (window.clicks || 0) + 1; window.opened = String(window.open('zoommtg://other.example/from-frame'))">Open from frame</button>`
    const hostPage = `<!doctype html><title>Host</title>
      <button type="button" onclick="window.clicks = (window.clicks || 0) + 1; window.opened = String(window.open('zoommtg://zoom.example/from-host'))">Open from host</button>
      <iframe src="https://other.example/frame" width="400" height="200"></iframe>`
    profileSession.protocol.handle('https', (request: Request) =>
      new Response(new URL(request.url).hostname === 'other.example' ? framePage : hostPage, { headers: { 'content-type': 'text/html' } })
    )
    const seen = { dialogs: 0, opened: [] as string[], mouseDowns: [] as { x: number; y: number }[] }
    ;(globalThis as any).__seen = seen
    dialog.showMessageBox = (async () => {
      seen.dialogs++
      return { response: 0, checkboxChecked: false }
    }) as typeof dialog.showMessageBox
    shell.openExternal = (async (targetUrl: string) => {
      seen.opened.push(targetUrl)
    }) as typeof shell.openExternal
  })
  await dispatch({ type: 'open', url: 'https://zoom.example/with-frame', where: 'tab' })
  const hostPage = await pageWithUrl('https://zoom.example/with-frame')
  const frameButton = hostPage.frameLocator('iframe').getByRole('button', { name: 'Open from frame' })
  await expect(frameButton).toBeVisible()
  await app.evaluate(() => {
    const seen = (globalThis as any).__seen
    ;(globalThis as any).arcBrowser.activeTab().wc.on('input-event', (_event: unknown, input: { type: string; x?: number; y?: number }) => {
      if (input.type === 'mouseDown') seen.mouseDowns.push({ x: input.x, y: input.y })
    })
  })
  const frameFacts = () => frameButton.evaluate((button) => ({ clicks: (window as any).clicks ?? 0, opened: (window as any).opened ?? null, active: navigator.userActivation.isActive, hadActivation: navigator.userActivation.hasBeenActive, rect: button.getBoundingClientRect().toJSON() }))
  const seenInMain = () => app.evaluate(() => JSON.parse(JSON.stringify((globalThis as any).__seen)))
  const settle = async (clicksWanted: number) => {
    await expect.poll(async () => (await frameFacts()).clicks, { timeout: 5000 }).toBe(clicksWanted).catch(() => {})
    await expect.poll(async () => (await seenInMain()).opened.length, { timeout: 3000 }).toBeGreaterThanOrEqual(clicksWanted).catch(() => {})
  }
  const report: Record<string, unknown> = {
    platform: process.platform,
    page: await hostPage.evaluate(() => ({ devicePixelRatio, frame: document.querySelector('iframe')!.getBoundingClientRect().toJSON(), frames: window.frames.length })),
    playwrightFrames: hostPage.frames().map((frame) => frame.url()),
    before: { frame: await frameFacts(), main: await seenInMain() }
  }

  await frameButton.click()
  await settle(1)
  report.afterPlaywrightClick = { frame: await frameFacts(), main: await seenInMain() }

  await frameButton.evaluate((button) => (button as HTMLButtonElement).click())
  await settle(2)
  report.afterScriptClick = { frame: await frameFacts(), main: await seenInMain() }

  const point = await frameButton.boundingBox()
  await app.evaluate((_electron, at) => {
    const wc = (globalThis as any).arcBrowser.activeTab().wc
    for (const type of ['mouseDown', 'mouseUp']) wc.sendInputEvent({ type, x: Math.round(at.x), y: Math.round(at.y), button: 'left', clickCount: 1 })
  }, { x: point!.x + point!.width / 2, y: point!.y + point!.height / 2 })
  await settle(3)
  report.afterSendInputEvent = { boundingBox: point, frame: await frameFacts(), main: await seenInMain() }

  await hostPage.getByRole('button', { name: 'Open from host' }).click()
  await expect.poll(async () => (await seenInMain()).opened.length, { timeout: 3000 }).toBeGreaterThanOrEqual(4).catch(() => {})
  report.afterHostClick = { host: await hostPage.evaluate(() => ({ clicks: (window as any).clicks ?? 0, opened: (window as any).opened ?? null })), main: await seenInMain() }

  console.log(`FRAME-CLICK-DIAGNOSIS ${JSON.stringify(report)}`)
})
