import { expect, test, type Page } from '@playwright/test'
import { answerLeavingWith, app, base, dispatch, inActiveTab, openTab, pageWithUrl, pressInActiveTab, useApp } from './app'

useApp()

// Playwright's own checks wait for a navigation the page started, which never ends once it is cancelled.
const inPage = (code: string) => expect.poll(() => inActiveTab(code))
const questions = (): Promise<string[]> => app.evaluate(() => (globalThis as any).askedBeforeLeaving)

async function openPageWithUnsavedChanges(): Promise<Page> {
  await openTab('/before')
  await dispatch({ type: 'open', url: `${base}/writing`, where: 'current' })
  const page = await pageWithUrl('/writing')
  await page.evaluate(() => {
    const link = Object.assign(document.createElement('a'), { href: '/linked', textContent: 'Read more' })
    document.body.append(link)
    addEventListener('beforeunload', (event) => event.preventDefault())
  })
  await page.getByLabel('Note').click()
  await pressInActiveTab('A', [])
  await page.getByLabel('Note').fill('not saved yet')
  return page
}

const waysToLeave: { way: string; leave: (page: Page) => Promise<unknown>; arrivesAt: string }[] = [
  { way: 'reloading', leave: () => dispatch({ type: 'reload' }), arrivesAt: '/writing' },
  { way: 'going back', leave: () => dispatch({ type: 'back' }), arrivesAt: '/before' },
  { way: 'opening another address', leave: () => dispatch({ type: 'open', url: `${base}/typed`, where: 'current' }), arrivesAt: '/typed' },
  { way: 'clicking a link', leave: (page) => page.getByText('Read more').evaluate((link) => setTimeout(() => (link as HTMLElement).click())), arrivesAt: '/linked' }
]

for (const { way, leave, arrivesAt } of waysToLeave) {
  test(`${way} asks first when a page has unsaved changes, and Stay keeps them`, async () => {
    const page = await openPageWithUnsavedChanges()
    await answerLeavingWith('Stay')
    await leave(page)
    await expect.poll(questions).toEqual(['Leave 127.0.0.1?'])
    await inPage(`document.querySelector('textarea')?.value`).toBe('not saved yet')
  })

  test(`${way} goes on when you choose to leave a page with unsaved changes`, async () => {
    const page = await openPageWithUnsavedChanges()
    await answerLeavingWith('Leave')
    await leave(page)
    await expect(page).toHaveURL(base + arrivesAt)
    await expect(page.getByText('Read more')).toHaveCount(0)
    expect(await questions()).toEqual(['Leave 127.0.0.1?'])
  })
}

test('a page that keeps trying to leave cannot ask again and again', async () => {
  const page = await openPageWithUnsavedChanges()
  await answerLeavingWith('Stay')
  await page.evaluate(() => {
    let tries = 0
    addEventListener('beforeunload', () => (document.title = `tried ${++tries}`))
    const again = () => {
      location.href = '/elsewhere'
      if (tries < 5) setTimeout(again)
    }
    setTimeout(again)
  })
  await inPage('document.title').toBe('tried 5')
  expect(await questions()).toHaveLength(1)
})

test('closing a sign-in window with unsaved changes asks first', async () => {
  await openTab('/one')
  const opener = await pageWithUrl('/one')
  await opener.evaluate(() => void window.open('/writing', '', 'width=500,height=500'))
  const popup = await pageWithUrl('/writing')
  await popup.evaluate(() => addEventListener('beforeunload', (event) => event.preventDefault()))
  await popup.getByLabel('Note').click()
  const closeWindow = () =>
    app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find((window) => window.webContents.getURL().endsWith('/writing'))!.close())

  await answerLeavingWith('Leave')
  await closeWindow()
  await expect.poll(() => popup.isClosed()).toBe(true)
  expect(await questions()).toEqual(['Leave 127.0.0.1?'])
})
