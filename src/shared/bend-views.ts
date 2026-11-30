// What the Bends screens are shown and what they can ask for (src/main/features/bends.ts answers).
import type { Bend, BendZap, ZapMode } from './bends.ts'
import type { Rect } from './types'

export type BendEditorTab = 'look' | 'zap' | 'code' | 'when'
export type BendFile = 'style' | 'script'
export type BendExport = 'bend' | 'user.css' | 'user.js' | 'rules'
export type SpaceChoice = 'this' | 'all'

/** `on`: on here. `off`: the Bend has one that hasn't been turned on on this computer. `paused`: it failed three loads running. */
export type ScriptState = 'none' | 'on' | 'off' | 'paused'

export interface BendRow {
  id: string
  name: string
  by: string
  on: boolean
  /** "trailhead.test and 1 more". */
  sites: string
  /** "look, 4 zaps, styles". */
  parts: string
  /** Names of the Spaces it is for; none is every Space. */
  spaces: string[]
  inThisSpace: boolean
  everySite: boolean
  fromArc: boolean
  script: ScriptState
  /** How many of its zaps found nothing where they were last counted. */
  lostZaps: number
}

export interface ConsoleLine {
  level: 'log' | 'warning' | 'error'
  text: string
}

export interface BendEditing {
  bend: Bend
  /** Made a moment ago: the editor still asks which Spaces it is for. */
  fresh: boolean
  script: ScriptState
  /** Selector → how many elements it finds on the page in front; missing while not counted yet. */
  counts: Record<string, number>
  /** Selector → when it was first found missing, in ms since the epoch. */
  lost: Record<string, number>
  /** Selector of a lost zap → where the element its anchors describe sits now, in the page view's points. */
  found: Record<string, { x: number; y: number }>
  console: ConsoleLine[]
  lastRun?: { ok: boolean; ms: number; error?: string }
  /** Every Bend on the page in front, in the order they apply. */
  order: { id: string; name: string; sites: string }[]
  /** When each kept version was saved, newest first. */
  versions: number[]
  /** Hosts its styles would load from that it isn't allowed to. */
  blockedHosts: string[]
  /** Another program is editing its files; YARC applies each save. */
  outside: boolean
}

/** A Boost found in Arc's copy on this Mac. */
export interface BoostRow {
  id: string
  name: string
  site: string
  by: string
  /** "Colours, font, 1 zap". */
  parts: string
  onInArc: boolean
  hasScript: boolean
  empty: boolean
}

/** A Bend from a file, waiting for the user's yes. */
export interface BendReview {
  id: string
  name: string
  by: string
  /** "trailhead.test and 1 more"; `sites` is every one of them. */
  site: string
  sites: string[]
  file: string
  /** "Changes colours and the font". */
  does: string[]
  zaps: BendZap[]
  css: string
  script: string
  /** Hosts its styles wanted to load from, taken out. */
  blockedHosts: string[]
  /** When the active profile last opened the site, in ms since the epoch. */
  lastVisit?: number
  /** More Bends from the same file wait behind this one. */
  remaining: number
}

export interface PickCandidate {
  selector: string
  count: number
}

/** What the picker found under the pointer; `box` is in the page's CSS pixels. */
export interface ZapPick {
  box: Rect
  /** Most specific first: the first names this element alone where it can. */
  candidates: PickCandidate[]
  /** The broadest candidate that finds more than this element. */
  alike?: PickCandidate
  label: string
  anchors: { role?: string; tag?: string; text?: string }
}

export interface BendsPanel {
  /** The whole library, for the Library. */
  rows?: BendRow[]
  /** The Bends whose sites cover the page in front, for the address field's popover. */
  page?: { site: string; rows: BendRow[] }
  editing?: BendEditing
  boosts?: { found: BoostRow[]; scanning: boolean; missing: boolean }
  review?: BendReview
}

export type BendOp =
  /** A Bend for the page in front, or for `site`. */
  | { op: 'new'; site?: string }
  /** The editor's Zap tab, picking, on this site's newest Bend or a new one. */
  | { op: 'zapSomething' }
  /** How tall the editor's panel is, so the page beside and below it stays clickable. */
  | { op: 'editorSize'; height: number }
  | { op: 'edit'; id: string; tab?: BendEditorTab }
  /** The editor's changes: the whole Bend, checked again in main. */
  /** `bend`: the Bend's id and the parts that changed. */
  | { op: 'save'; bend: unknown }
  | { op: 'toggle'; id: string; on: boolean }
  | { op: 'delete'; id: string }
  | { op: 'spaces'; id: string; choice: SpaceChoice }
  | { op: 'scriptHere'; id: string; on: boolean }
  /** Ids in the order they apply. */
  | { op: 'order'; ids: string[] }
  | { op: 'popover'; anchor: Rect }
  | { op: 'original'; show: boolean }
  | { op: 'reloadWithout' }
  | { op: 'zap'; id: string; selector: string; mode: ZapMode; label: string; anchors: unknown; replaces?: string }
  | { op: 'scanBoosts' }
  | { op: 'importBoosts'; ids: string[]; spaces: SpaceChoice; keepOnOff: boolean }
  | { op: 'importMenu' }
  | { op: 'importFile' }
  /** `id`: the Bend the sheet showed when it was answered. */
  | { op: 'answerReview'; id: string; add: boolean; spaces: SpaceChoice }
  | { op: 'export'; id: string; format: BendExport }
  | { op: 'openOutside'; id: string; file: BendFile }
  | { op: 'restore'; id: string; version: number }
  | { op: 'menu'; id: string }
