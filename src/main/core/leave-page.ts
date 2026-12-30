import { BrowserWindow, dialog, type WebContents } from 'electron'
import { hostOf } from '../../shared/url'

/** Time to close a page that keeps trying to leave: each question holds up the whole app. */
const QUIET_AFTER_ANSWER_MS = 2000

export function askBeforeLeaving(wc: WebContents): void {
  let answeredAt = -Infinity
  let leaves = false
  wc.on('will-prevent-unload', (event) => {
    const window = BrowserWindow.fromWebContents(wc)
    if (!window?.isVisible()) return
    if (performance.now() - answeredAt > QUIET_AFTER_ANSWER_MS) {
      leaves = choosesToLeave(window, hostOf(wc.getURL()))
      answeredAt = performance.now()
    }
    // Electron's way to say the page may be left.
    if (leaves) event.preventDefault()
  })
}

// Chromium waits for the answer, and doesn't say where a clicked link or a sent form was going, so it can't be asked later.
function choosesToLeave(window: BrowserWindow, site: string): boolean {
  const LEAVE = 0
  const STAY = 1
  const answer = dialog.showMessageBoxSync(window, {
    type: 'warning',
    message: site ? `Leave ${site}?` : 'Leave this page?',
    detail: 'Changes you made may not be saved.',
    buttons: ['Leave', 'Stay'],
    defaultId: STAY,
    cancelId: STAY,
    noLink: true
  })
  return answer === LEAVE
}
