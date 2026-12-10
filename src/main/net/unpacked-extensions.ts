import { readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { writeFileAtomic } from '../core/atomic-file.ts'

/** electron-chrome-web-store updates such an extension in place and then deletes the folder it was loaded from. */
const WEB_STORE_UPDATE_URL = 'https://clients2.google.com/service/update2/crx'

/** The folders of a profile's unpacked extensions, loaded from where they are, as Chrome does. */
export class UnpackedFolders {
  private file: string
  private all: string[]

  constructor(file: string) {
    this.file = file
    try {
      const saved: unknown = JSON.parse(readFileSync(file, 'utf8'))
      this.all = Array.isArray(saved) ? saved.filter((folder) => typeof folder === 'string') : []
    } catch {
      this.all = []
    }
  }

  list(): readonly string[] {
    return this.all
  }

  has(folder: string): boolean {
    return this.all.includes(resolve(folder))
  }

  /** Throws when the record can't be saved, and then changes nothing. */
  add(folder: string): void {
    if (!this.has(folder)) this.save([...this.all, resolve(folder)])
  }

  /** Throws when the record can't be saved, and then changes nothing. */
  forget(folder: string): void {
    if (this.has(folder)) this.save(this.all.filter((kept) => kept !== resolve(folder)))
  }

  private save(folders: string[]): void {
    writeFileAtomic(this.file, JSON.stringify(folders))
    this.all = folders
  }
}

/** Why the folder can't be loaded as an unpacked extension, in words for the user; undefined when it can. */
export async function unpackedProblem(folder: string): Promise<string | undefined> {
  let manifest: { update_url?: unknown }
  try {
    manifest = JSON.parse(await readFile(join(folder, 'manifest.json'), 'utf8')) as { update_url?: unknown }
  } catch (err) {
    return (err as NodeJS.ErrnoException).code === 'ENOENT' ? 'the folder has no manifest.json' : 'its manifest.json isn’t valid JSON'
  }
  if (manifest.update_url === WEB_STORE_UPDATE_URL) return 'it comes from the Chrome Web Store, so install it from there'
  return undefined
}
