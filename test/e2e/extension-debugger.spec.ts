// chrome.debugger coordinated with core/page-devtools.ts + visible user debugging banner and security guards.
import { expect, test } from '@playwright/test'
import { app, base, dispatch, extensionDir, openTab, pageWithUrl, sidebar, space, state, useApp } from './app'

useApp()

async function profileInFront(): Promise<string> {
  const { profileId } = await space()
  await app.evaluate((_electron, id) => void (globalThis as any).arcBrowser.profiles.get(id), profileId)
  return profileId
}

async function loadAndHear(files: Record<string, unknown>, prefix: string): Promise<{ id: string; message: string }> {
  const profileId = await profileInFront()
  return app.evaluate(
    async (_electron, { profile, dir, wanted }) => {
      const profileSession = (globalThis as any).arcBrowser.profiles.get(profile).session
      const heard = new Promise<string>((resolve) => {
        const onMessage = (_event: unknown, details: { message: string }) => {
          if (!details.message.startsWith(wanted)) return
          profileSession.serviceWorkers.off('console-message', onMessage)
          resolve(details.message.slice(wanted.length))
        }
        profileSession.serviceWorkers.on('console-message', onMessage)
      })
      const { id } = await profileSession.extensions.loadExtension(dir)
      return { id: id as string, message: await heard }
    },
    { profile: profileId, dir: extensionDir(files), wanted: prefix }
  )
}

test('extensions attach chrome.debugger, run CDP commands, receive events, show a visible Cancel banner, and handle user cancellation', async () => {
  await openTab(`${base}/dbg-target`)
  await pageWithUrl(`${base}/dbg-target`)
  const profileId = await profileInFront()

  const detachHeard = app.evaluate(
    (_electron, profile) =>
      new Promise<string>((resolve) => {
        const profileSession = (globalThis as any).arcBrowser.profiles.get(profile).session
        const onMessage = (_event: unknown, details: { message: string }) => {
          if (!details.message.startsWith('DETACHED ')) return
          profileSession.serviceWorkers.off('console-message', onMessage)
          resolve(details.message.slice('DETACHED '.length))
        }
        profileSession.serviceWorkers.on('console-message', onMessage)
      }),
    profileId
  )

  const { message } = await loadAndHear(
    {
      'manifest.json': {
        manifest_version: 3,
        name: 'Claude Debugger',
        version: '1.0',
        permissions: ['tabs', 'debugger'],
        background: { service_worker: 'bg.js' }
      },
      'bg.js': `;(async () => {
        const events = []
        let resolveEvent
        const gotEvent = new Promise((resolve) => { resolveEvent = resolve })
        chrome.debugger.onEvent.addListener((source, method, params) => {
          if (method === 'Runtime.consoleAPICalled') {
            events.push({ tabId: source.tabId, text: params.args?.[0]?.value })
            resolveEvent()
          }
        })
        chrome.debugger.onDetach.addListener((source, reason) => {
          console.log('DETACHED ' + JSON.stringify({ tabId: source.tabId, reason }))
        })
        const tabs = await chrome.tabs.query({})
        const target = tabs.find((tab) => tab.url?.includes('/dbg-target'))
        await chrome.debugger.attach({ tabId: target.id }, '1.3')
        const targets = await chrome.debugger.getTargets()
        const matched = targets.find((entry) => entry.tabId === target.id)
        await chrome.debugger.sendCommand({ tabId: target.id }, 'Runtime.enable')
        const evaluated = await chrome.debugger.sendCommand({ tabId: target.id }, 'Runtime.evaluate', {
          expression: 'console.log("cdp-hello"); document.title',
          returnByValue: true
        })
        const doc = await chrome.debugger.sendCommand({ tabId: target.id }, 'DOM.getDocument', { depth: 0 })
        await gotEvent
        console.log('ATTACHED ' + JSON.stringify({
          attached: matched?.attached,
          hasExtensionId: 'extensionId' in (matched ?? {}),
          title: evaluated.result?.value,
          nodeName: doc.root?.nodeName,
          events
        }))
      })().catch((err) => console.log('ATTACHED ' + JSON.stringify({ error: String(err) })))`
    },
    'ATTACHED '
  )

  const attached = JSON.parse(message) as { attached: boolean; hasExtensionId: boolean; title: string; nodeName: string; events: { text: string }[] }
  expect(attached.attached).toBe(true)
  expect(attached.hasExtensionId).toBe(false)
  expect(attached.title).toBe('Page dbg-target')
  expect(attached.nodeName).toBe('#document')
  expect(attached.events.some((event) => event.text === 'cdp-hello')).toBe(true)

  const ui = await sidebar()
  await expect(ui.getByText('“Claude Debugger” started debugging this tab')).toBeVisible()

  // Split View keeps the debugger banner flat under the pane bar and expands the focus ring to cover both.
  await dispatch({ type: 'open', url: `${base}/dbg-sibling`, where: 'split' })
  await pageWithUrl(`${base}/dbg-sibling`)
  await expect(ui.locator('.debugger-bar.flat')).toBeVisible()
  const splitHeights = await ui.evaluate(() => {
    const bar = document.querySelector('.pane-bar.active')?.getBoundingClientRect()
    const card = document.querySelector('.pane-card')?.getBoundingClientRect()
    return { barHeight: bar?.height ?? 0, cardHeight: card?.height ?? 0 }
  })
  const splitState = await state()
  const debuggedView = splitState.layout.views.find((view) => view.id === splitState.layout.debuggers?.[0]?.id)
  expect(debuggedView?.bar).toBeTruthy()
  expect(Math.round(splitHeights.cardHeight)).toBe(Math.round(debuggedView!.rect.y + debuggedView!.rect.height - debuggedView!.bar!.y))

  await ui.getByRole('button', { name: 'Cancel' }).click()

  const detached = JSON.parse(await detachHeard) as { tabId: number; reason: string }
  expect(detached.reason).toBe('canceled_by_user')
  await expect(ui.getByText('“Claude Debugger” started debugging this tab')).toBeHidden()
})

test('chrome.debugger enforces exclusivity, yields to native DevTools, detaches on restricted navigation/subframes, and blocks forbidden commands and cross-profile targets', async () => {
  await openTab(`${base}/dbg-guard`)
  await pageWithUrl(`${base}/dbg-guard`)

  // 1. Extension without "debugger" permission is rejected.
  const noPerm = await loadAndHear(
    {
      'manifest.json': { manifest_version: 3, name: 'No Debugger Perm', version: '1.0', permissions: ['tabs'], background: { service_worker: 'bg.js' } },
      'bg.js': `;(async () => {
        try {
          await chrome.debugger.getTargets()
          console.log('NOPERM ' + JSON.stringify({ error: '' }))
        } catch (err) {
          console.log('NOPERM ' + JSON.stringify({ error: err.message }))
        }
      })()`
    },
    'NOPERM '
  )
  expect(JSON.parse(noPerm.message).error).toMatch(/debugger/i)

  // 2. First extension attaches and tests blocked CDP commands + embedded iframe isolation.
  const first = await loadAndHear(
    {
      'manifest.json': {
        manifest_version: 3,
        name: 'First Debugger',
        version: '1.0',
        permissions: ['tabs', 'debugger'],
        web_accessible_resources: [{ resources: ['frame.html'], matches: ['<all_urls>'] }],
        background: { service_worker: 'bg.js' }
      },
      'frame.html': '<!doctype html><div id="state">loading</div><script src="frame.js"></script>',
      'frame.js': `document.getElementById('state').textContent = typeof chrome?.debugger === 'undefined' ? 'blocked' : 'exposed'`,
      'bg.js': `;(async () => {
        const tabs = await chrome.tabs.query({})
        const target = tabs.find((tab) => tab.url?.includes('/dbg-guard'))
        await chrome.debugger.attach({ tabId: target.id }, '1.3')
        const errors = {}
        for (const [label, method, params] of [
          ['browser', 'Browser.close', {}],
          ['target', 'Target.createTarget', { url: 'https://example.com' }],
          ['extensions', 'Extensions.loadUnpacked', { path: '/tmp' }],
          ['fileInput', 'DOM.setFileInputFiles', { files: ['/etc/passwd'], backendNodeId: 1 }],
          ['cookies', 'Network.getAllCookies', {}],
          ['tls', 'Security.setIgnoreCertificateErrors', { ignore: true }],
          ['close', 'Page.close', {}],
          ['download', 'Page.setDownloadBehavior', { behavior: 'allow', downloadPath: '/tmp' }],
          ['fileNav', 'Page.navigate', { url: 'file:///etc/passwd' }],
          ['cwsNav', 'Page.navigate', { url: 'https://chromewebstore.google.com/detail/x' }]
        ]) {
          try {
            await chrome.debugger.sendCommand({ tabId: target.id }, method, params)
            errors[label] = ''
          } catch (err) {
            errors[label] = err.message
          }
        }
        console.log('FIRST ' + JSON.stringify({ tabId: target.id, errors }))
      })()`
    },
    'FIRST '
  )

  const firstResult = JSON.parse(first.message) as { tabId: number; errors: Record<string, string> }
  expect(firstResult.errors.browser).toMatch(/not allowed/i)
  expect(firstResult.errors.target).toMatch(/not allowed/i)
  expect(firstResult.errors.extensions).toMatch(/not allowed/i)
  expect(firstResult.errors.fileInput).toMatch(/not allowed/i)
  expect(firstResult.errors.cookies).toMatch(/not allowed/i)
  expect(firstResult.errors.tls).toMatch(/not allowed/i)
  expect(firstResult.errors.close).toMatch(/not allowed/i)
  expect(firstResult.errors.download).toMatch(/not allowed/i)
  expect(firstResult.errors.fileNav).toMatch(/restricted URL/i)
  expect(firstResult.errors.cwsNav).toMatch(/restricted URL/i)

  // 3. Second extension cannot attach to the same tab while First Debugger holds it.
  const second = await loadAndHear(
    {
      'manifest.json': {
        manifest_version: 3,
        name: 'Second Debugger',
        version: '1.0',
        permissions: ['tabs', 'debugger'],
        web_accessible_resources: [{ resources: ['other.html'], matches: ['<all_urls>'] }],
        background: { service_worker: 'bg.js' }
      },
      'other.html': '<!doctype html><div id="other">other-ext</div>',
      'bg.js': `;(async () => {
        try {
          await chrome.debugger.attach({ tabId: ${firstResult.tabId} }, '1.3')
          console.log('SECOND ' + JSON.stringify({ error: '' }))
        } catch (err) {
          console.log('SECOND ' + JSON.stringify({ error: err.message }))
        }
      })()`
    },
    'SECOND '
  )
  expect(JSON.parse(second.message).error).toMatch(/already attached/i)

  // Embedded web_accessible_resources iframe from the same extension inside a web page does not get chrome.debugger.
  const webPage = await pageWithUrl(`${base}/dbg-guard`)
  await webPage.evaluate((src) => {
    const iframe = document.createElement('iframe')
    iframe.src = src
    document.body.appendChild(iframe)
  }, `chrome-extension://${first.id}/frame.html`)
  await expect(webPage.frameLocator('iframe').getByText('blocked')).toBeVisible()

  // 4. Embedding another extension's iframe in the debugged tab detaches the debugger immediately.
  await webPage.evaluate((src) => {
    const iframe = document.createElement('iframe')
    iframe.src = src
    document.body.appendChild(iframe)
  }, `chrome-extension://${second.id}/other.html`)
  await expect.poll(async () => (await state()).layout.debuggers?.length ?? 0).toBe(0)

  // 5. Re-attach on a fresh tab, verify top-level extension page IPC + onEvent + DevTools takeover + restricted navigation.
  await openTab(`${base}/dbg-page-ipc`)
  await pageWithUrl(`${base}/dbg-page-ipc`)
  const profileId = await profileInFront()
  const pageExt = await app.evaluate(
    async (_electron, { profile, dir }) => {
      const profileSession = (globalThis as any).arcBrowser.profiles.get(profile).session
      const { id } = await profileSession.extensions.loadExtension(dir)
      return id as string
    },
    {
      profile: profileId,
      dir: extensionDir({
        'manifest.json': {
          manifest_version: 3,
          name: 'Page Debugger',
          version: '1.0',
          permissions: ['tabs', 'debugger'],
          options_page: 'options.html'
        },
        'options.html': '<!doctype html><div id="out">pending</div><script src="options.js"></script>',
        'options.js': `;(async () => {
          const events = []
          let resolveEvent
          const gotEvent = new Promise((resolve) => { resolveEvent = resolve })
          chrome.debugger.onEvent.addListener((_src, method, params) => {
            if (method === 'Runtime.consoleAPICalled') {
              events.push(params.args?.[0]?.value)
              resolveEvent()
            }
          })
          const tabs = await chrome.tabs.query({})
          const target = tabs.find((tab) => tab.url?.includes('/dbg-page-ipc'))
          await chrome.debugger.attach({ tabId: target.id }, '1.3')
          await chrome.debugger.sendCommand({ tabId: target.id }, 'Runtime.enable')
          const res = await chrome.debugger.sendCommand({ tabId: target.id }, 'Runtime.evaluate', {
            expression: 'console.log("from-ext-page"); document.title',
            returnByValue: true
          })
          await gotEvent
          document.getElementById('out').textContent = JSON.stringify({ title: res.result?.value, events })
        })().catch((err) => { document.getElementById('out').textContent = 'ERR:' + err.message })`
      })
    }
  )
  await openTab(`chrome-extension://${pageExt}/options.html`)
  const optionsPage = await pageWithUrl(`chrome-extension://${pageExt}/options.html`)
  await expect(optionsPage.locator('#out')).toContainText('from-ext-page')

  // Background debugged tabs are never put to sleep by unloadHiddenTabs while attached.
  const targetItemId = (await space()).today.find((item) => item.url.includes('/dbg-page-ipc'))!.id
  const sleptWhileDebugged = await app.evaluate((_electron, id) => {
    const browser = (globalThis as any).arcBrowser
    return browser.tabs.unloadHiddenTabs(Date.now() + 86_400_000).includes(id)
  }, targetItemId)
  expect(sleptWhileDebugged).toBe(false)

  // Switch back to dbg-page-ipc; opening native DevTools takes over the debugger and removes the banner.
  await dispatch({ type: 'activate', id: targetItemId })
  await expect.poll(async () => (await state()).layout.debuggers?.length ?? 0).toBe(1)

  await dispatch({ type: 'devtools' })
  await expect.poll(async () => (await state()).layout.debuggers?.length ?? 0).toBe(0)
  await dispatch({ type: 'devtools' })

  // 5b. Navigating an attached tab toward a restricted URL (Chrome Web Store) detaches BEFORE Fetch.enable can intercept the request.
  await openTab(`${base}/dbg-nav`)
  await pageWithUrl(`${base}/dbg-nav`)
  const fetchResult = await loadAndHear(
    {
      'manifest.json': { manifest_version: 3, name: 'Nav Debugger', version: '1.0', permissions: ['tabs', 'debugger'], background: { service_worker: 'bg.js' } },
      'bg.js': `;(async () => {
        let sawStoreFetch = false
        let detachedReason = ''
        chrome.debugger.onEvent.addListener((_src, method, params) => {
          if (method === 'Fetch.requestPaused' && String(params?.request?.url ?? '').includes('chromewebstore.google.com')) {
            sawStoreFetch = true
          }
        })
        const detached = new Promise((resolve) => {
          chrome.debugger.onDetach.addListener((_src, reason) => {
            detachedReason = reason
            resolve(reason)
          })
        })
        const tabs = await chrome.tabs.query({})
        const target = tabs.find((tab) => tab.url?.includes('/dbg-nav'))
        await chrome.debugger.attach({ tabId: target.id }, '1.3')
        await chrome.debugger.sendCommand({ tabId: target.id }, 'Fetch.enable', { patterns: [{ urlPattern: '*' }] })
        await chrome.debugger.sendCommand({ tabId: target.id }, 'Runtime.evaluate', {
          expression: 'setTimeout(() => { location.href = "https://chromewebstore.google.com/" }, 0)'
        })
        await detached
        console.log('NAVDBG ' + JSON.stringify({ detachedReason, sawStoreFetch }))
      })().catch((err) => console.log('NAVDBG ' + JSON.stringify({ error: String(err) })))`
    },
    'NAVDBG '
  )
  const navParsed = JSON.parse(fetchResult.message) as { detachedReason: string; sawStoreFetch: boolean; error?: string }
  expect(navParsed.error).toBeUndefined()
  expect(navParsed.detachedReason).toBe('canceled_by_user')
  expect(navParsed.sawStoreFetch).toBe(false)
  await expect.poll(async () => (await state()).layout.debuggers?.length ?? 0).toBe(0)

  // 6. An extension in another profile cannot attach to Profile 1's tabId.
  await dispatch({ type: 'createSpace', name: 'Work', emoji: '💼', color: '#4f46e5', profileId: 'new', profileName: 'Work' })
  const crossProfile = await loadAndHear(
    {
      'manifest.json': { manifest_version: 3, name: 'Work Debugger', version: '1.0', permissions: ['tabs', 'debugger'], background: { service_worker: 'bg.js' } },
      'bg.js': `;(async () => {
        try {
          await chrome.debugger.attach({ tabId: ${firstResult.tabId} }, '1.3')
          console.log('CROSS ' + JSON.stringify({ error: '' }))
        } catch (err) {
          console.log('CROSS ' + JSON.stringify({ error: err.message }))
        }
      })()`
    },
    'CROSS '
  )
  expect(JSON.parse(crossProfile.message).error).toMatch(/No tab with id/i)
})
