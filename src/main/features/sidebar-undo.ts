import { arrangementOf, sameArrangement, takeBack, type SidebarArrangement, type SidebarStep } from '../../shared/sidebar-undo'
import type { ID } from '../../shared/types'
import { removeFromSplits } from '../../shared/split'
import { findItem } from '../../shared/tree'
import type { Browser } from '../browser'

const MAX_STEPS = 50

/** The sidebar ahead of a change, and the tab that was selected then. */
export interface BeforeChange {
  arrangement: SidebarArrangement
  spaceId: ID
  selected?: ID
}

/** The changes to the sidebar that can be taken back, newest last. */
export class SidebarUndo {
  private steps: (SidebarStep & { was: BeforeChange })[] = []
  private readonly browser: Browser

  constructor(browser: Browser) {
    this.browser = browser
  }

  beforeChange(): BeforeChange {
    return { arrangement: arrangementOf(this.browser.state), spaceId: this.browser.space.id, selected: this.browser.space.activeItemId }
  }

  /** Once the change is made. False when it moved nothing. */
  remember(was: BeforeChange): boolean {
    const after = arrangementOf(this.browser.state)
    if (sameArrangement(was.arrangement, after)) return false
    this.steps.push({ before: was.arrangement, after, was })
    if (this.steps.length > MAX_STEPS) this.steps.shift()
    return true
  }

  undo(): void {
    const browser = this.browser
    const step = this.steps.pop()
    if (!step) return browser.toast('Nothing to undo')
    const { cameBack, left } = takeBack(browser.state, step)
    for (const id of left) browser.dropLive(id)
    for (const space of browser.state.spaces) {
      for (const id of left) space.splits = removeFromSplits(space.splits, id)
      if (space.activeItemId && left.includes(space.activeItemId)) space.activeItemId = undefined
    }
    const returned = cameBack.flatMap((id) => findItem(browser.state, id) ?? [])
    for (const { item, loc } of returned) if (loc.kind === 'today') browser.tabs.cameBack(item, loc.spaceId)
    const here = returned.filter(({ loc }) => loc.kind === 'favorite' || loc.spaceId === browser.space.id).map(({ item }) => item.id)
    const selectedThen = step.was.spaceId === browser.space.id ? here.find((id) => id === step.was.selected) : undefined
    const toSelect = selectedThen ?? (here.length === 1 ? here[0] : undefined)
    if (toSelect) browser.activate(toSelect)
    browser.relayout()
  }
}
