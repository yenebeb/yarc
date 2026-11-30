// The one place a Bend's styles and script reach a page (docs/bends.md section 4). Every frame asks once; this checks who asks and from where.
import type { IpcMainEvent, IpcMainInvokeEvent, Session, WebContents, WebFrameMain } from 'electron'
import { join } from 'node:path'
import type { RunAt, ZapAnchors } from '../../shared/bends'
import { PAGE_IPC } from '../../shared/ipc'
import { handlePage, onPage } from './page-ipc'
import { emulateColorScheme } from './page-devtools'

const PRELOAD = join(__dirname, '../preload/bends.js')
/** Isolated worlds kept for Bends' scripts, one per Bend; YARC's own page scripts use 1099, 1847 and 1848, Electron 999. */
const WORLDS = { first: 3000, count: 1000 }
const SOURCE = 'yarc-bend:'
const PROBE_TIMEOUT_MS = 1500
const EXTENSION_STORES = /(^|\.)chromewebstore\.google\.com$|^chrome\.google\.com$|^microsoftedge\.microsoft\.com$/

export interface BendScriptRun {
  id: string
  code: string
  runAt: RunAt
}

/** What the Bends of one page come to. `zoom` is a percentage. */
export interface PageBends {
  css: string
  scripts: BendScriptRun[]
  zoom?: number
  scheme?: 'light' | 'dark'
}

export interface BendAsk {
  page: WebContents
  /** The page's own address: its top frame's. */
  url: string
  /** The first question of a newly loaded page, not one asked again after a change. */
  newPage: boolean
}

export interface ScriptReport {
  id: string
  ok: boolean
  ms: number
  error?: string
}

export interface ConsoleLine {
  level: 'log' | 'warning' | 'error'
  text: string
}

export interface BendHost {
  /** `watchPaths`: some Bend on this site covers only part of it, so in-page navigation asks again. */
  bendsFor(ask: BendAsk): { bends?: PageBends; watchPaths: boolean }
  scriptRan(page: WebContents, report: ScriptReport): void
  scriptSaid(page: WebContents, bendId: string, line: ConsoleLine): void
}

export interface ZapProbe {
  selectors: string[]
  anchors: (ZapAnchors | null)[]
}

/** `found`: where the element a lost zap's anchors describe sits, in the page's CSS pixels. */
export interface ZapProbed {
  counts: number[]
  found: ({ x: number; y: number } | null)[]
}

let host: BendHost | undefined
const worlds = new Map<string, number>()
const freedWorlds: number[] = []
let worldsMade = 0
const served = new WeakMap<WebContents, Set<string>>()
const watched = new WeakSet<WebContents>()
const listening = new WeakSet<WebContents>()
const zoomedHosts = new WeakMap<Session, Set<string>>()
const probes = new Map<number, { frame: WebFrameMain; done: (probed: ZapProbed | undefined) => void }>()
let lastProbe = 0

/** Bends never reach YARC's own pages, extensions, DevTools or the extension stores, whatever a Bend's sites say. */
export function bendable(url: string): boolean {
  const address = URL.parse(url)
  return !!address && (address.protocol === 'https:' || address.protocol === 'http:') && !EXTENSION_STORES.test(address.hostname)
}

const withoutFragment = (url: string): string => url.split('#')[0]

/** Undefined while every world kept for Bends has an owner: a script then doesn't run, because no two Bends ever share a world. */
function worldOf(bendId: string): number | undefined {
  const owned = worlds.get(bendId)
  if (owned !== undefined) return owned
  const world = freedWorlds.pop() ?? (worldsMade < WORLDS.count ? WORLDS.first + worldsMade++ : undefined)
  if (world !== undefined) worlds.set(bendId, world)
  return world
}

/** A removed Bend's world goes to the next Bend that needs one. A script only starts in a new document, where that world is new too. */
export function releaseWorld(bendId: string): void {
  const world = worlds.get(bendId)
  if (world === undefined) return
  worlds.delete(bendId)
  freedWorlds.push(world)
}

export const scriptSource = (bendId: string): string => `${SOURCE}${bendId}/script.js`

function setZoom(page: WebContents, url: string, percent: number | undefined): void {
  const site = URL.parse(url)?.host ?? ''
  const zoomed = zoomedHosts.get(page.session) ?? new Set<string>()
  zoomedHosts.set(page.session, zoomed)
  if (percent) {
    zoomed.add(site)
    if (Math.abs(page.getZoomFactor() - percent / 100) > 0.001) page.setZoomFactor(percent / 100)
  } else if (zoomed.delete(site)) page.setZoomFactor(1)
}

function listenToScripts(page: WebContents): void {
  if (listening.has(page)) return
  listening.add(page)
  page.on('console-message', (details) => {
    if (!details.sourceId.startsWith(SOURCE)) return
    const bendId = details.sourceId.slice(SOURCE.length).split('/')[0]
    const level = details.level === 'error' ? 'error' : details.level === 'warning' ? 'warning' : 'log'
    if (served.get(page)?.has(bendId)) host?.scriptSaid(page, bendId, { level, text: details.message.slice(0, 2000) })
  })
}

function watchPaths(page: WebContents): void {
  if (watched.has(page)) return
  watched.add(page)
  page.on('did-navigate-in-page', (_event, _url, isMainFrame) => {
    if (isMainFrame) refreshBends(page)
  })
}

/** Only a page's top frame is answered: no preload of YARC's runs in a frame inside it, so nothing honest asks from there. */
function answer(event: IpcMainEvent | IpcMainInvokeEvent, claimed: unknown, firstOfPage: boolean): { css: string; scripts: (BendScriptRun & { world: number; source: string })[] } | null {
  const frame = event.senderFrame
  const page = event.sender
  if (!host || !frame || frame !== page.mainFrame || typeof claimed !== 'string' || withoutFragment(frame.url) !== withoutFragment(claimed)) return null
  const url = frame.url
  if (!bendable(url)) {
    emulateColorScheme(page, undefined)
    return null
  }
  const { bends, watchPaths: partOfSite } = host.bendsFor({ page, url, newPage: firstOfPage })
  if (partOfSite) watchPaths(page)
  setZoom(page, url, bends?.zoom)
  emulateColorScheme(page, bends?.scheme)
  served.set(page, new Set(bends?.scripts.map((script) => script.id)))
  if (!bends) return null
  if (bends.scripts.length) listenToScripts(page)
  const scripts = bends.scripts.flatMap((script) => {
    const world = worldOf(script.id)
    return world === undefined ? [] : [{ ...script, world, source: scriptSource(script.id) }]
  })
  return { css: bends.css, scripts }
}

function isReport(report: unknown): report is ScriptReport {
  const given = report as Partial<ScriptReport> | null
  return typeof given?.id === 'string' && typeof given.ok === 'boolean' && Number.isFinite(given.ms)
}

function isProbed(probed: unknown): probed is ZapProbed {
  const given = probed as Partial<ZapProbed> | null
  return Array.isArray(given?.counts) && Array.isArray(given.found)
}

/** Once, by the Bends library. */
export function serveBends(bendHost: BendHost): void {
  if (host) return
  host = bendHost
  onPage(PAGE_IPC.bends, (event, claimed) => {
    event.returnValue = answer(event, claimed, true)
  })
  handlePage(PAGE_IPC.bends, (event, claimed) => answer(event, claimed, false))
  onPage(PAGE_IPC.bendRan, (event, report) => {
    if (!event.senderFrame || !isReport(report) || !served.get(event.sender)?.has(report.id)) return
    const error = typeof report.error === 'string' ? report.error.slice(0, 500) : undefined
    bendHost.scriptRan(event.sender, { id: report.id, ok: report.ok, ms: Math.max(0, Math.round(Number(report.ms))), error })
  })
  onPage(PAGE_IPC.bendsProbed, (event, request, probed) => {
    const probe = probes.get(Number(request))
    if (!probe || probe.frame !== event.senderFrame) return
    probes.delete(Number(request))
    if (!isProbed(probed)) return probe.done(undefined)
    const point = (place: unknown) => {
      const at = place as { x?: unknown; y?: unknown } | null
      return at && Number.isFinite(at.x) && Number.isFinite(at.y) ? { x: Number(at.x), y: Number(at.y) } : null
    }
    probe.done({ counts: probed.counts.map((count) => Math.max(0, Math.floor(Number(count)) || 0)), found: probed.found.map(point) })
  })
}

/** Every page of a profile asks for its Bends before it first paints. */
export function bendPages(session: Session): void {
  session.registerPreloadScript({ type: 'frame', filePath: PRELOAD })
}

/** Has `page` ask again, so a changed Bend shows without a reload. */
export function refreshBends(page: WebContents): void {
  if (page.isDestroyed()) return
  try {
    page.mainFrame.send(PAGE_IPC.bendsChanged)
  } catch {}
}

/** How many elements each selector finds in the page's top frame. Undefined when the page doesn't answer. */
export function probeZaps(page: WebContents, probe: ZapProbe): Promise<ZapProbed | undefined> {
  if (page.isDestroyed() || !bendable(page.mainFrame.url)) return Promise.resolve(undefined)
  const request = ++lastProbe
  const frame = page.mainFrame
  return new Promise((resolve) => {
    const timeout = setTimeout(() => {
      probes.delete(request)
      resolve(undefined)
    }, PROBE_TIMEOUT_MS)
    probes.set(request, {
      frame,
      done: (probed) => {
        clearTimeout(timeout)
        resolve(probed)
      }
    })
    try {
      frame.send(PAGE_IPC.bendsProbe, request, probe)
    } catch {
      probes.get(request)?.done(undefined)
      probes.delete(request)
    }
  })
}
