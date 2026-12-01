import { app } from 'electron'
import { chmodSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { AGENT_INSTRUCTIONS } from '../../shared/agent'
import { ASSISTANT_SYSTEM, MODEL_APIS, modelEndpoint, stepLine, type AssistantLine, type AssistantOp, type AssistantProvider, type AssistantState, type ToolCall, type ToolResult } from '../../shared/assistant'
import { askModel } from '../net/outbound'
import type { Browser } from '../browser'
import type { Agent } from './agent'

const MAX_STEPS = 40
const REPLY_WAIT_MS = 10 * 60_000
const MAX_LINES = 200

export class Assistant {
  private history: unknown[] = []
  private historyFor = ''
  private lines: AssistantLine[] = []
  private running: AbortController | undefined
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
    if (provider === 'anthropic' && !this.hasKey()) return 'Add your Claude API key in Settings → AI Apps.'
    if (!model.trim()) return 'Name a model in Settings → AI Apps.'
    if (!modelEndpoint(provider, baseUrl)) return 'Give the server’s address in Settings → AI Apps: https, or http on this computer.'
    return undefined
  }

  get busy(): boolean {
    return !!this.running
  }

  get state(): AssistantState {
    return { lines: this.lines, busy: !!this.running, missing: this.missing() }
  }

  op(op: AssistantOp): void {
    if (op.kind === 'send') void this.send(String(op.text).trim().slice(0, 20_000))
    else if (op.kind === 'stop') this.stop()
    else if (op.kind === 'clear') {
      this.stop()
      this.history = []
      this.lines = []
      this.changed()
    }
  }

  stop(): void {
    this.running?.abort()
  }

  private say(line: AssistantLine): void {
    this.lines.push(line)
    if (this.lines.length > MAX_LINES) this.lines.splice(0, this.lines.length - MAX_LINES)
    this.changed()
  }

  private async send(text: string): Promise<void> {
    if (!text || this.running) return
    const missing = this.missing()
    if (missing) return this.say({ kind: 'error', text: missing })
    const { assistantProvider: provider, assistantModel: model, assistantBaseUrl: baseUrl } = this.browser.state.settings
    const api = MODEL_APIS[provider]
    // A conversation is in one API's format; another provider or model starts it again.
    if (this.historyFor !== `${provider} ${model} ${baseUrl}`) this.history = []
    this.historyFor = `${provider} ${model} ${baseUrl}`
    const running = new AbortController()
    this.running = running
    this.history.push(api.userMessage(text))
    this.say({ kind: 'user', text })
    const tools = this.agent.tools()
    const system = `${ASSISTANT_SYSTEM}\n\n${AGENT_INSTRUCTIONS}`
    try {
      for (let step = 0; step < MAX_STEPS && !running.signal.aborted; step++) {
        const signal = AbortSignal.any([running.signal, AbortSignal.timeout(REPLY_WAIT_MS)])
        const turn = api.reply(await askModel(modelEndpoint(provider, baseUrl)!, api.headers(this.key(provider)), api.body(model, system, tools, this.history), signal))
        this.history.push(turn.message)
        if (turn.text.trim()) this.say({ kind: 'assistant', text: turn.text.trim() })
        if (turn.problem) this.say({ kind: 'error', text: turn.problem })
        if (!turn.calls.length) break
        const results: ToolResult[] = []
        for (const call of turn.calls) results.push(await this.use(call, running.signal))
        this.history.push(...api.results(results))
      }
    } catch (err) {
      if (!running.signal.aborted) this.say({ kind: 'error', text: err instanceof Error ? err.message : String(err) })
    } finally {
      this.running = undefined
      if (running.signal.aborted) this.say({ kind: 'error', text: 'Stopped.' })
      this.changed()
    }
  }

  /** Every call goes through the same checks as an AI app's: the space's level, Pause, and the questions before sending data. */
  private async use(call: ToolCall, stopped: AbortSignal): Promise<ToolResult> {
    if (stopped.aborted) return { id: call.id, content: [{ type: 'text', text: 'The user stopped you.' }], isError: true }
    this.say({ kind: 'step', text: stepLine(call) })
    try {
      return { id: call.id, content: await this.agent.callInside(call.name, call.args, () => !stopped.aborted), isError: false }
    } catch (err) {
      return { id: call.id, content: [{ type: 'text', text: err instanceof Error ? err.message : String(err) }], isError: true }
    }
  }
}
