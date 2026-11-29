import { useEffect, useMemo, useRef, useState } from 'react'
import type { HistoryDevice, HistoryRow } from '../../../shared/ipc'
import type { AppState } from '../../../shared/types'
import { activeSpace, arc, dispatch, displayHost } from '../api'
import { Favicon, Icon } from '../icons'
import { groupByDay, plainAddress, timeLabel } from './util'

const PAGE = 200
const EVERY_DEVICE = undefined

/** Visits in a row that read the same: reloads, and the steps of a sign-in. */
interface Entry {
  label: string
  newest: HistoryRow
  urls: Set<string>
  visits: number
}

function entriesOf(rows: HistoryRow[]): Entry[] {
  const entries: Entry[] = []
  for (const row of rows) {
    const label = row.title || plainAddress(row.url)
    const last = entries.at(-1)
    if (last && last.label === label && last.newest.device === row.device && displayHost(last.newest.url) === displayHost(row.url)) {
      last.urls.add(row.url)
      last.visits++
    } else entries.push({ label, newest: row, urls: new Set([row.url]), visits: 1 })
  }
  return entries
}

const thisComputer = (device: HistoryDevice) => (device.platform === 'mac' ? 'This Mac' : 'This computer')

export function History({ state, close }: { state: AppState; close: () => void }) {
  const [query, setQuery] = useState('')
  const [scope, setScope] = useState<string | undefined>(EVERY_DEVICE)
  const [devices, setDevices] = useState<HistoryDevice[]>([])
  const [rows, setRows] = useState<HistoryRow[]>([])
  const [more, setMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const request = useRef(0)
  const shown = useRef(0)
  const end = useRef<HTMLDivElement>(null)
  const profileId = activeSpace(state).profileId
  const profile = state.profiles.find((candidate) => candidate.id === profileId)
  const lastSync = state.historySync.state === 'on' ? state.historySync.lastSync : undefined
  const deviceNames = useMemo(() => new Map(devices.map((device) => [device.id, device.name])), [devices])
  const several = devices.length > 1
  const device = several && devices.some((candidate) => candidate.id === scope) ? scope : EVERY_DEVICE
  const appliedSync = useRef(lastSync)
  shown.current = rows.length

  const load = async (from: number, atLeast: number) => {
    const id = ++request.current
    setLoading(true)
    const loaded: HistoryRow[] = []
    let last = PAGE
    while (loaded.length < atLeast && last === PAGE) {
      const page = await arc.history(query, from + loaded.length, device)
      if (id !== request.current) return
      loaded.push(...page)
      last = page.length
    }
    setRows((before) => (from ? [...before, ...loaded] : loaded))
    setMore(last === PAGE)
    setLoading(false)
  }

  useEffect(() => {
    const waitForTyping = setTimeout(() => void load(0, PAGE), 150)
    return () => clearTimeout(waitForTyping)
  }, [query, device, profileId])

  useEffect(() => void arc.historyDevices().then(setDevices), [profileId, lastSync])

  useEffect(() => {
    if (appliedSync.current === lastSync) return
    appliedSync.current = lastSync
    void load(0, Math.max(PAGE, shown.current))
  }, [lastSync])

  useEffect(() => {
    const node = end.current
    if (!node || !more) return
    const atEnd = new IntersectionObserver(([entry]) => entry?.isIntersecting && void load(shown.current, PAGE))
    atEnd.observe(node)
    return () => atEnd.disconnect()
  }, [more, rows.length, query, device])

  const remove = async (entry: Entry) => {
    setRows((before) => before.filter((row) => !entry.urls.has(row.url)))
    await Promise.all([...entry.urls].map((url) => arc.deleteHistory(url)))
    await load(0, Math.max(PAGE, shown.current))
  }

  const open = (url: string) => {
    dispatch({ type: 'open', url, where: 'tab' })
    close()
  }

  const days = useMemo(() => groupByDay(rows, (row) => row.time).map((day) => ({ ...day, entries: entriesOf(day.items) })), [rows])
  const scopeName = device === EVERY_DEVICE ? undefined : device === '' ? 'this computer' : deviceNames.get(device)

  return (
    <>
      <div className="history-head">
        <label className="search-field">
          <Icon name="search" />
          <input className="text-input" placeholder="Search history" value={query} onChange={(event) => setQuery(event.target.value)} autoFocus />
        </label>
        {(several || state.profiles.length > 1) && (
          <div className="history-scope">
            {several && (
              <div className="scope-pills" role="radiogroup" aria-label="Device">
                <button role="radio" aria-checked={device === EVERY_DEVICE} onClick={() => setScope(EVERY_DEVICE)}>
                  All devices
                </button>
                {devices.map((candidate) => (
                  <button key={candidate.id} role="radio" aria-checked={device === candidate.id} title={candidate.name} onClick={() => setScope(candidate.id)}>
                    <Icon name="screen" size={13} />
                    {candidate.id === '' ? thisComputer(candidate) : candidate.name}
                  </button>
                ))}
              </div>
            )}
            <span className="spacer" />
            {state.profiles.length > 1 && <span className="history-profile">{profile?.name ?? 'Current'} profile</span>}
          </div>
        )}
      </div>
      <div className="body history-list">
        {!loading && rows.length === 0 && (
          <div className="empty-state">
            <Icon name="clock" size={22} stroke={1.5} />
            {query ? 'Nothing in history matches.' : scopeName ? `Nothing visited on ${scopeName} yet.` : 'Pages you visit show up here.'}
          </div>
        )}
        {days.map((day) => (
          <section key={day.key}>
            <div className="day-label">{day.label}</div>
            {day.entries.map((entry) => {
              const { url, time, title, favicon } = entry.newest
              const from = entry.newest.device
              return (
                <div
                  key={`${url}-${time}`}
                  className="list-row click history-row"
                  role="link"
                  tabIndex={0}
                  title={url}
                  onClick={() => open(url)}
                  onKeyDown={(event) => event.key === 'Enter' && event.target === event.currentTarget && open(url)}
                >
                  <time>{timeLabel(time)}</time>
                  <Favicon url={url} favicon={favicon} />
                  <span className="t">
                    {entry.label}
                    {title && <small>{displayHost(url)}</small>}
                    {entry.visits > 1 && <small>{entry.visits} visits</small>}
                  </span>
                  {several && device === EVERY_DEVICE && from !== '' && (
                    <button
                      className="device-chip"
                      title={`Show only ${deviceNames.get(from) ?? 'this device'}`}
                      onClick={(event) => {
                        event.stopPropagation()
                        setScope(from)
                      }}
                    >
                      <Icon name="screen" size={12} />
                      <span>{deviceNames.get(from) ?? 'Another computer'}</span>
                    </button>
                  )}
                  <button
                    className="icon-btn hover-x"
                    title="Remove from history"
                    onClick={(event) => {
                      event.stopPropagation()
                      void remove(entry)
                    }}
                  >
                    <Icon name="x" size={14} />
                  </button>
                </div>
              )
            })}
          </section>
        ))}
        {more && <div ref={end} className="history-more" />}
      </div>
    </>
  )
}
