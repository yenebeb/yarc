import { useEffect, useRef, useState } from 'react'
import type { BendEditing, BendEditorTab } from '../../../shared/bend-views'
import { bendSites, type Bend } from '../../../shared/bends'
import type { AppState, OverlayMode, Rect } from '../../../shared/types'
import { activeSpace, arc, cx, dispatch } from '../api'
import { Icon } from '../icons'
import { BendCode } from './BendCode'
import { SpaceChoiceRow } from './BendImport'
import { BendLook } from './BendLook'
import { BendWhen } from './BendWhen'
import { BendZap, ZapPicker } from './BendZap'
import './bends.css'

type EditorMode = Extract<OverlayMode, { kind: 'bend-editor' }>

const TABS: { id: BendEditorTab; label: string }[] = [
  { id: 'look', label: 'Look' },
  { id: 'zap', label: 'Zap' },
  { id: 'code', label: 'Code' },
  { id: 'when', label: 'When' }
]

const FOOT_NOTE: Record<BendEditorTab, string> = {
  look: 'Saved as you go',
  zap: 'Saved as you go',
  code: 'Styles apply as you type. A script runs again when the page reloads.',
  when: 'Saved as you go'
}

export interface BendEdit {
  state: AppState
  bend: Bend
  editing: BendEditing
  change: (changes: Partial<Bend>) => void
  mode: EditorMode
  show: (changes: Partial<EditorMode>) => void
}

/**
 * The Bend as the editor shows it: the user's own changes at once, main's (a zap picked on the page, a file saved by another editor)
 * once none of the editor's own are still on their way.
 */
function useDraft(saved: Bend): [Bend, (changes: Partial<Bend>) => void] {
  const [draft, setDraft] = useState(saved)
  const onTheirWay = useRef(0)
  const latest = useRef(draft)
  latest.current = draft
  useEffect(() => {
    if (onTheirWay.current === 0 && JSON.stringify(saved) !== JSON.stringify(latest.current)) setDraft(saved)
  }, [saved])
  const change = (changes: Partial<Bend>) => {
    const next = { ...latest.current, ...changes }
    latest.current = next
    setDraft(next)
    onTheirWay.current++
    void arc.dispatch({ type: 'bend', op: 'save', bend: next }).finally(() => onTheirWay.current--)
  }
  return [draft, change]
}

function whereItApplies(bend: Bend, state: AppState): string {
  const spaces = bend.when.spaces
  const names = spaces.flatMap((id) => state.spaces.find((space) => space.id === id)?.name ?? [])
  const inSpaces = !spaces.length ? 'All Spaces' : spaces.length === 1 && spaces[0] === state.activeSpaceId ? 'This Space' : names.join(', ') || 'Another Space'
  return `${bend.sites.length > 1 ? `${bend.sites.length} sites` : bendSites(bend)} · ${inSpaces}`
}

function pageInOverlay(state: AppState): Rect {
  const { content, views } = state.layout
  const active = views.find((view) => view.id === activeSpace(state).activeItemId)?.rect ?? views[0]?.rect ?? content
  return { x: active.x - content.x, y: active.y - content.y, width: active.width, height: active.height }
}

export function BendEditor({ state, mode, close }: { state: AppState; mode: EditorMode; close: () => void }) {
  const editing = state.bends?.editing
  if (!editing) return null
  return <Editor key={editing.bend.id} state={state} editing={editing} mode={mode} close={close} />
}

function Editor({ state, editing, mode, close }: { state: AppState; editing: BendEditing; mode: EditorMode; close: () => void }) {
  const [bend, change] = useDraft(editing.bend)
  const panel = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const show = (changes: Partial<EditorMode>) => dispatch({ type: 'overlay', mode: { ...mode, ...changes } })
  const edit: BendEdit = { state, bend, editing, change, mode, show }
  const space = activeSpace(state)

  useEffect(() => {
    const whole = panel.current
    const inside = content.current
    const scrolls = inside?.parentElement
    if (!whole || !inside || !scrolls) return
    // The overlay is only as tall as the panel last said it wanted to be, so ask for what the content needs, not what it was given.
    const heightOf = (element: HTMLElement) => element.getBoundingClientRect().height
    const report = () => dispatch({ type: 'bend', op: 'editorSize', height: Math.ceil(heightOf(whole) - heightOf(scrolls) + heightOf(inside)) + 1 })
    const observer = new ResizeObserver(report)
    observer.observe(whole)
    observer.observe(inside)
    return () => observer.disconnect()
  }, [])

  const holdOriginal = (show: boolean) => () => dispatch({ type: 'bend', op: 'original', show })
  return (
    <div className={cx('bend-layer', mode.picking && 'picking')}>
      {mode.picking && <ZapPicker edit={edit} page={pageInOverlay(state)} />}
      <div ref={panel} className={cx('bend-panel', mode.tab === 'code' && 'wide')} role="dialog" aria-label={`Bend: ${bend.name}`}>
        <div className="bend-head">
          <span className="bend-mark">
            <Icon name="bend" />
          </span>
          <div className="bend-head-text">
            <input className="bend-name" aria-label="Name" value={bend.name} spellCheck={false} onChange={(event) => change({ name: event.target.value })} />
            <span className="bend-sub">{whereItApplies(bend, state)}</span>
          </div>
          <button className="icon-btn" title="Hold to see the original page" onMouseDown={holdOriginal(true)} onMouseUp={holdOriginal(false)} onMouseLeave={holdOriginal(false)}>
            <Icon name="eye" />
          </button>
          <button className="icon-btn" title="More" onClick={() => dispatch({ type: 'bend', op: 'menu', id: bend.id })}>
            <Icon name="more" />
          </button>
        </div>
        {editing.fresh && state.spaces.length > 1 && (
          <div className="bend-fresh">
            <SpaceChoiceRow
              label="Use it in"
              spaceName={space.name}
              first="this"
              choice={bend.when.spaces.length ? 'this' : 'all'}
              onChange={(choice) => change({ when: { ...bend.when, spaces: choice === 'all' ? [] : [space.id] } })}
            />
          </div>
        )}
        <div className="bend-tabs">
          <div className="bend-seg" role="tablist">
            {TABS.map((tab) => (
              <button key={tab.id} role="tab" aria-selected={mode.tab === tab.id} className={cx(mode.tab === tab.id && 'on')} onClick={() => show({ tab: tab.id, picking: false, repick: undefined })}>
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        <div className="bend-body">
          <div className="bend-body-content" ref={content}>
            {mode.tab === 'look' && <BendLook edit={edit} />}
            {mode.tab === 'zap' && <BendZap edit={edit} />}
            {mode.tab === 'code' && <BendCode edit={edit} />}
            {mode.tab === 'when' && <BendWhen edit={edit} />}
          </div>
        </div>
        <div className="bend-foot">
          <span className="bend-sub">{FOOT_NOTE[mode.tab]}</span>
          {mode.tab === 'look' && Object.keys(bend.look).length > 0 && (
            <button className="btn" onClick={() => change({ look: {} })}>
              Reset look
            </button>
          )}
          {mode.tab === 'code' && (
            <button className="btn" onClick={() => dispatch({ type: 'reload' })}>
              Reload
            </button>
          )}
          <button className="btn primary" onClick={close}>
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
