// The Bends library: which Bends a page gets, and what the Bends screens ask for (docs/bends.md).
import { app, nativeTheme, type WebContents } from 'electron'
import { join } from 'node:path'
import type { BendOp, BendRow, BendsPanel, BoostRow, ScriptState, SpaceChoice } from '../../shared/bend-views'
import { appliesTo, bendParts, bendSites, EVERY_SITE, hostChain, inOrder, matchesSite, mergedLook, pageCss, siteHost, type Bend, type SpaceColors } from '../../shared/bends'
import { findItem } from '../../shared/tree'
import type { OverlayMode } from '../../shared/types'
import type { Browser } from '../browser'
import { BendStore, scriptHash, type LocalBends } from '../core/bend-store'
import { refreshBends, serveBends, type BendAsk, type BendHost, type ConsoleLine, type PageBends, type ScriptReport } from '../core/page-bends'
import { newId } from '../core/store'
import { boostsDir } from '../importers'
import { readArcBoosts, type ArcBoost } from '../importers/arc-boosts'
import { boostParts, boostToBend } from '../importers/boost-to-bend'

const MAX_FAILURES = 3
const SAVE_DELAY_MS = 400
const REMEMBERED_HOSTS = 2000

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
    const candidates = this.candidatesFor(url)
    if (!candidates.length) {
      if (topFrame && this.shown.delete(page)) this.browser.emitAll()
      return { watchPaths: false }
    }
    const context = this.contextOf(page)
    const applied = inOrder(candidates.filter((bend) => appliesTo(bend, { url, topFrame, ...context })))
    if (topFrame) {
      const ids = applied.map((bend) => bend.id)
      if (ids.join() !== (this.shown.get(page) ?? []).join()) this.browser.emitAll()
      this.shown.set(page, ids)
    }
    const watchPaths = candidates.some((bend) => bend.sites.some((site) => site.includes('/')))
    if (!applied.length) return { watchPaths }
    const look = mergedLook(applied)
    return { watchPaths, bends: { css: pageCss(applied, context.colors), scripts: [], zoom: look.zoom, scheme: look.appearance } }
  }

  scriptRan(_page: WebContents, _report: ScriptReport): void {}

  scriptSaid(_page: WebContents, _bendId: string, _line: ConsoleLine): void {}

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

  private put(bend: Bend): void {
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

  /** What the open Bends screen shows; undefined for every other screen, so most snapshots carry nothing. */
  panel(browser: Browser, mode: OverlayMode): BendsPanel | undefined {
    if (mode.kind === 'library') return { rows: this.all().sort((one, other) => one.name.localeCompare(other.name)).map((bend) => this.row(bend, browser)) }
    if (mode.kind === 'bend-import') return { boosts: { found: this.boosts.found.map((boost) => this.boostRow(boost)), scanning: this.boosts.scanning, missing: !this.boosts.scanning && !this.boosts.found.length } }
    return undefined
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
    switch (op.op) {
      case 'toggle': {
        const bend = this.library.get(String(op.id))
        if (bend) this.put({ ...bend, on: op.on === true })
        return
      }
      case 'delete':
        return this.remove(String(op.id))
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
