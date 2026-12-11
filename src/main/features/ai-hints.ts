import { readFile, stat } from 'node:fs/promises'
import { isAiListed, parseAiSiteList, type AiSiteList } from '../../shared/ai-sites'
import type { ID, Settings } from '../../shared/types'
import { hostOf } from '../../shared/url'
import { writeFileAtomicAsync } from '../core/atomic-file'
import { aiSiteList } from '../net/outbound'

const LIST_MAX_AGE = 24 * 3600_000
const LIST_CHECK_INTERVAL = 3600_000

type HintSettings = Pick<Settings, 'aiHints' | 'aiHintsOff' | 'aiHintsQuiet'>

export class AiHints {
  private sites: AiSiteList = new Map()
  private on = false
  private nextCheck: NodeJS.Timeout | undefined
  private siteOfTab = new Map<ID, string>()

  constructor(
    private listFile: string,
    private onChange: () => void
  ) {}

  /** Nothing is downloaded while the hints are off. */
  sync(on: boolean): void {
    if (on === this.on) return
    this.on = on
    clearTimeout(this.nextCheck)
    if (on) void this.load()
  }

  hinted(url: string, settings: HintSettings): boolean {
    return settings.aiHints && isAiListed(this.sites, url) && !settings.aiHintsOff.includes(hostOf(url))
  }

  /** The site to give notice of when the tab has just come to a listed one from somewhere else: not for each page within it. */
  arrivedAt(tab: ID, url: string, settings: HintSettings): string | undefined {
    const site = hostOf(url)
    const cameFromElsewhere = this.siteOfTab.get(tab) !== site
    this.siteOfTab.set(tab, site)
    return cameFromElsewhere && this.hinted(url, settings) && !settings.aiHintsQuiet.includes(site) ? site : undefined
  }

  tabClosed(tab: ID): void {
    this.siteOfTab.delete(tab)
  }

  private async load(): Promise<void> {
    const age = await stat(this.listFile).then((info) => Date.now() - info.mtimeMs, () => Infinity)
    const downloaded = age >= LIST_MAX_AGE && (await download(this.listFile))
    if (age >= LIST_MAX_AGE && !downloaded) console.warn('[ai hints] could not download the site list')
    if (downloaded || !this.sites.size) {
      this.sites = parseAiSiteList(await readFile(this.listFile, 'utf8').catch(() => ''))
      this.onChange()
    }
    if (this.on) this.nextCheck = setTimeout(() => void this.load(), LIST_CHECK_INTERVAL).unref()
  }
}

async function download(file: string): Promise<boolean> {
  const response = await aiSiteList().catch(() => undefined)
  return !!response?.ok && writeFileAtomicAsync(file, await response.text())
}
