// Every request a feature makes that isn't a page's own: what goes out, to whom, with whose cookies. Updates and sync have their own folders.
import { net, type Session } from 'electron'
import { sseReader } from '../../shared/assistant'
import type { Settings } from '../../shared/types'

/** `incognito`: asked through its in-memory session, never the default one. */
export async function searchSuggestions(engine: Settings['searchEngine'], query: string, incognito?: Session): Promise<string[]> {
  const asked = encodeURIComponent(query)
  const endpoint =
    engine === 'duckduckgo'
      ? `https://duckduckgo.com/ac/?type=list&q=${asked}`
      : engine === 'bing'
        ? `https://api.bing.com/osjson.aspx?query=${asked}`
        : `https://suggestqueries.google.com/complete/search?client=chrome&q=${asked}`
  try {
    const res = await (incognito ?? net).fetch(endpoint, { signal: AbortSignal.timeout(1500) })
    const data = (await res.json()) as [string, string[]]
    return (data[1] ?? []).filter((suggestion) => suggestion.toLowerCase() !== query.toLowerCase()).slice(0, 5)
  } catch {
    return []
  }
}

/** A live folder's source, with the space's profile session: its cookies, nothing of YARC's. */
export function liveSource(session: Session, url: string, accept: string, timeoutMs: number): Promise<Response> {
  return session.fetch(url, { headers: { Accept: accept }, credentials: 'include', signal: AbortSignal.timeout(timeoutMs) })
}

/** With the page's session, so images behind a login work. */
export function imageOnPage(session: Session, url: string, pageUrl: string): Promise<Response> {
  return session.fetch(url, { headers: { Referer: pageUrl } })
}

/** The assistant's model, with the user's own key; no cookies and no session. `url` comes from modelEndpoint (shared/assistant.ts), and no redirect is followed: it could carry the key and the conversation elsewhere. Each server-sent event's JSON goes to `onEvent`. */
export async function streamModel(url: string, headers: Record<string, string>, body: object, signal: AbortSignal, onEvent: (event: unknown) => void): Promise<void> {
  const res = await net.fetch(url, { method: 'POST', headers: { ...headers, accept: 'text/event-stream' }, body: JSON.stringify(body), signal, credentials: 'omit', redirect: 'error' })
  if (!res.ok || !res.body) {
    const text = await res.text()
    let message = text.slice(0, 300)
    try {
      const error = JSON.parse(text).error
      message = String(error?.message ?? error ?? message)
    } catch {}
    throw new Error(`The model’s server answered ${res.status}: ${message}`)
  }
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  const read = sseReader()
  try {
    for (;;) {
      const { done, value } = await reader.read()
      read(decoder.decode(value, { stream: !done }), done).forEach(onEvent)
      if (done) return
    }
  } catch (err) {
    await reader.cancel().catch(() => {})
    throw err
  }
}
