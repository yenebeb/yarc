// The Bends library (docs/bends.md): the Bends there are, which of them a page gets, and what changes them.
// What the screens show is bend-screens.ts, files in and out bend-files.ts, Arc's Boosts bend-boosts.ts.
import { app, Menu, nativeTheme, type WebContents } from 'electron'
import { join } from 'node:path'
import { FILE_KINDS } from '../../shared/bend-formats'
import type { BendEditorTab, BendOp, ScriptState } from '../../shared/bend-views'
import { appliesTo, bendParts, cleanSite, EVERY_SITE, hostChain, inOrder, LARGEST_CODE, matchesSite, mergedLook, newBend, NOTHING_YET, pageCss, siteHost, validBend, ZAP_MODES, type Bend, type SpaceColors } from '../../shared/bends'
import { findItem } from '../../shared/tree'
import type { OverlayMode } from '../../shared/types'
import type { Browser } from '../browser'
import { BendStore, scriptApproval, type LocalBends } from '../core/bend-store'
import { bendable, refreshBends, releaseWorld, serveBends, type BendAsk, type BendHost, type ConsoleLine, type PageBends, type ScriptReport } from '../core/page-bends'
import { newId } from '../core/store'
import { syncedBends, type SidebarMap } from '../sync/sidebar-map'
import { BoostImport } from './bend-boosts'
import { BendFiles } from './bend-files'
import { BendScreens } from './bend-screens'

const MAX_FAILURES = 3
const SAVE_DELAY_MS = 400
const REMEMBERED_HOSTS = 2000
const CONSOLE_LINES = 50
/** What an incognito window may ask: it reads the library and writes nothing. */
const READS: readonly BendOp['op'][] = ['popover', 'original', 'reloadWithout']
/** An incognito window's Space is always dark (`incognitoState` in core/store.ts). */
const INCOGNITO_IS_DARK = true
export const BEND_SCREENS: OverlayMode['kind'][] = ['library', 'bends', 'bend-editor', 'bend-import', 'bend-review']

interface PageContext {
  spaceId?: string
  dark: boolean
  incognito: boolean
  colors?: SpaceColors
}

const pageHost = (url: string): string => URL.parse(url)?.host.toLowerCase().replace(/^www\./, '') ?? ''

export class Bends implements BendHost {
  readonly store: BendStore
  readonly files = new BendFiles(this)
  readonly boosts = new BoostImport(this)
  readonly screens = new BendScreens(this)
  local: LocalBends
  private readonly library = new Map<string, Bend>()
  private byRuleHost = new Map<string, Bend[]>()
  private byPageHost = new Map<string, Bend[]>()
  private readonly pages = new Set<WebContents>()
  /** The Bends changing each page. */
  private readonly shown = new WeakMap<WebContents, string[]>()
  private readonly unsaved = new Map<string, NodeJS.Timeout>()
  /** Pages shown as their site made them while "Hold to See the Original" is held. */
  private readonly original = new WeakSet<WebContents>()
  /** "Reload Without Bends": `next` until the reload starts, `this` for the page it loads. */
  private readonly unbent = new WeakMap<WebContents, 'next' | 'this'>()
  /** Made a moment ago and still open in the editor, which asks which Spaces they are for. */
  private readonly fresh = new Set<string>()
  private readonly consoles = new Map<string, ConsoleLine[]>()
  private readonly lastRuns = new Map<string, { ok: boolean; ms: number; error?: string }>()
  /** A Bend is replaced, never changed, so its fingerprint is worked out once: it is asked for on every page load. */
  private readonly approvals = new WeakMap<Bend, string>()

  constructor(readonly browser: Browser) {
    this.store = new BendStore(join(app.getPath('userData'), 'Bends'))
    for (const bend of this.store.load()) this.library.set(bend.id, bend)
    this.local = this.store.local()
    this.index()
    serveBends(this)
    nativeTheme.on('updated', () => this.refresh())
  }

  all(): Bend[] {
    return [...this.library.values()]
  }

  get(id: string): Bend | undefined {
    return this.library.get(id)
  }

  isFresh(id: string): boolean {
    return this.fresh.has(id)
  }

  consoleOf(id: string): ConsoleLine[] {
    return this.consoles.get(id) ?? []
  }

  lastRunOf(id: string): { ok: boolean; ms: number; error?: string } | undefined {
    return this.lastRuns.get(id)
  }

  private index(): void {
    this.byPageHost = new Map()
    this.byRuleHost = new Map()
    for (const bend of this.library.values()) {
      for (const host of new Set(bend.sites.map(siteHost))) this.byRuleHost.set(host, [...(this.byRuleHost.get(host) ?? []), bend])
    }
  }

  /** Every Bend filed under the page's host, its parent domains or every site: the one lookup most pages cost. */
  private candidatesFor(url: string): Bend[] {
    const host = pageHost(url)
    const known = this.byPageHost.get(host)
    if (known) return known
    const found = [...new Set([...hostChain(host), EVERY_SITE].flatMap((rule) => this.byRuleHost.get(rule) ?? []))]
    if (this.byPageHost.size >= REMEMBERED_HOSTS) this.byPageHost.clear()
    this.byPageHost.set(host, found)
    return found
  }

  /** The Bends whose sites cover the page in front, on or not, in the order they apply. */
  forPage(browser: Browser): Bend[] {
    const url = browser.activeTab()?.wc.getURL() ?? ''
    return bendable(url) ? inOrder(this.candidatesFor(url).filter((bend) => matchesSite(bend.sites, url))) : []
  }

  private contextOf(page: WebContents): PageContext {
    if (!page.session.isPersistent()) return { dark: INCOGNITO_IS_DARK, incognito: true }
    const browser = this.browser
    const itemId = browser.itemIdFor(page)
    const found = itemId ? findItem(browser.state, itemId) : undefined
    const space = (found && found.loc.kind !== 'favorite' && browser.store.space(found.loc.spaceId)) || browser.space
    const dark = (space.appearance ?? (nativeTheme.shouldUseDarkColors ? 'dark' : 'light')) === 'dark'
    return { spaceId: space.id, dark, incognito: false, colors: { color: space.color, color2: space.color2, dark } }
  }

  private watch(page: WebContents): void {
    if (this.pages.has(page)) return
    this.pages.add(page)
    page.once('destroyed', () => this.pages.delete(page))
  }

  bendsFor(ask: BendAsk): { bends?: PageBends; watchPaths: boolean } {
    const { page, url } = ask
    this.watch(page)
    if (ask.newPage) this.startPage(page)
    const candidates = this.candidatesFor(url)
    if (!candidates.length) {
      if (this.shown.delete(page)) this.browser.emitAll()
      return { watchPaths: false }
    }
    const context = this.contextOf(page)
    const asMade = this.original.has(page) || this.unbent.has(page)
    const applied = asMade ? [] : inOrder(candidates.filter((bend) => appliesTo(bend, { url, topFrame: true, ...context })))
    const ids = applied.map((bend) => bend.id)
    if (ids.join() !== (this.shown.get(page) ?? []).join()) this.browser.emitAll()
    this.shown.set(page, ids)
    const watchPaths = candidates.some((bend) => bend.sites.some((site) => site.includes('/')))
    if (!applied.length) return { watchPaths }
    const look = mergedLook(applied)
    const scripts = applied.flatMap((bend) => (bend.script && this.scriptState(bend) === 'on' ? [{ id: bend.id, code: bend.script.code, runAt: bend.script.runAt }] : []))
    return { watchPaths, bends: { css: pageCss(applied, context.colors), scripts, zoom: look.zoom, scheme: look.appearance } }
  }

  private startPage(page: WebContents): void {
    const reload = this.unbent.get(page)
    if (reload === 'next') this.unbent.set(page, 'this')
    else if (reload) this.unbent.delete(page)
  }

  /** Scripts run and log as often as pages load and loop: a screen hears of it within a second, and at once only when a script pauses or recovers. */
  private scriptsChanged(pausedBefore: boolean, id: string): void {
    const paused = this.scriptState(this.library.get(id)) === 'paused'
    if (paused !== pausedBefore) this.browser.emitAll()
    else if (this.browser.showsAny(['bend-editor', 'bends'])) this.browser.emitAllSlowly()
  }

  /** A script that fails three loads running pauses itself; one load that works starts the count again. */
  scriptRan(_page: WebContents, report: ScriptReport): void {
    const pausedBefore = this.scriptState(this.library.get(report.id)) === 'paused'
    this.lastRuns.set(report.id, { ok: report.ok, ms: report.ms, error: report.error })
    const failures = report.ok ? 0 : (this.local.failures[report.id] ?? 0) + 1
    if (failures !== (this.local.failures[report.id] ?? 0)) {
      if (failures) this.local.failures[report.id] = failures
      else delete this.local.failures[report.id]
      this.store.saveLocal(this.local)
    }
    if (report.error) this.keepLine(report.id, { level: 'error', text: report.error })
    this.scriptsChanged(pausedBefore, report.id)
  }

  scriptSaid(_page: WebContents, bendId: string, line: ConsoleLine): void {
    this.keepLine(bendId, line)
    if (this.browser.showsAny(['bend-editor'])) this.browser.emitAllSlowly()
  }

  private keepLine(bendId: string, line: ConsoleLine): void {
    this.consoles.set(bendId, [...this.consoleOf(bendId), line].slice(-CONSOLE_LINES))
  }

  private approvalOf(bend: Bend): string {
    const known = this.approvals.get(bend) ?? scriptApproval(bend)
    this.approvals.set(bend, known)
    return known
  }

  /** On this computer only, and only for the script as it reads now and where it may run now: a change to either made anywhere else needs a new yes. */
  private runScriptHere(given: Bend, on: boolean): void {
    // A file may bring a script its author marked as not to run; this switch is the only one there is, so it says both.
    if (on && given.script && !given.script.on) this.put({ ...given, script: { ...given.script, on: true } })
    const bend = this.library.get(given.id) ?? given
    if (on && bend.script) this.local.scripts[bend.id] = this.approvalOf(bend)
    else delete this.local.scripts[bend.id]
    delete this.local.failures[bend.id]
    this.store.saveLocal(this.local)
    this.changed()
  }

  /** `bend` was just replaced by something that didn't come from this computer's editor: a yes that no longer fits is gone, also if the old script ever comes back. */
  private takeBackApproval(bend: Bend): void {
    if (!(bend.id in this.local.scripts) || this.local.scripts[bend.id] === this.approvalOf(bend)) return
    delete this.local.scripts[bend.id]
    this.store.saveLocal(this.local)
  }

  scriptState(bend: Bend | undefined): ScriptState {
    if (!bend?.script) return 'none'
    if ((this.local.failures[bend.id] ?? 0) >= MAX_FAILURES) return 'paused'
    return bend.script.on && this.local.scripts[bend.id] === this.approvalOf(bend) ? 'on' : 'off'
  }

  /** For the address field: how many Bends change `page`, and whether one of them needs a look. */
  summaryOf(page: WebContents): { bends: number; bendsAttention: boolean } {
    const ids = this.shown.get(page) ?? []
    return { bends: ids.length, bendsAttention: ids.some((id) => this.lostZaps(id) > 0 || this.scriptState(this.library.get(id)) === 'paused') }
  }

  lostZaps(id: string): number {
    const lost = this.local.lost[id]
    return lost ? (this.library.get(id)?.zaps.filter((zap) => zap.selector in lost).length ?? 0) : 0
  }

  /** Which zaps of `bends` found nothing on the page just counted, and since when. */
  noteLost(bends: Bend[], counts: Record<string, number>): void {
    const before = JSON.stringify(this.local.lost)
    for (const bend of bends) {
      const lost = { ...this.local.lost[bend.id] }
      for (const zap of bend.zaps) {
        if (counts[zap.selector] === 0) lost[zap.selector] ??= Date.now()
        else delete lost[zap.selector]
      }
      for (const selector of Object.keys(lost)) if (!bend.zaps.some((zap) => zap.selector === selector)) delete lost[selector]
      if (Object.keys(lost).length) this.local.lost[bend.id] = lost
      else delete this.local.lost[bend.id]
    }
    if (JSON.stringify(this.local.lost) !== before) this.store.saveLocal(this.local)
  }

  /** Has the pages a changed Bend covers, or covered, ask again. */
  private refresh(...changed: (Bend | undefined)[]): void {
    for (const page of this.pages) {
      const url = page.mainFrame.url
      const touched = !changed.length || changed.some((bend) => bend && (this.shown.get(page)?.includes(bend.id) || matchesSite(bend.sites, url)))
      if (touched) refreshBends(page)
    }
  }

  private saveSoon(id: string): void {
    clearTimeout(this.unsaved.get(id))
    this.unsaved.set(id, setTimeout(() => this.saveNow(id), SAVE_DELAY_MS))
  }

  saveNow(id: string): void {
    clearTimeout(this.unsaved.get(id))
    this.unsaved.delete(id)
    const bend = this.library.get(id)
    if (bend) this.store.save(bend)
  }

  /** At quit, and before anything reads a Bend's files. */
  flush(): void {
    for (const id of [...this.unsaved.keys()]) this.saveNow(id)
  }

  private changed(): void {
    this.browser.changed()
    this.browser.emitAll()
  }

  /** Every Bend goes in through the format's own check, so the same Bend always reads the same to the sync. */
  put(changed: Bend): void {
    const bend = validBend(changed)
    if (!bend) return
    const before = this.library.get(bend.id)
    this.library.set(bend.id, bend)
    this.saveSoon(bend.id)
    this.index()
    this.refresh(before, bend)
    this.changed()
  }

  /** Puts `bend` in place of the one it has the id of, from somewhere other than this computer's editor: sync, Arc, a file or an earlier version. */
  replace(bend: Bend): void {
    const mine = this.library.get(bend.id)
    if (mine) this.store.keepVersion(mine)
    this.put(bend)
    this.takeBackApproval(bend)
  }

  private remove(id: string): void {
    const bend = this.library.get(id)
    if (!bend) return
    clearTimeout(this.unsaved.get(id))
    this.unsaved.delete(id)
    this.files.stopWatching(id)
    this.library.delete(id)
    this.store.remove(id)
    releaseWorld(id)
    for (const part of [this.local.scripts, this.local.lost, this.local.failures]) delete part[id]
    this.store.saveLocal(this.local)
    this.index()
    this.refresh(bend)
    this.changed()
  }

  nextOrder(): number {
    return Math.max(0, ...this.all().map((bend) => bend.order)) + 1
  }

  private edit(browser: Browser, id: string, tab: BendEditorTab = 'look', picking = false): void {
    if (this.library.has(id)) browser.setOverlay({ kind: 'bend-editor', bendId: id, tab, picking })
  }

  private create(browser: Browser, site?: string): Bend {
    const url = browser.activeTab()?.wc.getURL() ?? ''
    const first = site ? cleanSite(site) : bendable(url) ? pageHost(url) : ''
    const bend = newBend(newId(), first, this.nextOrder())
    bend.when.spaces = [browser.space.id]
    this.fresh.add(bend.id)
    this.put(bend)
    return bend
  }

  /** A Bends screen gave way to `next`: what it was holding open or holding back is let go. */
  screenLeft(browser: Browser, left: OverlayMode, next: OverlayMode): void {
    if (left.kind === 'bend-editor' && !(next.kind === 'bend-editor' && next.bendId === left.bendId)) this.editorClosed(left.bendId)
    if (left.kind === 'bend-review' && next.kind !== 'bend-review') this.files.sheetClosed()
    if ((left.kind === 'bend-editor' || left.kind === 'bends') && next.kind !== left.kind) this.showOriginal(browser, false)
  }

  /** A Bend made a moment ago and left empty was never wanted. */
  private editorClosed(id: string): void {
    const bend = this.library.get(id)
    const abandoned = this.fresh.delete(id) && bend && bendParts(bend) === NOTHING_YET
    if (abandoned) return this.remove(id)
    this.saveNow(id)
    if (bend) this.store.keepVersion(bend)
  }

  /**
   * An edit made on this computer, in YARC's editor or in the user's own: the Bend's id and the parts that changed (`script: null` for a
   * script that is gone). The other parts stay as they are here, so what a sync brought a moment ago isn't written over by an older copy.
   * Styles or a script too long for a Bend are refused whole, not cut down to nothing.
   */
  save(raw: unknown, browser?: Browser): void {
    const given = raw as { id?: unknown; css?: unknown; script?: { code?: unknown } | null } | null
    if ([given?.css, given?.script?.code].some((code) => typeof code === 'string' && code.length > LARGEST_CODE)) {
      browser?.toast(`That is more than a Bend holds (${LARGEST_CODE.toLocaleString('en-US')} characters), so it wasn’t saved`)
      return this.browser.emitAll()
    }
    const before = this.library.get(String(given?.id))
    const edited = before && validBend({ ...before, ...given })
    if (!edited || !before) return
    const ranHere = !!before.script?.on && this.local.scripts[before.id] === this.approvalOf(before)
    this.put({ ...edited, from: before.from, order: before.order })
    const kept = this.library.get(edited.id)!
    // The edit is the user's own, so the yes moves with it.
    if (ranHere && this.approvalOf(kept) !== this.local.scripts[kept.id]) this.runScriptHere(kept, !!kept.script)
  }

  /** `ids`: Bends of one page in the order they should apply; they keep the places they had among all Bends. */
  private reorder(ids: string[]): void {
    const moved = ids.flatMap((id) => this.library.get(id) ?? [])
    const places = moved.map((bend) => bend.order).sort((one, other) => one - other)
    const rising: number[] = []
    for (const place of places) rising.push(rising.length && place <= rising[rising.length - 1] ? rising[rising.length - 1] + 0.001 : place)
    moved.forEach((bend, index) => bend.order !== rising[index] && this.put({ ...bend, order: rising[index] }))
  }

  /** What another computer says the Bends are. A script it brings stays off here until it is turned on here. */
  takeSynced(map: SidebarMap, links: Record<string, string>): void {
    const { bends, deleted } = syncedBends(map)
    for (const id of deleted) this.remove(id)
    for (const bend of bends) {
      const mine = this.library.get(bend.id)
      if (!mine || JSON.stringify(mine) !== JSON.stringify(bend)) this.replace(bend)
    }
    for (const bend of this.all()) {
      const spaces = [...new Set(bend.when.spaces.map((id) => links[id] ?? id))]
      if (spaces.join() !== bend.when.spaces.join()) this.put({ ...bend, when: { ...bend.when, spaces } })
    }
  }

  private zap(op: Extract<BendOp, { op: 'zap' }>): void {
    const bend = this.library.get(String(op.id))
    const mode = ZAP_MODES.find((known) => known === op.mode) ?? 'hide'
    if (!bend) return
    const zap = { selector: op.selector, mode, label: op.label, anchors: op.anchors }
    const others = bend.zaps.filter((other) => other.selector !== op.selector && other.selector !== op.replaces)
    const edited = validBend({ ...bend, zaps: [...others, zap] })
    if (edited && edited.zaps.length > others.length) this.put(edited)
  }

  private showOriginal(browser: Browser, show: boolean): void {
    const page = browser.activeTab()?.wc
    if (!page || this.original.has(page) === show) return
    if (show) this.original.add(page)
    else this.original.delete(page)
    refreshBends(page)
    browser.emitSoon()
  }

  private reloadWithout(browser: Browser): void {
    const page = browser.activeTab()?.wc
    if (!page) return
    browser.setOverlay({ kind: 'none' }, false)
    this.unbent.set(page, 'next')
    page.reload()
    browser.toast('Reloaded without Bends, until this tab loads another page')
  }

  private zapSomething(browser: Browser): void {
    const here = this.forPage(browser).filter((bend) => bend.on && !bend.sites.includes(EVERY_SITE) && (!bend.when.spaces.length || bend.when.spaces.includes(browser.space.id)))
    const url = browser.activeTab()?.wc.getURL() ?? ''
    if (!bendable(url)) return browser.toast('Open a web page to zap part of it')
    this.edit(browser, (here[here.length - 1] ?? this.create(browser)).id, 'zap', true)
  }

  run(browser: Browser, op: BendOp): void {
    if (browser.incognito && !READS.includes(op.op)) return browser.toast('Bends can’t be changed in an incognito window')
    const bend = 'id' in op ? this.library.get(String(op.id)) : undefined
    switch (op.op) {
      case 'new': {
        const made = this.create(browser, typeof op.site === 'string' ? op.site : undefined)
        return this.edit(browser, made.id, made.sites.length ? 'look' : 'when')
      }
      case 'zapSomething':
        return this.zapSomething(browser)
      case 'edit':
        return this.edit(browser, String(op.id), op.tab)
      case 'editorSize': {
        const mode = browser.window.overlayMode
        const height = Math.round(Number(op.height))
        const settled = mode.kind === 'bend-editor' && Math.abs(height - (mode.height ?? 0)) <= 1
        if (mode.kind === 'bend-editor' && height > 0 && !settled) browser.setOverlay({ ...mode, height }, false)
        return
      }
      case 'save':
        return this.save(op.bend, browser)
      case 'toggle':
        if (bend) this.put({ ...bend, on: op.on === true })
        return
      case 'spaces':
        if (bend) this.put({ ...bend, when: { ...bend.when, spaces: op.choice === 'all' ? [] : [browser.space.id] } })
        return
      case 'zap':
        return this.zap(op)
      case 'scriptHere':
        return bend ? this.runScriptHere(bend, op.on === true) : undefined
      case 'order':
        return this.reorder(Array.isArray(op.ids) ? op.ids.map(String) : [])
      case 'delete':
        if (browser.window.overlayMode.kind === 'bend-editor') browser.setOverlay({ kind: 'none' })
        return this.remove(String(op.id))
      case 'menu':
        return bend ? this.screens.menu(browser, bend) : undefined
      case 'popover': {
        const origin = browser.sidebarOrigin(browser.window.win) ?? { x: 0, y: 0 }
        const { x, y, width, height } = op.anchor
        return browser.setOverlay({ kind: 'bends', anchor: { x: Number(x) + origin.x, y: Number(y) + origin.y, width: Number(width), height: Number(height) } })
      }
      case 'original':
        return this.showOriginal(browser, op.show === true)
      case 'reloadWithout':
        return this.reloadWithout(browser)
      case 'importMenu':
        return Menu.buildFromTemplate([
          { label: 'Boosts from Arc…', click: () => this.run(browser, { op: 'scanBoosts' }) },
          { label: 'A Bend, User Style, Userscript or Hiding Rules File…', click: () => void this.files.choose(browser) }
        ]).popup({ window: browser.window.win })
      case 'importFile':
        return void this.files.choose(browser)
      case 'answerReview':
        return this.files.answer(browser, String(op.id), op.add === true, op.spaces === 'all' ? 'all' : 'this')
      case 'export':
        return bend && Object.hasOwn(FILE_KINDS, op.format) ? void this.files.export(browser, bend, op.format) : undefined
      case 'openOutside':
        return bend ? this.files.openOutside(browser, bend, op.file === 'script' ? 'script' : 'style') : undefined
      case 'restore':
        return this.files.restore(String(op.id), Number(op.version))
      case 'scanBoosts':
        browser.setOverlay({ kind: 'bend-import' })
        return void this.boosts.scan()
      case 'importBoosts': {
        const summary = this.boosts.bring(browser, Array.isArray(op.ids) ? op.ids.map(String) : [], op.spaces === 'this' ? 'this' : 'all', op.keepOnOff !== false)
        browser.setOverlay({ kind: 'library', tab: 'bends' })
        if (summary) browser.toast(summary)
        return
      }
    }
  }
}
