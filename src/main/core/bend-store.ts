// The Bends library on disk: a folder per Bend holding ordinary files, so another editor can change them in place (docs/bends.md section 2).
import { createHash } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, rmSync, watch, type FSWatcher } from 'node:fs'
import { join } from 'node:path'
import { LARGEST_CODE, validBend, type Bend } from '../../shared/bends.ts'
import { writeFileAtomic } from './atomic-file.ts'

const BEND = 'bend.json'
const STYLE = 'style.css'
const SCRIPT = 'script.js'
const VERSIONS = 'versions'
const LOCAL = 'local.json'
const KEPT_VERSIONS = 20
const SETTLE_MS = 150

/** What stays on this computer: never in a Bend's own file, a shared file or the sync. */
export interface LocalBends {
  /** Bend id → the fingerprint of the script the user turned on here and of where it may run. Anything else is off again. */
  scripts: Record<string, string>
  /** Bend id → selector → when it was first found missing. */
  lost: Record<string, Record<string, number>>
  /** Bend id → loads in a row its script failed on. */
  failures: Record<string, number>
}

/** What turning a script on agrees to: this code, on these sites, under these conditions. A change to any of it made anywhere else needs a new yes. */
export function scriptApproval(bend: Pick<Bend, 'script' | 'sites' | 'when'>): string {
  const agreed = [bend.script?.code, bend.script?.runAt, bend.sites, bend.when.spaces, bend.when.appearance, bend.when.frames, bend.when.incognito]
  return createHash('sha256').update(JSON.stringify(agreed)).digest('hex')
}

const readText = (file: string): string | undefined => {
  try {
    return readFileSync(file, 'utf8')
  } catch {
    return undefined
  }
}

const readJson = (file: string): unknown => {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return undefined
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)

export class BendStore {
  private readonly dir: string
  private watchers = new Map<string, FSWatcher>()
  /** What each Bend's styles and script files held when YARC last wrote them or took them from there. */
  private readonly seen = new Map<string, { css: string; code: string }>()

  constructor(dir: string) {
    this.dir = dir
  }

  folder(id: string): string {
    return join(this.dir, id)
  }

  file(id: string, part: 'style' | 'script'): string {
    return join(this.folder(id), part === 'style' ? STYLE : SCRIPT)
  }

  /** Makes the file "Open in Your Editor" opens, when the Bend has no styles or script yet. */
  ensureFile(id: string, part: 'style' | 'script'): string {
    const file = this.file(id, part)
    if (readText(file) === undefined) writeFileAtomic(file, '')
    return file
  }

  load(): Bend[] {
    let ids: string[] = []
    try {
      ids = readdirSync(this.dir, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name)
    } catch {}
    return ids.flatMap((id) => this.read(id) ?? [])
  }

  /** The Bend as its files say now; undefined when its folder holds none, or holds styles or a script too large to be one: those files are left as they are, never cut down. */
  read(id: string): Bend | undefined {
    const stored = readJson(join(this.folder(id), BEND))
    if (!isRecord(stored)) return undefined
    const code = readText(this.file(id, 'script'))
    const css = readText(this.file(id, 'style')) ?? ''
    if (css.length > LARGEST_CODE || (code?.length ?? 0) > LARGEST_CODE) return undefined
    const script = code?.trim() ? { ...(isRecord(stored.script) ? stored.script : {}), code } : undefined
    return validBend({ ...stored, id, css, script })
  }

  save(bend: Bend): void {
    const folder = this.folder(bend.id)
    mkdirSync(folder, { recursive: true, mode: 0o700 })
    const { css, script, ...rest } = bend
    writeFileAtomic(join(folder, BEND), JSON.stringify({ ...rest, ...(script ? { script: { runAt: script.runAt, on: script.on } } : {}) }, null, 2))
    if (readText(join(folder, STYLE)) !== css) writeFileAtomic(join(folder, STYLE), css)
    if (script) {
      if (readText(join(folder, SCRIPT)) !== script.code) writeFileAtomic(join(folder, SCRIPT), script.code)
    } else rmSync(join(folder, SCRIPT), { force: true })
    this.seen.set(bend.id, { css, code: script?.code ?? '' })
  }

  /**
   * The styles and the script as another program left them, each only if it differs from what YARC last wrote or took from there:
   * what YARC itself hasn't written yet is not what that program meant to replace. Undefined for files too large to be a Bend's.
   */
  changedOutside(id: string): { css: string | undefined; code: string | undefined } | undefined {
    const css = readText(this.file(id, 'style')) ?? ''
    const code = readText(this.file(id, 'script')) ?? ''
    if (css.length > LARGEST_CODE || code.length > LARGEST_CODE) return undefined
    const before = this.seen.get(id)
    this.seen.set(id, { css, code })
    return { css: css === before?.css ? undefined : css, code: code === before?.code ? undefined : code }
  }

  remove(id: string): void {
    this.unwatch(id)
    this.seen.delete(id)
    rmSync(this.folder(id), { recursive: true, force: true })
  }

  /** Keeps `bend` as a version unless the newest one already says the same; the oldest go past twenty. */
  keepVersion(bend: Bend, now = Date.now()): void {
    const folder = join(this.folder(bend.id), VERSIONS)
    const times = this.versions(bend.id)
    const content = JSON.stringify(bend)
    if (times.length && readText(join(folder, `${times[0]}.json`)) === content) return
    mkdirSync(folder, { recursive: true, mode: 0o700 })
    writeFileAtomic(join(folder, `${now}.json`), content)
    for (const old of times.slice(KEPT_VERSIONS - 1)) rmSync(join(folder, `${old}.json`), { force: true })
  }

  /** When each kept version was saved, newest first. */
  versions(id: string): number[] {
    try {
      return readdirSync(join(this.folder(id), VERSIONS))
        .flatMap((name) => (/^\d+\.json$/.test(name) ? [Number(name.slice(0, -5))] : []))
        .sort((one, other) => other - one)
    } catch {
      return []
    }
  }

  version(id: string, time: number): Bend | undefined {
    const kept = readJson(join(this.folder(id), VERSIONS, `${Math.floor(Number(time))}.json`))
    return validBend(isRecord(kept) ? { ...kept, id } : undefined)
  }

  local(): LocalBends {
    const stored = readJson(join(this.dir, LOCAL))
    const part = <T>(name: keyof LocalBends): Record<string, T> => (isRecord(stored) && isRecord(stored[name]) ? (stored[name] as Record<string, T>) : {})
    return { scripts: part('scripts'), lost: part('lost'), failures: part('failures') }
  }

  saveLocal(local: LocalBends): void {
    mkdirSync(this.dir, { recursive: true, mode: 0o700 })
    writeFileAtomic(join(this.dir, LOCAL), JSON.stringify(local))
  }

  /** Calls `changed` after another program saves the Bend's styles or script. Editors save in several steps, so it waits for them to finish. */
  watch(id: string, changed: () => void): void {
    if (this.watchers.has(id)) return
    let settle: NodeJS.Timeout | undefined
    try {
      const watcher = watch(this.folder(id), (_event, name) => {
        if (name !== STYLE && name !== SCRIPT) return
        clearTimeout(settle)
        settle = setTimeout(changed, SETTLE_MS)
      })
      watcher.on('error', () => this.unwatch(id))
      this.watchers.set(id, watcher)
    } catch {}
  }

  unwatch(id: string): void {
    this.watchers.get(id)?.close()
    this.watchers.delete(id)
  }
}
