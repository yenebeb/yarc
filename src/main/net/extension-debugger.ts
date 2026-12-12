import type { Extension, ServiceWorkerMain, Session, WebContents } from 'electron'
import { PAGE_IPC } from '../../shared/ipc'
import {
  attachExternalDebugger,
  detachExternalDebugger,
  sendExternalDebuggerCommand
} from '../core/page-devtools'
import { handlePage } from '../core/page-ipc'
import {
  extensionIdOf,
  isDebuggableOrigin,
  isDebuggableTabUrl,
  isRestrictedSubframeOrigin,
  isRestrictedSubframeUrl,
  isSupportedDebuggerVersion,
  mapDetachReason,
  parseTargetTabId,
  validateCdpCommand,
  type DebuggerDetachReason
} from './extension-debugger-policy'

const API_CHANNEL = PAGE_IPC.extensionDebugger
const EVENT_CHANNEL = PAGE_IPC.extensionDebuggerEvent

export interface DebuggerTabTarget {
  tabId: number
  wc: WebContents
  title: string
  url: string
}

export interface DebuggerIndicator {
  extensionId: string
  extensionName: string
}

export interface ExtensionDebuggerHost {
  tabForId(tabId: number): DebuggerTabTarget | undefined
  listTabs(): DebuggerTabTarget[]
  granted(extensionId: string): { origins: string[]; permissions: string[] } | undefined
  onDebuggerChanged(tabId: number): void
}

interface AttachedDebugger {
  tabId: number
  extensionId: string
  extensionName: string
  wc: WebContents
  unwatchNavigation: () => void
}

const bySession = new WeakMap<Session, ExtensionDebuggers>()
let ipcListening = false

function isDebuggableTarget(wc: WebContents, extensionId: string): boolean {
  if (!isDebuggableTabUrl(wc.getURL())) return false
  const mainFrame = wc.mainFrame
  if (!mainFrame) return true
  if (!isDebuggableOrigin(mainFrame.origin)) return false
  for (const frame of mainFrame.framesInSubtree) {
    if (frame === mainFrame) continue
    if (isRestrictedSubframeUrl(frame.url, extensionId) || isRestrictedSubframeOrigin(frame.origin, extensionId)) return false
  }
  return true
}

function listenOnIpc(): void {
  if (ipcListening) return
  ipcListening = true
  handlePage(API_CHANNEL, (event, method, args) => {
    const extensionId = extensionIdOf(event.senderFrame?.origin)
    // Extension subframes embedded in web pages (web_accessible_resources) must not reach privileged APIs.
    if (!extensionId || event.senderFrame !== event.sender.mainFrame || extensionIdOf(event.sender.getURL()) !== extensionId) {
      return { error: 'Extension APIs are only available to top-level extension contexts.' }
    }
    const debuggers = bySession.get(event.sender.session)
    if (!debuggers) return { error: 'Extension APIs are only available to extensions.' }
    debuggers.trackPage(extensionId, event.sender)
    return debuggers.call(extensionId, String(method), Array.isArray(args) ? args : [])
  })
}

export class ExtensionDebuggers {
  private readonly session: Session
  private readonly host: ExtensionDebuggerHost
  private readonly wiredWorkers = new WeakSet<ServiceWorkerMain>()
  private readonly runningWorkers = new Map<string, ServiceWorkerMain>()
  private readonly pendingWorkers = new Map<string, Promise<ServiceWorkerMain | undefined>>()
  private readonly workerVersions = new Map<number, string>()
  private readonly extensionPages = new Map<string, Set<WebContents>>()
  private readonly attached = new Map<number, AttachedDebugger>()

  constructor(session: Session, host: ExtensionDebuggerHost) {
    this.session = session
    this.host = host
    bySession.set(session, this)
    listenOnIpc()
    session.serviceWorkers.on('running-status-changed', ({ runningStatus, versionId }) => {
      if (runningStatus === 'stopped' || runningStatus === 'stopping') {
        const stoppedId = this.workerVersions.get(versionId)
        this.workerVersions.delete(versionId)
        if (stoppedId && this.runningWorkers.get(stoppedId)?.versionId === versionId) {
          this.runningWorkers.delete(stoppedId)
        }
        return
      }
      const worker = session.serviceWorkers.getWorkerFromVersionID(versionId)
      const extensionId = worker && extensionIdOf(worker.scope)
      if (!worker || !extensionId) return
      this.workerVersions.set(versionId, extensionId)
      if (runningStatus === 'running') this.runningWorkers.set(extensionId, worker)
      if (this.wiredWorkers.has(worker)) return
      this.wiredWorkers.add(worker)
      worker.ipc.handle(API_CHANNEL, (_event, method: string, args: unknown) =>
        this.call(extensionId, String(method), Array.isArray(args) ? args : [])
      )
    })
  }

  trackPage(extensionId: string, wc: WebContents): void {
    if (wc.isDestroyed()) return
    let pages = this.extensionPages.get(extensionId)
    if (!pages) {
      pages = new Set()
      this.extensionPages.set(extensionId, pages)
    }
    if (pages.has(wc)) return
    pages.add(wc)
    wc.once('destroyed', () => {
      pages.delete(wc)
      if (pages.size === 0) this.extensionPages.delete(extensionId)
    })
  }

  indicatorFor(tabId: number): DebuggerIndicator | undefined {
    const session = this.attached.get(tabId)
    if (!session || session.wc.isDestroyed()) return undefined
    return { extensionId: session.extensionId, extensionName: session.extensionName }
  }

  detachByUser(tabId: number): boolean {
    const session = this.attached.get(tabId)
    if (!session) return false
    this.releaseSession(session, 'canceled_by_user')
    return true
  }

  tabRemoved(tabId: number): void {
    const session = this.attached.get(tabId)
    if (!session) return
    this.releaseSession(session, 'target_closed')
  }

  detachExtension(extensionId: string, notify = true): void {
    if (!notify) {
      this.runningWorkers.delete(extensionId)
      this.pendingWorkers.delete(extensionId)
    }
    for (const session of [...this.attached.values()]) {
      if (session.extensionId === extensionId) this.releaseSession(session, notify ? 'canceled_by_user' : undefined)
    }
  }

  async call(extensionId: string, method: string, args: unknown[]): Promise<{ value?: unknown; error?: string }> {
    const extension = this.session.extensions.getExtension(extensionId)
    if (!extension) return { error: 'Extension is not loaded.' }
    try {
      const value = await this.dispatch(extension, method, args)
      return { value }
    } catch (err) {
      return { error: err instanceof Error ? err.message : String(err) }
    }
  }

  private async dispatch(extension: Extension, method: string, args: unknown[]): Promise<unknown> {
    this.requirePermission(extension, 'debugger')
    switch (method) {
      case 'debugger.listen':
        return undefined
      case 'debugger.attach': {
        const tabId = parseTargetTabId(args[0])
        if (!isSupportedDebuggerVersion(args[1])) {
          throw new Error(`Requested protocol version is not supported: ${String(args[1])}.`)
        }
        const target = this.host.tabForId(tabId)
        if (!target || target.wc.isDestroyed()) throw new Error(`No tab with id: ${tabId}.`)
        const wc = target.wc
        if (!isDebuggableTarget(wc, extension.id)) {
          throw new Error('Cannot attach to this target.')
        }
        const detachCurrent = (): void => {
          const current = this.attached.get(tabId)
          if (current?.extensionId === extension.id) this.releaseSession(current, 'canceled_by_user')
        }
        const checkNavigation = (isMainFrame: boolean, url: string): void => {
          if (isMainFrame ? !isDebuggableTabUrl(url) : isRestrictedSubframeUrl(url, extension.id)) {
            detachCurrent()
          }
        }
        // Detach before network requests start so Fetch.enable cannot intercept or spoof a restricted origin like the Chrome Web Store.
        const onStartNav = (details: { isSameDocument: boolean; isMainFrame: boolean; url: string }) => {
          if (!details.isSameDocument) checkNavigation(details.isMainFrame, details.url)
        }
        const onRedirect = (details: { isMainFrame: boolean; url: string }) => {
          checkNavigation(details.isMainFrame, details.url)
        }
        const onDidNav = (_event: Electron.Event, url: string) => {
          if (!isDebuggableTabUrl(url) || !isDebuggableTarget(wc, extension.id)) detachCurrent()
        }
        const onFrameNav = (_event: Electron.Event, url: string, _code: number, _status: string, isMainFrame: boolean) => {
          if (!isMainFrame && (isRestrictedSubframeUrl(url, extension.id) || !isDebuggableTarget(wc, extension.id))) detachCurrent()
        }
        const unwatchNavigation = (): void => {
          if (wc.isDestroyed()) return
          wc.off('did-start-navigation', onStartNav)
          wc.off('did-redirect-navigation', onRedirect)
          wc.off('did-navigate', onDidNav)
          wc.off('did-frame-navigate', onFrameNav)
        }
        attachExternalDebugger(
          wc,
          extension.id,
          args[1].trim(),
          (cdpMethod, params) => {
            if (this.attached.get(tabId)?.extensionId !== extension.id) return
            this.sendToExtension(extension.id, 'debugger.onEvent', [{ tabId }, cdpMethod, params ?? {}])
          },
          (rawReason) => {
            const current = this.attached.get(tabId)
            if (!current || current.extensionId !== extension.id) return
            this.attached.delete(tabId)
            current.unwatchNavigation()
            this.host.onDebuggerChanged(tabId)
            this.sendToExtension(extension.id, 'debugger.onDetach', [{ tabId }, mapDetachReason(rawReason)])
          }
        )
        wc.on('did-start-navigation', onStartNav)
        wc.on('did-redirect-navigation', onRedirect)
        wc.on('did-navigate', onDidNav)
        wc.on('did-frame-navigate', onFrameNav)
        this.attached.set(tabId, { tabId, extensionId: extension.id, extensionName: extension.name, wc, unwatchNavigation })
        this.host.onDebuggerChanged(tabId)
        return undefined
      }
      case 'debugger.detach': {
        const tabId = parseTargetTabId(args[0])
        const session = this.attached.get(tabId)
        if (!session || session.extensionId !== extension.id) {
          throw new Error(`Debugger is not attached to the tab with id: ${tabId}.`)
        }
        this.releaseSession(session)
        return undefined
      }
      case 'debugger.sendCommand': {
        const tabId = parseTargetTabId(args[0])
        const session = this.attached.get(tabId)
        if (!session || session.extensionId !== extension.id || session.wc.isDestroyed()) {
          throw new Error(`Debugger is not attached to the tab with id: ${tabId}.`)
        }
        if (!isDebuggableTarget(session.wc, extension.id)) {
          this.releaseSession(session, 'canceled_by_user')
          throw new Error('Cannot debug a restricted URL.')
        }
        const { method: cdpMethod, params } = validateCdpCommand(args[1], args[2])
        return sendExternalDebuggerCommand(session.wc, extension.id, cdpMethod, params)
      }
      case 'debugger.getTargets': {
        return this.host
          .listTabs()
          .filter((tab) => !tab.wc.isDestroyed() && isDebuggableTabUrl(tab.url))
          .map((tab) => {
            const owner = this.attached.get(tab.tabId)
            return {
              type: 'page',
              id: `tab-${tab.tabId}`,
              tabId: tab.tabId,
              attached: Boolean(owner) || tab.wc.isDevToolsOpened(),
              title: tab.title,
              url: tab.url
            }
          })
      }
      default:
        throw new Error(`Unsupported debugger API: ${method}.`)
    }
  }

  private releaseSession(session: AttachedDebugger, reason?: DebuggerDetachReason): void {
    if (this.attached.get(session.tabId) !== session) return
    this.attached.delete(session.tabId)
    session.unwatchNavigation()
    detachExternalDebugger(session.wc, session.extensionId)
    this.host.onDebuggerChanged(session.tabId)
    if (reason) this.sendToExtension(session.extensionId, 'debugger.onDetach', [{ tabId: session.tabId }, reason])
  }

  private sendToExtension(extensionId: string, eventName: string, eventArgs: unknown[]): void {
    const extension = this.session.extensions.getExtension(extensionId)
    if (!extension) return
    let sentToWorker = false
    const running = this.runningWorkers.get(extensionId)
    if (running) {
      try {
        running.send(EVENT_CHANNEL, eventName, eventArgs)
        sentToWorker = true
      } catch {
        this.runningWorkers.delete(extensionId)
      }
    }
    if (!sentToWorker && extension.manifest.background?.service_worker) {
      let pending = this.pendingWorkers.get(extensionId)
      if (!pending) {
        // Coalesce concurrent startWorkerForScope calls while a worker is idle, starting, or restarting after a send failure.
        pending = this.session.serviceWorkers
          .startWorkerForScope(`chrome-extension://${extensionId}/`)
          .catch(() => undefined)
          .finally(() => {
            if (this.pendingWorkers.get(extensionId) === pending) this.pendingWorkers.delete(extensionId)
          })
        this.pendingWorkers.set(extensionId, pending)
      }
      void pending.then((worker) => {
        if (!worker || !this.session.extensions.getExtension(extensionId)) return
        try {
          worker.send(EVENT_CHANNEL, eventName, eventArgs)
        } catch {}
      })
    }
    const pages = this.extensionPages.get(extensionId)
    if (!pages) return
    for (const wc of pages) {
      if (wc.isDestroyed()) {
        pages.delete(wc)
        continue
      }
      if (extensionIdOf(wc.getURL()) !== extensionId) continue
      try {
        wc.send(EVENT_CHANNEL, eventName, eventArgs)
      } catch {}
    }
  }

  private hasPermission(extension: Extension, permission: string): boolean {
    const manifestPermissions = (extension.manifest as { permissions?: string[] }).permissions ?? []
    if (manifestPermissions.includes(permission)) return true
    return this.host.granted(extension.id)?.permissions.includes(permission) ?? false
  }

  private requirePermission(extension: Extension, permission: string): void {
    if (!this.hasPermission(extension, permission)) {
      throw new Error(`The extension needs the "${permission}" permission.`)
    }
  }
}
