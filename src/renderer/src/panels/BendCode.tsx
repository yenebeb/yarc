import { useRef } from 'react'
import { lineCount } from '../../../shared/bends'
import { Icon } from '../icons'
import type { BendEdit } from './BendEditor'
import { PICK_FOR_STYLES } from './BendZap'

/** A plain text field with line numbers beside it; Tab types two spaces instead of leaving the field. */
export function CodeField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const gutter = useRef<HTMLDivElement>(null)
  const lines = Math.max(lineCount(value), value.split('\n').length, 8)
  return (
    <div className="bend-code">
      <div className="bend-code-lines" ref={gutter} aria-hidden="true">
        {Array.from({ length: lines }, (_line, index) => index + 1).join('\n')}
      </div>
      <textarea
        aria-label={label}
        value={value}
        spellCheck={false}
        wrap="off"
        onChange={(event) => onChange(event.target.value)}
        onScroll={(event) => {
          if (gutter.current) gutter.current.scrollTop = event.currentTarget.scrollTop
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Tab' || event.shiftKey) return
          event.preventDefault()
          const field = event.currentTarget
          field.setRangeText('  ', field.selectionStart, field.selectionEnd, 'end')
          onChange(field.value)
        }}
      />
    </div>
  )
}

export function BendCode({ edit }: { edit: BendEdit }) {
  const { bend, change, mode, show } = edit
  return (
    <>
      <div className="bend-row bend-code-tools">
        <span className="bend-label">Styles</span>
        <button className="btn" aria-pressed={!!mode.picking} onClick={() => show({ picking: !mode.picking, repick: PICK_FOR_STYLES })}>
          <Icon name="target" />
          Pick a selector
        </button>
      </div>
      <CodeField label="Styles" value={bend.css} onChange={(css) => change({ css })} />
    </>
  )
}
