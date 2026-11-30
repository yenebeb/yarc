// A shared Bend's styles can't load from other sites, so they can't report what the user sees (docs/bends.md section 6).

const NOTHING = 'data:,'
const NAME_CHARACTER = /[\w\u0080-￿-]/
const HEX_DIGIT = /[0-9a-f]/i
const SPACE = /\s/

interface Read {
  value: string
  end: number
}

/** A CSS escape is a backslash and up to six hex digits (then one space), or a backslash and any other character. */
function readEscape(css: string, at: number): Read {
  let end = at + 1
  while (end < css.length && end - at <= 6 && HEX_DIGIT.test(css[end])) end++
  if (end === at + 1) return { value: css[end] ?? '', end: Math.min(css.length, end + 1) }
  const value = String.fromCodePoint(Math.min(0x10ffff, parseInt(css.slice(at + 1, end), 16)) || 0xfffd)
  return { value, end: SPACE.test(css[end] ?? '') ? end + 1 : end }
}

function readName(css: string, at: number): Read {
  let value = ''
  let end = at
  while (end < css.length) {
    if (css[end] === '\\') {
      const escape = readEscape(css, end)
      value += escape.value
      end = escape.end
    } else if (NAME_CHARACTER.test(css[end])) value += css[end++]
    else break
  }
  return { value: value.toLowerCase(), end }
}

/** `end` is past the closing quote, or at the line break that ends an unclosed string. */
function readString(css: string, at: number): Read {
  const quote = css[at]
  let value = ''
  let end = at + 1
  while (end < css.length && css[end] !== quote && css[end] !== '\n') {
    if (css[end] === '\\') {
      const escape = readEscape(css, end)
      value += escape.value
      end = escape.end
    } else value += css[end++]
  }
  return { value, end: css[end] === quote ? end + 1 : end }
}

function readUnquoted(css: string, at: number): Read {
  let value = ''
  let end = at
  while (end < css.length && css[end] !== ')') {
    if (css[end] === '\\') {
      const escape = readEscape(css, end)
      value += escape.value
      end = escape.end
    } else value += css[end++]
  }
  return { value, end }
}

const skipSpace = (css: string, at: number): number => {
  let end = at
  while (end < css.length && SPACE.test(css[end])) end++
  return end
}

/** The other site `target` loads from: undefined for the page's own site, a data: URL or a `#fragment`; '' when it can't be told. */
export function remoteHost(target: string): string | undefined {
  // Browsers drop tabs and line breaks from a URL, cut control characters and spaces off its ends, and read a backslash as a slash.
  const address = target.replace(/[\t\n\r]/g, '').replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, '').replace(/\\/g, '/')
  if (/^data:/i.test(address) || address.startsWith('#')) return undefined
  const absolute = address.startsWith('//') ? `https:${address}` : /^[a-z][a-z0-9+.-]*:/i.test(address) ? address : undefined
  if (!absolute) return undefined
  return URL.parse(absolute)?.hostname.toLowerCase() ?? ''
}

const allowed = (host: string, hosts: readonly string[]): boolean => !!host && hosts.some((known) => host === known || host.endsWith(`.${known}`))

/** `css` with every `url()`, `@import` and URL string that loads from a host outside `hosts` pointed at nothing. `removed`: those hosts. */
export function withoutNetwork(styles: string, hosts: readonly string[]): { css: string; removed: string[] } {
  // As a browser reads a stylesheet: every kind of line break is a line feed, which is also what ends an unclosed string.
  const css = styles.replace(/\r\n?|\f/g, '\n')
  const removed = new Set<string>()
  const blocked = (target: string): boolean => {
    const host = remoteHost(target)
    if (host === undefined || allowed(host, hosts)) return false
    removed.add(host || 'an unknown address')
    return true
  }
  let out = ''
  let at = 0
  let depth = 0
  let importing = false
  while (at < css.length) {
    const character = css[at]
    if (css.startsWith('/*', at)) {
      const close = css.indexOf('*/', at + 2)
      const end = close < 0 ? css.length : close + 2
      out += css.slice(at, end)
      at = end
    } else if (character === '"' || character === "'") {
      const string = readString(css, at)
      out += (depth > 0 || importing) && blocked(string.value) ? `"${NOTHING}"` : css.slice(at, string.end)
      at = string.end
    } else if (character === '@') {
      const name = readName(css, at + 1)
      importing = name.value === 'import'
      out += css.slice(at, name.end)
      at = name.end
    } else if (character === '\\' || NAME_CHARACTER.test(character)) {
      const name = readName(css, at)
      if (css[name.end] !== '(') {
        out += css.slice(at, name.end)
        at = name.end
      } else if (name.value !== 'url') {
        depth++
        out += css.slice(at, name.end + 1)
        at = name.end + 1
      } else {
        const start = skipSpace(css, name.end + 1)
        const quoted = css[start] === '"' || css[start] === "'"
        const target = quoted ? readString(css, start) : readUnquoted(css, start)
        const close = css.indexOf(')', target.end)
        const end = close < 0 ? css.length : close + 1
        out += blocked(target.value) ? `url(${NOTHING})` : css.slice(at, end)
        at = end
      }
    } else {
      if (character === '(') depth++
      if (character === ')') depth = Math.max(0, depth - 1)
      if ((character === ';' && depth === 0) || character === '{' || character === '}') importing = false
      out += character
      at++
    }
  }
  return { css: out, removed: [...removed].sort() }
}
