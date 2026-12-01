import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { AssistantState } from '../../shared/assistant'
import { arc } from './api'
import { Icon } from './icons'
import './styles.css'
import './assistant.css'

function App() {
  const [state, setState] = useState<AssistantState>({ lines: [], busy: false })
  const [draft, setDraft] = useState('')
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const off = arc.onAssistant(setState)
    void arc.assistant({ kind: 'sync' })
    return off
  }, [])

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [state.lines.length])

  const send = () => {
    if (!draft.trim() || state.busy) return
    void arc.assistant({ kind: 'send', text: draft })
    setDraft('')
  }

  return (
    <div className="assistant">
      <header className="assistant-head">
        <Icon name="sparkle" size={15} />
        <strong>Assistant</strong>
        <button className="assistant-icon" title="New conversation" aria-label="New conversation" onClick={() => void arc.assistant({ kind: 'clear' })}>
          <Icon name="reset" size={14} />
        </button>
        <button className="assistant-icon" title="Close" aria-label="Close" onClick={() => void arc.assistant({ kind: 'close' })}>
          <Icon name="x" size={14} />
        </button>
      </header>
      <div className="assistant-lines" role="log" aria-live="polite">
        {!state.lines.length && (
          <p className="assistant-hint">
            Ask about your tabs or have it work in them. It reaches only the spaces you set to Read or Act in Settings → AI Apps, and asks before it sends
            anything to a site.
          </p>
        )}
        {state.lines.map((line, index) => (
          <div key={index} className={`assistant-line ${line.kind}`}>
            {line.text}
          </div>
        ))}
        {state.busy && <div className="assistant-line step">…</div>}
        <div ref={end} />
      </div>
      {state.missing && (
        <div className="assistant-missing">
          <span>{state.missing}</span>
          <button className="btn" onClick={() => void arc.assistant({ kind: 'settings' })}>
            Open Settings
          </button>
        </div>
      )}
      <form
        className="assistant-compose"
        onSubmit={(event) => {
          event.preventDefault()
          send()
        }}
      >
        <textarea
          className="text-input"
          aria-label="Message to the assistant"
          placeholder="Ask about your tabs…"
          rows={3}
          value={draft}
          autoFocus
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
            event.preventDefault()
            send()
          }}
        />
        {state.busy ? (
          <button type="button" className="btn" onClick={() => void arc.assistant({ kind: 'stop' })}>
            Stop
          </button>
        ) : (
          <button type="submit" className="btn primary" disabled={!draft.trim() || !!state.missing}>
            Send
          </button>
        )}
      </form>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
