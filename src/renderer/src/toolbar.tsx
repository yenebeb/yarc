import type { CSSProperties } from 'react'
import type { AppState } from '../../shared/types'
import { activeSpace, arc, cx, dispatch, displayHost, withShortcut } from './api'
import { ExtensionBar } from './ExtensionBar'
import { Icon } from './icons'
import { findTab } from './sidebar-tree'

const ADDRESS_MAX_WIDTH = 520
const ADDRESS_ROOM_BESIDE = 140

function currentPage(state: AppState) {
  const space = activeSpace(state)
  const activeId = space.activeItemId
  return { space, live: state.peek ?? (activeId ? state.live[activeId] : undefined) }
}

/** Windows, Linux: the strip Windows' buttons sit in, holding what the Mac's sidebar has at its top. */
export function Toolbar({ state }: { state: AppState }) {
  const { content } = state.layout
  const pinnedLeft = state.settings.sidebarVisible && !state.settings.sidebarRight
  const width = Math.min(ADDRESS_MAX_WIDTH, content.width - 2 * ADDRESS_ROOM_BESIDE)
  return (
    <div className="toolbar" style={sidebarColumn(state)}>
      <div className="toolbar-lead" style={pinnedLeft ? { width: content.x } : undefined}>
        <MenuButton />
        <SidebarToggle />
        {pinnedLeft ? null : <NavButtons state={state} />}
      </div>
      {pinnedLeft ? <NavButtons state={state} /> : null}
      <AddressField state={state} style={{ left: content.x + content.width / 2, width }} />
    </div>
  )
}

/** Where the pinned sidebar is, so a sea space's frost covers its column from the top of the window (styles.css). */
function sidebarColumn(state: AppState): CSSProperties | undefined {
  const { sidebarVisible, sidebarRight } = state.settings
  const { content } = state.layout
  if (!sidebarVisible) return undefined
  const [start, end] = sidebarRight ? [`${content.x + content.width}px`, '100%'] : ['0px', `${content.x}px`]
  return { '--sidebar-column-start': start, '--sidebar-column-end': end } as CSSProperties
}

export function SidebarToggle() {
  return (
    <button className="icon-btn sidebar-toggle" title={withShortcut('Toggle sidebar', 'toggleSidebar')} onClick={() => dispatch({ type: 'toggleSidebar' })}>
      <Icon name="sidebar" />
    </button>
  )
}

function MenuButton() {
  return (
    <button
      className="icon-btn"
      title="Menu"
      onClick={(event) => {
        const rect = event.currentTarget.getBoundingClientRect()
        dispatch({ type: 'appMenu', x: rect.left, y: rect.bottom + 4 })
      }}
    >
      <Icon name="menu" />
    </button>
  )
}

export function NavButtons({ state }: { state: AppState }) {
  const { space, live } = currentPage(state)
  return (
    <span className="nav-buttons">
      <button className="icon-btn" disabled={!live?.canGoBack} onClick={() => dispatch({ type: 'back' })} title="Back">
        <Icon name="back" />
      </button>
      <button className="icon-btn" disabled={!live?.canGoForward} onClick={() => dispatch({ type: 'forward' })} title="Forward">
        <Icon name="forward" />
      </button>
      <button
        className="icon-btn"
        disabled={!live}
        onClick={(event) => dispatch(live?.loading ? { type: 'stop' } : { type: 'reload', hard: event.shiftKey })}
        title={live?.loading ? 'Stop' : 'Reload'}
      >
        <Icon name={live?.loading ? 'x' : 'reload'} />
      </button>
      <button className="icon-btn" disabled={!space.activeItemId} onClick={() => dispatch({ type: 'showStart' })} title={withShortcut('Start Page', 'showStart')}>
        <Icon name="home" />
      </button>
    </span>
  )
}

export function AddressField({ state, style }: { state: AppState; style?: React.CSSProperties }) {
  const { space, live } = currentPage(state)
  const activeItem = space.activeItemId ? findTab(state, space, space.activeItemId) : undefined
  const url = live?.url ?? activeItem?.url ?? ''
  return (
    <div className="urlbar" style={style} onClick={() => void arc.dispatch({ type: 'command', id: 'editUrl' })} title={url}>
      <Icon name={!url ? 'search' : url.startsWith('https:') ? 'lock' : 'globe'} size={13} />
      <span className={cx('host', !url && 'placeholder')}>{url ? displayHost(url) : 'Search or Enter URL…'}</span>
      {live && state.adblockOn && /^https?:/.test(live.url) ? (
        <button
          className={cx('icon-btn shield', !live.shielded && 'off')}
          title={live.shielded ? `${live.blocked} ads & trackers blocked` : 'Ads allowed on this site'}
          onClick={(event) => {
            event.stopPropagation()
            const { x, y, width, height } = event.currentTarget.getBoundingClientRect()
            dispatch({ type: 'adblockPopover', anchor: { x, y, width, height } })
          }}
        >
          <Icon name="shield" size={14} />
          {live.shielded && live.blocked > 0 ? <span className="count">{live.blocked > 99 ? '99+' : live.blocked}</span> : null}
        </button>
      ) : null}
      {live && /^https?:/.test(live.url) ? (
        <button
          className={cx('icon-btn bend-button', live.bends > 0 && 'on')}
          title={live.bends ? `Bends on this site: ${live.bends} on${live.bendsAttention ? ', and one needs a look' : ''}` : 'Bend this site'}
          onClick={(event) => {
            event.stopPropagation()
            const { x, y, width, height } = event.currentTarget.getBoundingClientRect()
            dispatch({ type: 'bend', op: 'popover', anchor: { x, y, width, height } })
          }}
        >
          <Icon name="bend" size={14} />
          {live.bendsAttention ? <span className="bend-dot" /> : null}
        </button>
      ) : null}
      <span className="extension-bar" onClick={(event) => event.stopPropagation()}>
        <ExtensionBar state={state} profileId={space.profileId} tab={live?.wcId} />
      </span>
    </div>
  )
}
