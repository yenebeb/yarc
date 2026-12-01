import { walkPinned } from '../../shared/tree'
import type { Browser } from '../browser'
import { importChoices } from '../importers'

const SIDEBAR_ARRIVES_MS = 1000

/** Ids, not totals: an import on a new install replaces its untouched first space. */
function sidebarIds(browser: Browser): Record<'spaces' | 'pinnedTabs' | 'bends', Set<string>> {
  const pinnedTabs = browser.state.spaces.flatMap((space) => [...walkPinned(space.pinned)].filter((node) => node.kind === 'tab').map((node) => node.id))
  return { spaces: new Set(browser.state.spaces.map((space) => space.id)), pinnedTabs: new Set(pinnedTabs), bends: new Set(browser.bends.all().map((bend) => bend.id)) }
}

const newSince = (before: Set<string>, after: Set<string>) => [...after].filter((id) => !before.has(id)).length

/** The welcome's import: no toast, since All aboard says what came over. */
export async function importForWelcome(browser: Browser, ids: string[]): Promise<void> {
  const chosen = browser.imports.chosen(ids)
  const before = sidebarIds(browser)
  await importChoices(browser, chosen)
  browser.historySync?.profilesChanged()
  const after = sidebarIds(browser)
  const arc = chosen.some((choice) => choice.browser === 'Arc')
  browser.lastImport = {
    spaces: newSince(before.spaces, after.spaces),
    pinnedTabs: newSince(before.pinnedTabs, after.pinnedTabs),
    bends: newSince(before.bends, after.bends),
    browsers: [...new Set(chosen.map((choice) => choice.browser))],
    arc
  }
  if (arc) browser.state.getStartedUsed = [...new Set([...(browser.state.getStartedUsed ?? []), 'importArc'])]
  browser.changed()
  if (browser.window.overlayMode.kind === 'onboarding') browser.setOverlay({ kind: 'onboarding', screen: 'aboard' }, false)
}

export function finishOnboarding(browser: Browser, tour: boolean): void {
  browser.lastImport = undefined
  browser.sidebarArrivesUntil = Date.now() + SIDEBAR_ARRIVES_MS
  if (!tour) return browser.setOverlay({ kind: 'none' })
  browser.state.getStartedUsed = [...new Set([...(browser.state.getStartedUsed ?? []), 'tour'])]
  browser.changed()
  browser.setOverlay({ kind: 'tour', step: 'peek' }, false)
}
