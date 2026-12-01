// The assistant built into YARC (src/main/features/assistant.ts): the user's own model, with the tools AI apps get over MCP.
import { SPLIT_GAP } from './split.ts'
import type { Rect } from './types.ts'

export type AssistantProvider = 'anthropic' | 'openai'

export const ASSISTANT_PROVIDERS: { value: AssistantProvider; label: string }[] = [
  { value: 'anthropic', label: 'Claude API' },
  { value: 'openai', label: 'OpenAI-compatible' }
]

export const ASSISTANT_DEFAULT_MODEL: Record<AssistantProvider, string> = { anthropic: 'claude-opus-5-5', openai: '' }
export const ASSISTANT_CLIENT = 'YARC Assistant'
export const ASSISTANT_WIDTH = 380

const PAGE_MIN_WIDTH = 320

/** The panel takes the right of the page area, leaving the page at least its minimum width. */
export function assistantLayout(content: Rect): { page: Rect; panel: Rect } {
  const width = Math.max(0, Math.min(ASSISTANT_WIDTH, content.width - PAGE_MIN_WIDTH - SPLIT_GAP))
  const pageWidth = Math.max(0, content.width - width - SPLIT_GAP)
  return { page: { ...content, width: pageWidth }, panel: { ...content, x: content.x + pageWidth + SPLIT_GAP, width } }
}

export interface AssistantLine {
  kind: 'user' | 'assistant' | 'step' | 'error'
  text: string
}

export interface AssistantState {
  lines: AssistantLine[]
  busy: boolean
  /** What stops it from answering: no key, no model. */
  missing?: string
}

export type AssistantOp = { kind: 'sync' } | { kind: 'send'; text: string } | { kind: 'stop' } | { kind: 'clear' } | { kind: 'close' } | { kind: 'settings' }

export type ToolContent = { type: 'text'; text: string } | { type: 'image'; data: string; mimeType: string }

export interface ToolCall {
  id: string
  name: string
  args: Record<string, unknown>
}

export interface ToolResult {
  id: string
  content: ToolContent[]
  isError: boolean
}

export interface ToolSpec {
  name: string
  description: string
  inputSchema: object
}

export interface ModelTurn {
  text: string
  calls: ToolCall[]
  /** Why the model stopped, when it isn't the end of its turn or a tool call. */
  problem?: string
  /** The reply as the API gave it, appended to the history unchanged. */
  message: unknown
}

export interface ModelApi {
  url(baseUrl: string): string
  headers(key: string): Record<string, string>
  body(model: string, system: string, tools: ToolSpec[], history: unknown[]): object
  reply(json: unknown): ModelTurn
  userMessage(text: string): unknown
  results(results: ToolResult[]): unknown[]
}

/** Models that take the API's own fallback to another model when they decline. */
const WITH_FALLBACKS = ['claude-fable-5-2', 'claude-fable-5-1', 'claude-opus-5-5', 'claude-opus-5', 'claude-sonnet-5-5']

type Json = Record<string, any>

const anthropic: ModelApi = {
  url: () => 'https://api.anthropic.com/v1/messages',
  headers: (key) => ({ 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json', 'anthropic-beta': 'server-side-fallback-2026-07-01' }),
  body: (model, system, tools, history) => ({
    model,
    max_tokens: 16000,
    system,
    tools: tools.map((tool) => ({ name: tool.name, description: tool.description, input_schema: tool.inputSchema })),
    messages: history,
    ...(WITH_FALLBACKS.includes(model) ? { fallbacks: 'default' } : {})
  }),
  reply: (json) => {
    const { content = [], stop_reason: stop } = json as Json
    const blocks = content as Json[]
    return {
      text: blocks.filter((block) => block.type === 'text').map((block) => String(block.text)).join('\n'),
      calls: blocks.filter((block) => block.type === 'tool_use').map((block) => ({ id: String(block.id), name: String(block.name), args: (block.input ?? {}) as Record<string, unknown> })),
      problem: stop === 'refusal' ? 'The model declined.' : stop === 'max_tokens' ? 'The reply was cut off at its length limit.' : undefined,
      message: { role: 'assistant', content }
    }
  },
  userMessage: (text) => ({ role: 'user', content: text }),
  results: (results) => [
    {
      role: 'user',
      content: results.map((result) => ({
        type: 'tool_result',
        tool_use_id: result.id,
        is_error: result.isError,
        content: result.content.map((part) => (part.type === 'text' ? part : { type: 'image', source: { type: 'base64', media_type: part.mimeType, data: part.data } }))
      }))
    }
  ]
}

const openai: ModelApi = {
  url: (baseUrl) => `${baseUrl.replace(/\/+$/, '')}/chat/completions`,
  headers: (key) => ({ ...(key ? { authorization: `Bearer ${key}` } : {}), 'content-type': 'application/json' }),
  body: (model, system, tools, history) => ({
    model,
    messages: [{ role: 'system', content: system }, ...history],
    tools: tools.map((tool) => ({ type: 'function', function: { name: tool.name, description: tool.description, parameters: tool.inputSchema } }))
  }),
  reply: (json) => {
    const choice = ((json as Json).choices ?? [])[0] ?? {}
    const message = (choice.message ?? { role: 'assistant', content: '' }) as Json
    const calls = ((message.tool_calls ?? []) as Json[]).map((call) => ({ id: String(call.id), name: String(call.function?.name), args: parseArgs(call.function?.arguments) }))
    return { text: String(message.content ?? ''), calls, problem: choice.finish_reason === 'length' ? 'The reply was cut off at its length limit.' : undefined, message }
  },
  userMessage: (text) => ({ role: 'user', content: text }),
  // Tool messages carry only text in this API.
  results: (results) =>
    results.map((result) => ({ role: 'tool', tool_call_id: result.id, content: result.content.map((part) => (part.type === 'text' ? part.text : '[a screenshot this model can’t be shown]')).join('\n') }))
}

function parseArgs(raw: unknown): Record<string, unknown> {
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw || '{}') : raw
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

export const MODEL_APIS: Record<AssistantProvider, ModelApi> = { anthropic, openai }

/** The key goes only to the API it is for: Anthropic's own host, or an https server the user named (http only on this computer). */
export function modelEndpoint(provider: AssistantProvider, baseUrl: string): string | undefined {
  const url = URL.parse(MODEL_APIS[provider].url(baseUrl))
  if (!url) return undefined
  const local = url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.hostname === '[::1]'
  return url.protocol === 'https:' || (url.protocol === 'http:' && local) ? url.href : undefined
}

export function stepLine(call: ToolCall): string {
  const detail = ['url', 'query', 'text', 'key', 'direction', 'go'].map((name) => call.args[name]).find((value) => typeof value === 'string' && value)
  return `${call.name.replaceAll('_', ' ')}${detail ? `: ${String(detail).slice(0, 80)}` : ''}`
}

export const ASSISTANT_SYSTEM =
  'You are the assistant built into YARC, the user’s web browser. Use the tools to look at and work in the tabs of the spaces the user shares with you; ' +
  'call list_spaces or list_tabs first when you don’t know where things are. Some actions wait for the user’s yes in YARC’s window. Answer briefly, in plain words.'
