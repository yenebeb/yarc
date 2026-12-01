import { app } from 'electron'
import { chmodSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { AGENT_INSTRUCTIONS, agentSpaces, isWebUrl, readableItem } from '../../shared/agent'
import {
  ASSISTANT_SYSTEM,
  MODEL_APIS,
  modelEndpoint,
  resultPreview,
  stepOf,
  type AssistantLine,
  type AssistantOp,
  type AssistantProvider,
  type AssistantState,
  type AssistantStep,
  type ToolCall,
  type ToolResult
} from '../../shared/assistant'
import { streamModel } from '../net/outbound'
import type { Browser } from '../browser'
import type { Agent } from './agent'

const MAX_STEPS = 40
const REPLY_WAIT_MS = 10 * 60_000
const MAX_LINES = 200
/** A streaming answer redraws the panel at most this often. */
const REDRAW_MS = 60

export class Assistant {
  private history: unknown[] = []
  private historyFor = ''
  private lines: AssistantLine[] = []
  /** What the user typed while it worked: it goes with the next step's results, or starts the next turn. */
  private queued: string[] = []
  private running: AbortController | undefined
  private redraw: ReturnType<typeof setTimeout> | undefined
  private readonly browser: Browser
  private readonly agent: Agent
  private readonly changed: () => void

  constructor(browser: Browser, agent: Agent, changed: () => void) {
    this.browser = browser
    this.agent = agent
    this.changed = changed
  }

  /** One file per provider, readable only by the user, so a key never goes to the other provider's server. */
  private keyFile(provider: AssistantProvider): string {
    return join(app.getPath('userData'), `assistant-key-${provider}`)
  }

  private key(provider: AssistantProvider): string {
    const file = this.keyFile(provider)
    return existsSync(file) ? readFileSync(file, 'utf8').trim() : ''
  }

  hasKey(): boolean {
    return !!this.key(this.browser.state.settings.assistantProvider)
  }

  setKey(key: string): void {
    const file = this.keyFile(this.browser.state.settings.assistantProvider)
    if (!key.trim()) rmSync(file, { force: true })
    else {
      writeFileSync(file, key.trim(), { mode: 0o600 })
      chmodSync(file, 0o600)
    }
    this.browser.changed()
    this.changed()
  }

  private missing(): string | undefined {
    const { assistantProvider: provider, assistantModel: model, assistantBaseUrl: baseUrl } = this.browser.state.settings
    if (provider === 'anthropic' && !this.hasKey()) return 'Add your Claude API key.'
    if (!model.trim()) return 'Name the model to use.'
    if (!modelEndpoint(provider, baseUrl)) return 'Give the server’s address: https, or http on this computer.'
    return undefined
  }

  get busy(): boolean {
    return !!this.running
  }

  get state(): AssistantState {
    const { assistantProvider: provider, assistantModel: model, assistantBaseUrl: baseUrl } = this.browser.state.settings
    const reach = agentSpaces(this.browser.state).map((space) => ({ id: space.id, name: space.name, emoji: space.emoji, color: space.color, level: space.agentAccess! }))
    return { lines: this.lines, busy: this.busy, missing: this.missing(), setup: { provider, model, baseUrl, hasKey: this.hasKey() }, reach, approval: this.agent.assistantApproval() }
  }

  op(op: AssistantOp): void {
    if (op.kind === 'send') return this.send(String(op.text).trim().slice(0, 20_000))
    if (op.kind === 'stop') return this.stop()
    if (op.kind === 'clear') {
      this.stop()
      this.history = []
      this.lines = []
      this.queued = []
      return this.changed()
    }
    if (op.kind === 'tab' && readableItem(this.browser.state, String(op.id))) return this.browser.activate(String(op.id))
    if (op.kind === 'link' && isWebUrl(String(op.url))) return void this.browser.tabs.newTab(String(op.url))
    if (op.kind === 'setup') return void this.setUp(op)
    if (op.kind === 'answer') return this.agent.barOp({ kind: 'answer', id: String(op.id), answer: op.answer }, this.browser)
  }

  private async setUp(op: Extract<AssistantOp, { kind: 'setup' }>): Promise<void> {
    await this.browser.dispatch({ type: 'settings', patch: { assistantProvider: op.provider, assistantModel: String(op.model).trim(), assistantBaseUrl: String(op.baseUrl).trim() } })
    if (String(op.key).trim()) this.setKey(String(op.key))
    this.changed()
  }

  stop(): void {
    this.queued = []
    this.running?.abort()
  }

  private say(line: AssistantLine): void {
    this.lines.push(line)
    if (this.lines.length > MAX_LINES) this.lines.splice(0, this.lines.length - MAX_LINES)
    this.changed()
  }

  private changedSoon(): void {
    this.redraw ??= setTimeout(() => {
      this.redraw = undefined
      this.changed()
    }, REDRAW_MS)
  }

  private send(text: string): void {
    if (!text) return
    if (this.running) {
      this.queued.push(text)
      return this.say({ kind: 'user', text })
    }
    const missing = this.missing()
    if (missing) return this.say({ kind: 'error', text: missing })
    void this.turn(text)
  }

  /** `shown`: typed while the last turn ran, so it is in the conversation already. */
  private async turn(text: string, shown = false): Promise<void> {
    const { assistantProvider: provider, assistantModel: model, assistantBaseUrl: baseUrl } = this.browser.state.settings
    const api = MODEL_APIS[provider]
    // A conversation is in one API's format; another provider or model starts it again.
    if (this.historyFor !== `${provider} ${model} ${baseUrl}`) this.history = []
    this.historyFor = `${provider} ${model} ${baseUrl}`
    const running = new AbortController()
    this.running = running
    this.history.push(api.userMessage(text))
    if (!shown) this.say({ kind: 'user', text })
    const tools = this.agent.tools()
    const system = `${ASSISTANT_SYSTEM}\n\n${AGENT_INSTRUCTIONS}`
    try {
      for (let step = 0; step < MAX_STEPS && !running.signal.aborted; step++) {
        const collector = api.collector()
        const answer: AssistantLine = { kind: 'assistant', text: '', live: true }
        const signal = AbortSignal.any([running.signal, AbortSignal.timeout(REPLY_WAIT_MS)])
        try {
          await streamModel(modelEndpoint(provider, baseUrl)!, api.headers(this.key(provider)), api.body(model, system, tools, this.history), signal, (event) => {
            collector.feed(event)
            if (!collector.text.trim()) return
            if (!this.lines.includes(answer)) this.say(answer)
            answer.text = collector.text.trim()
            this.changedSoon()
          })
        } finally {
          answer.live = false
        }
        const turn = collector.turn()
        this.history.push(turn.message)
        if (turn.problem) this.say({ kind: 'error', text: turn.problem })
        if (!turn.calls.length) break
        const steps = this.stepsLine()
        const results: ToolResult[] = []
        for (const call of turn.calls) results.push(await this.use(call, steps, running.signal))
        this.history.push(...api.results(results))
        if (this.queued.length) this.history.push(api.userMessage(this.queued.splice(0).join('\n\n')))
      }
    } catch (err) {
      if (!running.signal.aborted) this.say({ kind: 'error', text: err instanceof Error ? err.message : String(err) })
    } finally {
      this.running = undefined
      if (running.signal.aborted) this.say({ kind: 'error', text: 'Stopped.' })
      this.changed()
    }
    const next = this.queued.splice(0).join('\n\n')
    if (next && !this.missing()) void this.turn(next, true)
  }

  /** Steps in a row, with no answer between them, show as one group. */
  private stepsLine(): AssistantStep[] {
    const last = this.lines.at(-1)
    if (last?.kind === 'tools') return last.steps
    const line: AssistantLine = { kind: 'tools', steps: [] }
    this.say(line)
    return line.steps
  }

  /** Every call goes through the same checks as an AI app's: the space's level, Pause, and the questions before sending data. */
  private async use(call: ToolCall, steps: AssistantStep[], stopped: AbortSignal): Promise<ToolResult> {
    if (stopped.aborted) return { id: call.id, content: [{ type: 'text', text: 'The user stopped you.' }], isError: true }
    const step = stepOf(call)
    steps.push(step)
    this.changed()
    let result: ToolResult
    try {
      result = { id: call.id, content: await this.agent.callInside(call.name, call.args, () => !stopped.aborted), isError: false }
    } catch (err) {
      result = { id: call.id, content: [{ type: 'text', text: err instanceof Error ? err.message : String(err) }], isError: true }
    }
    Object.assign(step, { done: true, failed: result.isError, result: resultPreview(result.content) })
    this.changed()
    return result
  }
}
