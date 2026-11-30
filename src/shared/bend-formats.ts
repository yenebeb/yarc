// Bends as files (docs/bends.md section 6): the .bend file people share, and the formats other tools use, so nothing made here is stuck here.
import { bendSites, cleanSite, EVERY_SITE, lookCss, MOST_ZAPS, validBend, validSelector, zapCss, type Bend, type RunAt } from './bends.ts'

export const FILE_KINDS = { bend: '.bend', 'user.css': '.user.css', 'user.js': '.user.js', rules: '.txt' } as const
export type FileKind = keyof typeof FILE_KINDS

const MAX_BENDS_FROM_RULES = 50
/** Extended syntax of hiding rules that isn't a CSS selector. */
const NOT_CSS = /:(has-text|contains|xpath|matches-css|matches-path|upward|remove|style|watch-attr|min-text-length|others)\(|^\+js\(/
const RUN_AT_NAMES: Record<RunAt, string> = { start: 'document-start', ready: 'document-end', idle: 'document-idle' }

/** What a shared file carries: never the Spaces, this computer's switches, where it came from, or hosts its styles may load from. */
export function bendToFile(bend: Bend): string {
  const { id, name, by, sites, look, zaps, css, script } = bend
  const when = { appearance: bend.when.appearance, frames: bend.when.frames }
  return `${JSON.stringify({ bend: 1, id, name, by, sites, when, look, zaps, css, ...(script ? { script } : {}) }, null, 2)}\n`
}

/** The Bend a file holds, as a new one: its own id, on, for every Space, loading nothing from other sites. */
export function bendFromFile(text: string, id: string): Bend | undefined {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return undefined
  }
  const read = validBend(raw && typeof raw === 'object' ? { ...raw, id } : undefined)
  return read && { ...read, on: true, when: { ...read.when, spaces: [], incognito: false }, from: undefined, network: [], order: 0 }
}

/** A header line's value. Only blanks, comment marks and a byte order mark may stand before the `@`, all on its own line. */
const metadata = (text: string, key: string): string[] => [...text.matchAll(new RegExp(`^[ \\t/*\\uFEFF]*@${key}[ \\t]+(.+?)[ \\t]*$`, 'gm'))].map((match) => match[1].trim())

function shared(id: string, name: string, by: string, sites: string[], parts: Partial<Bend>): Bend | undefined {
  return validBend({ bend: 1, id, name, by, on: true, sites: sites.length ? sites : [EVERY_SITE], network: [], ...parts })
}

/** "https://www.example.com/a/" and "*://*.example.com/a/*" → "example.com/a". */
function siteOfPattern(pattern: string): string {
  const site = cleanSite(pattern.replace(/^\*:\/\//, 'https://').replace(/^(https?:\/\/)?\*\./, '$1').replace(/\/?\*+$/, ''))
  return /^[a-z0-9.-]+(:\d+)?(\/.*)?$/.test(site) ? site : ''
}

const docBlock = (sites: readonly string[]): string =>
  sites.map((site) => (site.includes('/') ? `url-prefix("https://${site}")` : `domain("${site}")`)).join(', ')

/** A user style, as Stylus and others read it: the zaps, font and letter case, then the Bend's own styles. Colours are a filter and stay behind. */
export function toUserCss(bend: Bend): string {
  const css = [zapCss(bend.zaps), lookCss({ font: bend.look.font, case: bend.look.case }), bend.css].filter((part) => part.trim()).join('\n')
  const everywhere = bend.sites.includes(EVERY_SITE) || !bend.sites.length
  const body = everywhere ? css : `@-moz-document ${docBlock(bend.sites)} {\n${css}\n}`
  const header = ['/* ==UserStyle==', `@name        ${bend.name}`, '@namespace   yarc', '@version     1.0.0', ...(bend.by ? [`@author      ${bend.by}`] : []), '==/UserStyle== */']
  return `${header.join('\n')}\n\n${body}\n`
}

/** The end of the block that opens at `open`, minding strings and comments. */
function blockEnd(css: string, open: number): number {
  let depth = 0
  for (let at = open; at < css.length; at++) {
    if (css.startsWith('/*', at)) at = Math.max(at, css.indexOf('*/', at + 2) + 1 || css.length)
    else if (css[at] === '"' || css[at] === "'") {
      const quote = css[at]
      for (at++; at < css.length && css[at] !== quote; at++) if (css[at] === '\\') at++
    } else if (css[at] === '{') depth++
    else if (css[at] === '}' && --depth === 0) return at
  }
  return css.length
}

const DOCUMENT_CONDITION = /(domain|url-prefix|url)\(\s*["']?([^"')]+)["']?\s*\)/g

/** The sites a `@-moz-document` block is for; undefined when it has a condition a Bend's sites can't say, such as `regexp()`. */
function sitesOfBlock(conditions: string): string[] | undefined {
  const unread = conditions.replace(DOCUMENT_CONDITION, '').replace(/[\s,]/g, '')
  const sites = [...conditions.matchAll(DOCUMENT_CONDITION)].map(([, kind, target]) => (kind === 'domain' ? cleanSite(target) : siteOfPattern(target)))
  return unread || !sites.length || sites.some((site) => !site) ? undefined : [...new Set(sites)]
}

/**
 * One Bend per run of the style with the same sites, in the style's order so later rules still win; styles outside every block are
 * for every site. A block whose condition can't be kept is left out, never widened.
 */
export function fromUserCss(text: string, newId: () => string, fallbackName: string): Bend[] {
  const chunks: { sites: string[]; bodies: string[] }[] = []
  const add = (sites: string[], body: string) => {
    if (!body.trim()) return
    const last = chunks[chunks.length - 1]
    if (last?.sites.join() === sites.join()) last.bodies.push(body.trim())
    else chunks.push({ sites, bodies: [body.trim()] })
  }
  const addOutside = (body: string) => add([EVERY_SITE], body.replace(/\/\*\s*==UserStyle==[\s\S]*?==\/UserStyle==\s*\*\//, ''))
  let at = 0
  for (const match of text.matchAll(/@-moz-document\s+([^{]+)\{/g)) {
    if (match.index < at) continue
    const open = match.index + match[0].length - 1
    const close = blockEnd(text, open)
    const sites = sitesOfBlock(match[1])
    addOutside(text.slice(at, match.index))
    if (sites) add(sites, text.slice(open + 1, close))
    at = close + 1
  }
  addOutside(text.slice(at))
  const name = metadata(text, 'name')[0] ?? fallbackName
  const by = metadata(text, 'author')[0] ?? ''
  return chunks.flatMap(({ sites, bodies }) => shared(newId(), chunks.length > 1 ? `${name} (${bendSites({ sites })})` : name, by, sites, { css: bodies.join('\n\n') }) ?? [])
}

/** A userscript, as Tampermonkey and others read it. It runs here without their `GM_` functions: a Bend's script gets the page and nothing more. */
export function toUserJs(bend: Bend): string {
  const matches = bend.sites.includes(EVERY_SITE) || !bend.sites.length ? ['*://*/*'] : bend.sites.flatMap((site) => (site.includes('/') ? [`*://${site}/*`] : [`*://${site}/*`, `*://*.${site}/*`]))
  const header = ['// ==UserScript==', `// @name        ${bend.name}`, '// @namespace   yarc', ...(bend.by ? [`// @author      ${bend.by}`] : []), ...matches.map((match) => `// @match       ${match}`), `// @run-at      ${RUN_AT_NAMES[bend.script?.runAt ?? 'ready']}`, '// ==/UserScript==']
  return `${header.join('\n')}\n\n${bend.script?.code ?? ''}\n`
}

const EVERY_PAGE = /^(\*|<all_urls>|(\*|https?|http\*):\/\/\*\/\*)$/

/** '' for a pattern a Bend's sites can't say: a regular expression, or a wildcard anywhere but before the host and at the end. */
const siteOfMatch = (pattern: string): string => (EVERY_PAGE.test(pattern) ? EVERY_SITE : siteOfPattern(pattern).replace(/^.*\*.*$/, ''))

// Undefined for a script a Bend can't keep to its own pages: one with a pattern that isn't a site, or with pages it must stay off
// (`@exclude`, `@exclude-match`). Only a script that names no page, or all of them, is for every site.
export function fromUserJs(text: string, id: string, fallbackName: string): Bend | undefined {
  const sites = [...metadata(text, 'match'), ...metadata(text, 'include')].map(siteOfMatch)
  if (sites.includes('') || metadata(text, 'exclude').length || metadata(text, 'exclude-match').length) return undefined
  const named = metadata(text, 'run-at')[0]
  const runAt = (Object.keys(RUN_AT_NAMES) as RunAt[]).find((when) => RUN_AT_NAMES[when] === named) ?? 'ready'
  return shared(id, metadata(text, 'name')[0] ?? fallbackName, metadata(text, 'author')[0] ?? '', [...new Set(sites)], { script: { code: text, runAt, on: true } })
}

/** Hiding rules, as ad blockers read them: one `site##selector` per zap and site. A rule has no path, so a site with one gives its host. */
export function toHidingRules(bend: Bend): string {
  const hosts = bend.sites.includes(EVERY_SITE) || !bend.sites.length ? [''] : [...new Set(bend.sites.map((site) => site.split('/')[0]))]
  return `! ${bend.name}\n${bend.zaps.flatMap((zap) => hosts.map((host) => `${host}##${zap.selector}`)).join('\n')}\n`
}

/**
 * One Bend per site the rules name, and one for every site from the rules that name none. `skipped`: rules a Bend can't keep
 * (not a plain CSS selector, or with a site it must leave out, written `~site`), and what is past the limits.
 */
export function fromHidingRules(text: string, newId: () => string): { bends: Bend[]; skipped: number } {
  const bySite = new Map<string, Set<string>>()
  let skipped = 0
  for (const line of text.split(/\r?\n/).map((raw) => raw.trim())) {
    if (!line || line.startsWith('!') || line.startsWith('[')) continue
    const split = line.indexOf('##')
    const selector = split < 0 ? undefined : validSelector(line.slice(split + 2))
    const named = split < 0 ? [] : line.slice(0, split).split(',').map((site) => site.trim()).filter(Boolean)
    if (!selector || NOT_CSS.test(selector) || named.some((site) => site.startsWith('~'))) {
      skipped++
      continue
    }
    for (const site of named.length ? named.map(cleanSite) : [EVERY_SITE]) {
      const selectors = bySite.get(site) ?? new Set<string>()
      const room = selectors.has(selector) || (selectors.size < MOST_ZAPS && (bySite.has(site) || bySite.size < MAX_BENDS_FROM_RULES))
      if (!room) skipped++
      else bySite.set(site, selectors.add(selector))
    }
  }
  const bends = [...bySite].flatMap(([site, selectors]) => shared(newId(), site === EVERY_SITE ? 'Hidden on every site' : site, '', [site], { zaps: [...selectors].map((selector) => ({ selector, mode: 'hide' })) }) ?? [])
  return { bends, skipped }
}

/** Which format a file holds, by its name. */
export function fileKind(name: string): FileKind | undefined {
  const lower = name.toLowerCase()
  if (lower.endsWith('.bend') || lower.endsWith('.bend.json')) return 'bend'
  if (lower.endsWith('.css')) return 'user.css'
  if (lower.endsWith('.js')) return 'user.js'
  return lower.endsWith('.txt') ? 'rules' : undefined
}
