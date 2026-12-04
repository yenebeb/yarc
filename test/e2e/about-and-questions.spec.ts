import { expect, test } from '@playwright/test'
import { app, dispatch, mod, overlay, sidebar, useApp } from './app'

useApp()

test('a button’s hint in the sidebar names the keys its command has now', async () => {
  const keys = mod === 'meta' ? ['Cmd+J', '⌘J'] : ['Ctrl+J', 'Ctrl+J']
  await expect((await sidebar()).getByTitle(/^Toggle sidebar \(.+S\)$/)).toBeVisible()

  await dispatch({ type: 'settings', patch: { shortcuts: { toggleSidebar: [keys[0]] } } })

  await expect((await sidebar()).getByTitle(`Toggle sidebar (${keys[1]})`)).toBeVisible()
})

test('About says which YARC this is, and shows where its log is kept', async () => {
  // A test can't open the file manager, so note what YARC would show in it.
  await app.evaluate(({ shell }) => {
    ;(globalThis as any).shownInFolder = []
    shell.showItemInFolder = (path: string) => void (globalThis as any).shownInFolder.push(path)
  })
  await dispatch({ type: 'overlay', mode: { kind: 'settings', section: 'about' } })
  const about = (await overlay()).locator('.set-about')
  await expect(about).toContainText(/Version \d|Development build/)

  await about.getByRole('button', { name: 'Show the log file' }).click()

  await expect.poll(() => app.evaluate(() => (globalThis as any).shownInFolder.map((path: string) => path.split(/[\\/]/).pop()))).toEqual(['main.log'])
})
