// The Bends library: which Bends a page gets, and what the Bends screens ask for (docs/bends.md).
import { app, dialog, Menu, nativeTheme, type WebContents } from 'electron'
import { join } from 'node:path'
import type { BendEditing, BendEditorTab, BendOp, BendRow, BendsPanel, BoostRow, ScriptState, SpaceChoice, ZapPick } from '../../shared/bend-views'
import { appliesTo, bendParts, bendSites, cleanSite, EVERY_SITE, hostChain, inOrder, matchesSite, mergedLook, newBend, pageCss, siteHost, validBend, ZAP_MODES, type Bend, type SpaceColors } from '../../shared/bends'
import { findItem } from '../../shared/tree'
import type { OverlayMode } from '../../shared/types'
import type { Browser } from '../browser'
import { BendStore, scriptHash, type LocalBends } from '../core/bend-store'
import { bendable, probeZaps, refreshBends, serveBends, type BendAsk, type BendHost, type ConsoleLine, type PageBends, type ScriptReport } from '../core/page-bends'
import { zapTargetAt } from '../core/page-scripts'
import { newId } from '../core/store'
import { syncedBends, type SidebarMap } from '../sync/sidebar-map'
import { boostsDir } from '../importers'
import { readArcBoosts, type ArcBoost } from '../importers/arc-boosts'
import { boostParts, boostToBend } from '../importers/boost-to-bend'

const MAX_FAILURES = 3
const SAVE_DELAY_MS = 400
const REMEMBERED_HOSTS = 2000
const RECOUNT_MS = 2000
const NOTHING_YET = 'nothing yet'
const CONSOLE_LINES = 50
/** What an incognito window may ask: it reads the library and writes nothing. */
const READS: readonly BendOp['op'][] = ['popover', 'original', 'reloadWithout']

interface PageContext {
  spaceId?: string
  dark: boolean
  incognito: boolean
  colors?: SpaceColors
}

const plural = (amount: number, one: string): string => `${amount} ${one}${amount === 1 ? '' : 's'}`
const pageHost = (url: string): string => URL.parse(url)?.host.toLowerCase().replace(/^www\./, '') ?? ''

export class Bends implements BendHost {
  private readonly store: BendStore
  private readonly library = new Map<string, Bend>()
  private byRuleHost = new Map<string, Bend[]>()
  private byPageHost = new Map<string, Bend[]>()
  private local: LocalBends
  private readonly pages = new Set<WebContents>()
  /** The Bends changing each page's top frame. */
  private readonly shown = new WeakMap<WebContents, string[]>()
  private readonly unsaved = new Map<string, NodeJS.Timeout>()
  private boosts: { found: ArcBoost[]; scanning: boolean } = { found: [], scanning: false }
  /** Pages shown as their site made them while "Hold to See the Original" is held. */
  private readonly original = new WeakSet<WebContents>()
  /** "Reload Without Bends": `next` until the reload starts, `this` for the page it loads. */
  private readonly unbent = new WeakMap<WebContents, 'next' | 'this'>()
  /** Made a moment ago and still open in the editor, which asks which Spaces they are for. */
  private readonly fresh = new Set<string>()
  private counted: { key: string; at: number; counts: Record<string, number>; found: Record<string, { x: number; y: number }> } | undefined
  private counting = ''
  private readonly consoles = new Map<string, ConsoleLine[]>()
  private readonly lastRuns = new Map<string, { ok: boolean; ms: number; error?: string }>()

  constructor(private readonly browser: Browser) {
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

  private contextOf(page: WebContents): PageContext {
    if (!page.session.isPersistent()) return { dark: true, incognito: true }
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
    const { page, url, topFrame } = ask
    this.watch(page)
    if (ask.newPage) this.startPage(page)
    const candidates = this.candidatesFor(url)
    if (!candidates.length) {
      if (topFrame && this.shown.delete(page)) this.browser.emitAll()
      return { watchPaths: false }
    }
    const context = this.contextOf(page)
    const asMade = this.original.has(page) || this.unbent.has(page)
    const applied = asMade ? [] : inOrder(candidates.filter((bend) => appliesTo(bend, { url, topFrame, ...context })))
    if (topFrame) {
      const ids = applied.map((bend) => bend.id)
      if (ids.join() !== (this.shown.get(page) ?? []).join()) this.browser.emitAll()
      this.shown.set(page, ids)
    }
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

  /** A script that fails three loads running pauses itself; one load that works starts the count again. */
  scriptRan(_page: WebContents, report: ScriptReport): void {
    this.lastRuns.set(report.id, { ok: report.ok, ms: report.ms, error: report.error })
    const failures = report.ok ? 0 : (this.local.failures[report.id] ?? 0) + 1
    if (failures !== (this.local.failures[report.id] ?? 0)) {
      if (failures) this.local.failures[report.id] = failures
      else delete this.local.failures[report.id]
      this.store.saveLocal(this.local)
    }
    if (report.error) this.scriptSaid(_page, report.id, { level: 'error', text: report.error })
    this.browser.emitAll()
  }

  scriptSaid(_page: WebContents, bendId: string, line: ConsoleLine): void {
    const lines = [...(this.consoles.get(bendId) ?? []), line].slice(-CONSOLE_LINES)
    this.consoles.set(bendId, lines)
    if (this.browser.window?.overlayMode.kind === 'bend-editor') this.browser.emitAll()
  }

  /** On this computer only, and only for the script as it reads now: a script that changes anywhere else is off again. */
  private runScriptHere(bend: Bend, on: boolean): void {
    if (on && bend.script) this.local.scripts[bend.id] = scriptHash(bend.script.code)
    else delete this.local.scripts[bend.id]
    delete this.local.failures[bend.id]
    this.store.saveLocal(this.local)
    this.changed()
  }

  /** For the address field: how many Bends change `page`, and whether one of them needs a look. */
  summaryOf(page: WebContents): { bends: number; bendsAttention: boolean } {
    const ids = this.shown.get(page) ?? []
    return { bends: ids.length, bendsAttention: ids.some((id) => this.lostZaps(id) > 0 || this.scriptState(this.library.get(id)) === 'paused') }
  }

  private lostZaps(id: string): number {
    const lost = this.local.lost[id]
    return lost ? (this.library.get(id)?.zaps.filter((zap) => zap.selector in lost).length ?? 0) : 0
  }

  private scriptState(bend: Bend | undefined): ScriptState {
    if (!bend?.script) return 'none'
    if ((this.local.failures[bend.id] ?? 0) >= MAX_FAILURES) return 'paused'
    return bend.script.on && this.local.scripts[bend.id] === scriptHash(bend.script.code) ? 'on' : 'off'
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

  private saveNow(id: string): void {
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
  private put(changed: Bend): void {
    const bend = validBend(changed)
    if (!bend) return
    const before = this.library.get(bend.id)
    this.library.set(bend.id, bend)
    this.saveSoon(bend.id)
    this.index()
    this.refresh(before, bend)
    this.changed()
  }

  private remove(id: string): void {
    const bend = this.library.get(id)
    if (!bend) return
    clearTimeout(this.unsaved.get(id))
    this.unsaved.delete(id)
    this.library.delete(id)
    this.store.remove(id)
    for (const part of [this.local.scripts, this.local.lost, this.local.failures]) delete part[id]
    this.store.saveLocal(this.local)
    this.index()
    this.refresh(bend)
    this.changed()
  }

  private nextOrder(): number {
    return Math.max(0, ...this.all().map((bend) => bend.order)) + 1
  }

  private row(bend: Bend, browser: Browser): BendRow {
    const main = browser.main ?? browser
    const spaces = bend.when.spaces.flatMap((id) => main.store.space(id)?.name ?? [])
    return {
      id: bend.id,
      name: bend.name,
      by: bend.by,
      on: bend.on,
      sites: bendSites(bend),
      parts: bendParts(bend),
      spaces,
      inThisSpace: !bend.when.spaces.length || bend.when.spaces.includes(browser.space.id),
      everySite: bend.sites.includes(EVERY_SITE),
      fromArc: !!bend.from?.arc,
      script: this.scriptState(bend),
      lostZaps: this.lostZaps(bend.id)
    }
  }

  private boostRow(boost: ArcBoost): BoostRow {
    const parts = boostParts(boost)
    const data = boost.data as { js?: unknown } | null
    return { id: boost.id, name: boost.title || boost.hostPattern, site: boost.hostPattern, by: boost.author, parts, onInArc: boost.isActive, hasScript: typeof data?.js === 'string' && !!data.js.trim(), empty: !parts }
  }

  /** The Bends whose sites cover the page in front, on or not, in the order they apply. */
  private forPage(browser: Browser): Bend[] {
    const url = browser.activeTab()?.wc.getURL() ?? ''
    return bendable(url) ? inOrder(this.candidatesFor(url).filter((bend) => matchesSite(bend.sites, url))) : []
  }

  /** How many elements each zap of `bends` finds on the page in front. Counted only while a Bends screen asks, and at most every two seconds. */
  private countZaps(browser: Browser, bends: Bend[]): NonNullable<Bends['counted']> | undefined {
    const tab = browser.activeTab()
    const zaps = bends.flatMap((bend) => bend.zaps)
    if (!tab || tab.wc.isLoading() || !zaps.length) return undefined
    const key = [tab.wc.id, tab.wc.getURL(), ...zaps.map((zap) => zap.selector)].join('\n')
    const known = this.counted?.key === key ? this.counted : undefined
    if ((known && Date.now() - known.at < RECOUNT_MS) || this.counting === key) return known
    this.counting = key
    void probeZaps(tab.wc, { selectors: zaps.map((zap) => zap.selector), anchors: zaps.map((zap) => zap.anchors ?? null) }).then((probed) => {
      this.counting = ''
      if (!probed) return
      const zoom = tab.wc.isDestroyed() ? 1 : tab.wc.getZoomFactor()
      const counts = Object.fromEntries(zaps.map((zap, index) => [zap.selector, probed.counts[index] ?? 0]))
      const found = Object.fromEntries(zaps.flatMap((zap, index) => (probed.found[index] ? [[zap.selector, { x: probed.found[index].x * zoom, y: probed.found[index].y * zoom }]] : [])))
      this.counted = { key, at: Date.now(), counts, found }
      this.noteLost(bends, counts)
      browser.emitAll()
    })
    return known
  }

  private noteLost(bends: Bend[], counts: Record<string, number>): void {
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

  private editing(browser: Browser, bend: Bend): BendEditing {
    const onPage = this.forPage(browser)
    const counted = onPage.includes(bend) ? this.countZaps(browser, [bend]) : undefined
    return {
      bend,
      fresh: this.fresh.has(bend.id),
      script: this.scriptState(bend),
      counts: counted?.counts ?? {},
      found: counted?.found ?? {},
      lost: this.local.lost[bend.id] ?? {},
      console: this.consoles.get(bend.id) ?? [],
      lastRun: this.lastRuns.get(bend.id),
      order: onPage.map((other) => ({ id: other.id, name: other.name, sites: bendSites(other) })),
      versions: [],
      blockedHosts: [],
      outside: false
    }
  }

  /** What the open Bends screen shows; undefined for every other screen, so most snapshots carry nothing. */
  panel(browser: Browser, mode: OverlayMode): BendsPanel | undefined {
    if (mode.kind === 'library') return { rows: this.all().sort((one, other) => one.name.localeCompare(other.name)).map((bend) => this.row(bend, browser)) }
    if (mode.kind === 'bend-import') return { boosts: { found: this.boosts.found.map((boost) => this.boostRow(boost)), scanning: this.boosts.scanning, missing: !this.boosts.scanning && !this.boosts.found.length } }
    if (mode.kind === 'bends') {
      const bends = this.forPage(browser)
      this.countZaps(browser, bends.filter((bend) => bend.on))
      return { page: { site: pageHost(browser.activeTab()?.wc.getURL() ?? ''), rows: bends.map((bend) => this.row(bend, browser)), original: !!browser.activeTab() && this.original.has(browser.activeTab()!.wc) } }
    }
    if (mode.kind === 'bend-editor') {
      const bend = this.library.get(mode.bendId)
      return bend ? { editing: this.editing(browser, bend) } : undefined
    }
    return undefined
  }

  /** The element under a point of the picking editor, in the page view's own points. */
  async pick(browser: Browser, x: number, y: number, depth: number): Promise<ZapPick | undefined> {
    const tab = browser.activeTab()
    const mode = browser.window.overlayMode
    if (!tab || mode.kind !== 'bend-editor' || !mode.picking) return undefined
    const zoom = tab.wc.getZoomFactor()
    const target = await zapTargetAt(tab.wc, Number(x) / zoom, Number(y) / zoom, depth).catch(() => null)
    if (!target) return undefined
    const { box } = target
    return { ...target, box: { x: box.x * zoom, y: box.y * zoom, width: box.width * zoom, height: box.height * zoom } }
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

  /** The editor closed: a Bend made a moment ago and left empty was never wanted. */
  editorClosed(id: string): void {
    const bend = this.library.get(id)
    const abandoned = this.fresh.delete(id) && bend && bendParts(bend) === NOTHING_YET
    if (abandoned) return this.remove(id)
    this.saveNow(id)
    if (bend) this.store.keepVersion(bend)
  }

  private save(raw: unknown): void {
    const edited = validBend(raw)
    const before = edited && this.library.get(edited.id)
    if (!edited || !before) return
    const ranHere = this.scriptState(before) !== 'off'
    this.put({ ...edited, from: before.from, order: before.order })
    if (edited.script?.code !== before.script?.code && before.script && ranHere) this.runScriptHere(edited, !!edited.script)
  }

  /** `ids`: Bends of one page in the order they should apply; they keep the places they had among all Bends. */
  private reorder(ids: string[]): void {
    const moved = ids.flatMap((id) => this.library.get(id) ?? [])
    const places = moved.map((bend) => bend.order).sort((one, other) => one - other)
    const distinct = places.map((place, index) => (index && place <= places[index - 1] ? places[index - 1] + 0.001 * index : place))
    moved.forEach((bend, index) => bend.order !== distinct[index] && this.put({ ...bend, order: distinct[index] }))
  }

  /** What another computer says the Bends are. A script it brings stays off here until it is turned on here. */
  takeSynced(map: SidebarMap, links: Record<string, string>): void {
    const { bends, deleted } = syncedBends(map)
    for (const id of deleted) this.remove(id)
    for (const bend of bends) {
      const mine = this.library.get(bend.id)
      if (mine && JSON.stringify(mine) === JSON.stringify(bend)) continue
      if (mine) this.store.keepVersion(mine)
      this.put(bend)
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
    const here = this.forPage(browser).filter((bend) => !bend.sites.includes(EVERY_SITE))
    const url = browser.activeTab()?.wc.getURL() ?? ''
    if (!bendable(url)) return browser.toast('Open a web page to zap part of it')
    this.edit(browser, (here[here.length - 1] ?? this.create(browser)).id, 'zap', true)
  }

  private menu(browser: Browser, bend: Bend): void {
    const remove = async () => {
      const { response } = await dialog.showMessageBox(browser.window.win, { type: 'question', message: `Delete “${bend.name}”?`, detail: 'Its styles, zaps, script and earlier versions go with it.', buttons: ['Delete', 'Cancel'], defaultId: 1, cancelId: 1 })
      if (response === 0) this.run(browser, { op: 'delete', id: bend.id })
    }
    Menu.buildFromTemplate([
      { label: 'Edit…', click: () => this.edit(browser, bend.id) },
      { label: bend.on ? 'Turn Off' : 'Turn On', click: () => this.run(browser, { op: 'toggle', id: bend.id, on: !bend.on }) },
      { type: 'separator' },
      { label: 'Delete…', click: () => void remove() }
    ]).popup({ window: browser.window.win })
  }

  private async scanBoosts(): Promise<ArcBoost[]> {
    this.boosts = { found: this.boosts.found, scanning: true }
    this.browser.emitAll()
    const found = await readArcBoosts(boostsDir())
    this.boosts = { found: found.sort((one, other) => one.hostPattern.localeCompare(other.hostPattern)), scanning: false }
    this.browser.emitAll()
    return this.boosts.found
  }

  /** After an import from Arc: the sheet opens only when its copy holds a Boost worth bringing. */
  async offerBoosts(browser: Browser): Promise<void> {
    const found = await this.scanBoosts()
    if (found.some((boost) => boostParts(boost)) && !browser.tour) browser.setOverlay({ kind: 'bend-import' })
  }

  /** Every Boost Arc's copy holds, for every Space, on or off as it was in Arc. */
  async importAllBoosts(browser: Browser): Promise<string | undefined> {
    const found = await this.scanBoosts()
    return this.importBoosts(browser, found.map((boost) => boost.id), 'all', true)
  }

  private importBoosts(browser: Browser, ids: string[], spaces: SpaceChoice, keepOnOff: boolean): string | undefined {
    const chosen = this.boosts.found.filter((boost) => ids.includes(boost.id) && boostParts(boost))
    let order = this.nextOrder()
    let brought = 0
    for (const boost of chosen) {
      const kept = this.all().find((bend) => bend.from?.arc === boost.id)
      const bend = boostToBend(boost, kept?.id ?? newId(), order++, kept)
      if (!bend) continue
      if (kept) this.store.keepVersion(kept)
      this.put({ ...bend, on: kept?.on ?? (keepOnOff ? boost.isActive : true), when: { ...bend.when, spaces: spaces === 'this' ? [(browser.main ?? browser).space.id] : [] } })
      brought++
    }
    return brought ? `Brought ${plural(brought, 'Boost')} over from Arc` : undefined
  }

  run(browser: Browser, op: BendOp): void {
    if (browser.incognito && !READS.includes(op.op)) return browser.toast('Bends can’t be changed in an incognito window')
    const bend = 'id' in op ? this.library.get(String(op.id)) : undefined
    switch (op.op) {
      case 'new':
        return this.edit(browser, this.create(browser, typeof op.site === 'string' ? op.site : undefined).id)
      case 'zapSomething':
        return this.zapSomething(browser)
      case 'edit':
        return this.edit(browser, String(op.id), op.tab)
      case 'editorSize': {
        const mode = browser.window.overlayMode
        const height = Math.round(Number(op.height))
        if (mode.kind === 'bend-editor' && height > 0 && height !== mode.height) browser.setOverlay({ ...mode, height }, false)
        return
      }
      case 'save':
        return this.save(op.bend)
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
        return bend ? this.menu(browser, bend) : undefined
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
      case 'scanBoosts':
        browser.setOverlay({ kind: 'bend-import' })
        return void this.scanBoosts()
      case 'importBoosts': {
        const summary = this.importBoosts(browser, Array.isArray(op.ids) ? op.ids.map(String) : [], op.spaces === 'this' ? 'this' : 'all', op.keepOnOff !== false)
        browser.setOverlay({ kind: 'library', tab: 'bends' })
        if (summary) browser.toast(summary)
        return
      }
    }
  }
}
