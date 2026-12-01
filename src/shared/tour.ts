import type { CommandId } from './keymap'

/** The practice tour: five things to try, in any order. */
export type TourStep = 'peek' | 'command' | 'pin' | 'split' | 'little'

export const TOUR_STEPS: TourStep[] = ['peek', 'command', 'pin', 'split', 'little']

export type TourEvent = CommandId | 'split'

/** The practice page's checklist, and the shortcut each line shows. */
export const TOUR_CHECKLIST: Record<TourStep, { label: string; command?: CommandId }> = {
  peek: { label: 'Hide the sidebar, then peek at it', command: 'toggleSidebar' },
  command: { label: 'Open the command bar', command: 'newTab' },
  pin: { label: 'Pin this tab', command: 'togglePin' },
  split: { label: 'Put two tabs side by side' },
  little: { label: 'Open a Little Window', command: 'littleArc' }
}

const COMPLETED_BY: Record<TourStep, TourEvent> = {
  peek: 'toggleSidebar',
  command: 'newTab',
  pin: 'togglePin',
  split: 'split',
  little: 'littleArc'
}

/** `current`: the step the floating card explains. */
export interface TourProgress {
  done: TourStep[]
  current: TourStep
}

export function startTour(current: TourStep = TOUR_STEPS[0]): TourProgress {
  return { done: [], current }
}

export const tourComplete = (progress: TourProgress): boolean => progress.done.length === TOUR_STEPS.length

/** The next step not done yet after `from`, going round; `from` itself when every step is done. */
function nextOpen(done: TourStep[], from: TourStep): TourStep {
  const at = TOUR_STEPS.indexOf(from)
  const ahead = [...TOUR_STEPS.slice(at + 1), ...TOUR_STEPS.slice(0, at)]
  return ahead.find((step) => !done.includes(step)) ?? from
}

/** Doing any step ticks it, whichever the card shows; the card moves on only when its own step was done. */
export function afterEvent(progress: TourProgress, event: TourEvent): TourProgress {
  const step = TOUR_STEPS.find((candidate) => COMPLETED_BY[candidate] === event)
  if (!step || progress.done.includes(step)) return progress
  const done = TOUR_STEPS.filter((candidate) => candidate === step || progress.done.includes(candidate))
  return { done, current: step === progress.current ? nextOpen(done, step) : progress.current }
}

export function skipStep(progress: TourProgress): TourProgress {
  return { ...progress, current: nextOpen(progress.done, progress.current) }
}

export function previousStep(progress: TourProgress): TourProgress {
  const at = TOUR_STEPS.indexOf(progress.current)
  return { ...progress, current: TOUR_STEPS[(at + TOUR_STEPS.length - 1) % TOUR_STEPS.length] }
}
