import type { CommandId } from './keymap.ts'

/** What an empty command bar suggests to someone new, in this order. */
export const GET_STARTED: CommandId[] = ['importArc', 'setDefaultBrowser', 'tour', 'newSpace']

export const GET_STARTED_SECTION = 'Get started'

/** Shown under an empty command bar's results. */
export const WORTH_KNOWING: { id: CommandId; label: string }[] = [
  { id: 'toggleSidebar', label: 'Hide the sidebar' },
  { id: 'togglePin', label: 'Pin a tab' },
  { id: 'space1', label: 'Switch space' }
]

/** A suggestion leaves once it was used; being the default browser or having a second space counts however it came about. */
export function stillToStart(used: readonly string[], facts: { isDefaultBrowser: boolean; spaceCount: number }): CommandId[] {
  return GET_STARTED.filter((id) => {
    if (used.includes(id)) return false
    if (id === 'setDefaultBrowser') return !facts.isDefaultBrowser
    if (id === 'newSpace') return facts.spaceCount < 2
    return true
  })
}
