import { expect, test, type Page } from '@playwright/test'
import { answerQuestion, app, base, dispatch, hits, inActiveTab, openTab, pageWithUrl, pressInActiveTab, question, useApp } from './app'

useApp()

// Playwright's own checks wait for a navigation the page started, which never ends once it is cancelled.
const inPage = (code: string) => expect.poll(() => inActiveTab(code))
const clickInPage = (selector: string) => () => inActiveTab(`setTimeout(() => document.querySelector('${selector}').click()); void 0`)

async function openPageWithUnsavedChanges(): Promise<Page> {
  await openTab('/before')
  await dispatch({ type: 'open', url: `${base}/writing`, where: 'current' })
  const page = await pageWithUrl('/writing')
  await page.evaluate(() => {
    document.body.insertAdjacentHTML('beforeend', '<a href="/linked">Read more</a><form method="post" action="/made-for-you"><button>Send</button></form>')
    addEventListener('beforeunload', (event) => event.preventDefault())
  })
  await page.getByLabel('Note').click()
  await pressInActiveTab('A', [])
  await page.getByLabel('Note').fill('not saved yet')
  return page
}

const waysToLeave: { way: string; leave: () => Promise<unknown>; arrivesAt: string }[] = [
  { way: 'reloading', leave: () => dispatch({ type: 'reload' }), arrivesAt: '/writing' },
  { way: 'going back', leave: () => dispatch({ type: 'back' }), arrivesAt: '/before' },
  { way: 'opening another address', leave: () => dispatch({ type: 'open', url: `${base}/typed`, where: 'current' }), arrivesAt: '/typed' },
  { way: 'clicking a link', leave: clickInPage('a'), arrivesAt: '/linked' },
  // Only answers with this PDF when it gets the form.
  { way: 'sending a form', leave: clickInPage('form button'), arrivesAt: '/made-for-you' }
]

for (const { way, leave, arrivesAt } of waysToLeave) {
  test(`${way} asks first when a page has unsaved changes: Stay keeps them, Leave goes on`, async () => {
    await openPageWithUnsavedChanges()
    const hitsBefore = hits.length
    await leave()
    await expect(await question()).toContainText('Leave 127.0.0.1?')
    await answerQuestion('Stay')
    await inPage(`document.querySelector('textarea')?.value`).toBe('not saved yet')
    await inPage('location.pathname').toBe('/writing')
    expect(hits.slice(hitsBefore)).not.toContain(arrivesAt)

    await expect(async () => {
      await leave()
      await expect(await question()).toBeVisible({ timeout: 500 })
    }).toPass()
    await answerQuestion('Leave')
    await inPage(`location.pathname + (document.querySelector('form') ? ' still there' : '')`).toBe(arrivesAt)
  })
}

test('leaving a page with unsaved changes also asks with ad blocking off', async () => {
  await dispatch({ type: 'settings', patch: { adblock: false } })
  await openPageWithUnsavedChanges()
  await dispatch({ type: 'reload' })
  await answerQuestion('Stay')
  await inPage(`document.querySelector('textarea')?.value`).toBe('not saved yet')
})

test('a page that keeps trying to leave cannot ask again and again', async () => {
  const page = await openPageWithUnsavedChanges()
  await page.evaluate(() => {
    ;(window as any).tryFiveTimes = (tries = 1) => {
      location.href = '/elsewhere'
      document.title = `tried ${tries}`
      if (tries < 5) setTimeout(() => (window as any).tryFiveTimes(tries + 1))
    }
  })
  await dispatch({ type: 'reload' })
  await answerQuestion('Stay')

  await inActiveTab('setTimeout(tryFiveTimes); void 0')

  await inPage('document.title').toBe('tried 5')
  await expect(await question()).toHaveCount(0)
  await inPage('location.pathname').toBe('/writing')
})

test('closing a sign-in window with unsaved changes asks first: Stay keeps it open, Leave closes it', async () => {
  await openTab('/one')
  const opener = await pageWithUrl('/one')
  await opener.evaluate(() => void window.open('/writing', '', 'width=500,height=500'))
  const popup = await pageWithUrl('/writing')
  await popup.evaluate(() => addEventListener('beforeunload', (event) => event.preventDefault()))
  await popup.getByLabel('Note').click()
  const closeWindow = () =>
    app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find((window) => window.webContents.getURL().endsWith('/writing'))!.close())

  await closeWindow()
  await answerQuestion('Stay')
  expect(popup.isClosed()).toBe(false)

  await expect(async () => {
    await closeWindow()
    await expect(await question()).toBeVisible({ timeout: 500 })
  }).toPass()
  await (await question()).getByRole('button', { name: 'Leave' }).click()
  await expect.poll(() => popup.isClosed()).toBe(true)
})
