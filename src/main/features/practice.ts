import type { PracticeView } from '../../shared/practice'
import { bindingLabel } from '../../shared/keymap'
import { startTour, TOUR_CHECKLIST, type TourProgress, type TourStep } from '../../shared/tour'
import { spaceItems } from '../../shared/tree'
import type { ID } from '../../shared/types'
import type { Browser } from '../browser'
import { tellPracticePage } from '../core/page-scripts'
import { isPracticeUrl, practiceUrl } from '../core/ui-origin'

/** The tour runs on a practice tab: opened when it starts, told how far the tour got. */
export class Practice {
  private readonly browser: Browser
  private readonly told = new Map<ID, string>()

  constructor(browser: Browser) {
    this.browser = browser
  }

  start(current?: TourStep): void {
    const browser = this.browser
    const practice = this.tabs(false)[0]
    if (practice) browser.activate(practice)
    else browser.tabs.newTab(practiceUrl())
    this.show(startTour(current))
  }

  /** The card's step: on the split step there is a second tab to drag. */
  show(progress: TourProgress): void {
    this.browser.tour = progress
    if (progress.current === 'split' && !this.tabs(true).length) this.browser.tabs.newTab(practiceUrl(true), { activate: false })
    this.browser.setOverlay({ kind: 'tour', step: progress.current }, false)
  }

  /** On every emit; a page hears only what changed for it. */
  tell(): void {
    for (const [id, tab] of this.browser.live) {
      if (tab.destroyed || tab.wc.isLoading() || !isPracticeUrl(tab.wc.getURL())) continue
      const view = this.viewFor(id)
      const said = JSON.stringify(view)
      if (this.told.get(id) === said) continue
      this.told.set(id, said)
      tellPracticePage(tab.wc, view)
    }
  }

  /** A page that loaded again has forgotten what it was told. */
  forget(id: ID): void {
    this.told.delete(id)
  }

  private viewFor(id: ID): PracticeView {
    const window = this.browser.windowShowing(id)
    const shown = window?.layout.views.find((view) => view.id === id)
    const win = window?.main.win
    const [width, height] = win && !win.isDestroyed() ? win.getContentSize() : [0, 0]
    return {
      done: this.browser.tour?.done ?? [],
      moving: !!shown && !!win && win.isFocused() && !win.isMinimized(),
      offset: { x: shown?.rect.x ?? 0, y: shown?.rect.y ?? 0 },
      window: { width, height },
      keys: this.keys()
    }
  }

  private keys(): PracticeView['keys'] {
    const shortcuts = this.browser.state.settings.shortcuts
    const keyFor = (step: TourStep) => {
      const command = TOUR_CHECKLIST[step].command
      return command ? bindingLabel(command, process.platform === 'darwin', shortcuts) : 'Drag a tab'
    }
    return { peek: keyFor('peek'), command: keyFor('command'), pin: keyFor('pin'), split: keyFor('split'), little: keyFor('little') }
  }

  private tabs(second: boolean): ID[] {
    const state = this.browser.state
    return state.spaces.flatMap((space) => spaceItems(state, space)).filter((item) => isPracticeUrl(item.url) && item.url.endsWith('?second') === second).map((item) => item.id)
  }
}
