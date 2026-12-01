import assert from 'node:assert/strict'
import { test } from 'node:test'
import { assistantLayout, MODEL_APIS, modelEndpoint, stepLine } from '../../src/shared/assistant.ts'

const tools = [{ name: 'list_tabs', description: 'Tabs', inputSchema: { type: 'object', properties: {} } }]

test('the key goes only to Anthropic, an https server, or http on this computer', () => {
  assert.equal(modelEndpoint('anthropic', 'http://evil.example'), 'https://api.anthropic.com/v1/messages')
  assert.equal(modelEndpoint('openai', 'https://api.openai.com/v1/'), 'https://api.openai.com/v1/chat/completions')
  assert.equal(modelEndpoint('openai', 'http://127.0.0.1:11434/v1'), 'http://127.0.0.1:11434/v1/chat/completions')
  assert.equal(modelEndpoint('openai', 'http://models.example/v1'), undefined)
  assert.equal(modelEndpoint('openai', ''), undefined)
})

test('a Claude reply keeps its content as it came, and its tool results answer each call', () => {
  const api = MODEL_APIS.anthropic
  const content = [{ type: 'thinking', thinking: '', signature: 'sig' }, { type: 'text', text: 'Looking.' }, { type: 'tool_use', id: 'tu1', name: 'list_tabs', input: { space_id: 's1' } }]
  const turn = api.reply({ content, stop_reason: 'tool_use' })
  assert.deepEqual(turn.calls, [{ id: 'tu1', name: 'list_tabs', args: { space_id: 's1' } }])
  assert.equal(turn.text, 'Looking.')
  assert.deepEqual(turn.message, { role: 'assistant', content })
  const [results] = api.results([{ id: 'tu1', isError: false, content: [{ type: 'image', data: 'AAA', mimeType: 'image/png' }] }]) as any[]
  assert.deepEqual(results.content[0].content[0], { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'AAA' } })
  assert.equal(api.reply({ content: [], stop_reason: 'refusal' }).problem, 'The model declined.')
  const body = api.body('claude-opus-5-5', 'system', tools, []) as any
  assert.equal(body.fallbacks, 'default')
  assert.equal(body.tools[0].input_schema.type, 'object')
})

test('an OpenAI-compatible reply gives its calls with parsed arguments, and results go back as tool messages of text', () => {
  const api = MODEL_APIS.openai
  const turn = api.reply({ choices: [{ message: { role: 'assistant', content: null, tool_calls: [{ id: 'c1', type: 'function', function: { name: 'read_page', arguments: '{"tab_id":"t1"}' } }] }, finish_reason: 'tool_calls' }] })
  assert.deepEqual(turn.calls, [{ id: 'c1', name: 'read_page', args: { tab_id: 't1' } }])
  assert.equal(api.reply({ choices: [{ message: { role: 'assistant', content: '', tool_calls: [{ id: 'c2', function: { name: 'x', arguments: 'not json' } }] } }] }).calls[0].args.constructor, Object)
  assert.deepEqual(api.results([{ id: 'c1', isError: false, content: [{ type: 'text', text: 'page' }, { type: 'image', data: 'A', mimeType: 'image/png' }] }]), [
    { role: 'tool', tool_call_id: 'c1', content: 'page\n[a screenshot this model can’t be shown]' }
  ])
  const body = api.body('llama', 'system', tools, [{ role: 'user', content: 'hi' }]) as any
  assert.deepEqual(body.messages[0], { role: 'system', content: 'system' })
  assert.equal(body.tools[0].function.name, 'list_tabs')
  assert.deepEqual(api.headers(''), { 'content-type': 'application/json' })
})

test('the panel keeps the page at least its minimum width', () => {
  const { page, panel } = assistantLayout({ x: 200, y: 10, width: 1000, height: 600 })
  assert.equal(panel.x + panel.width, 1200)
  assert.equal(panel.width, 380)
  assert.ok(page.x + page.width < panel.x)
  assert.ok(assistantLayout({ x: 0, y: 0, width: 500, height: 400 }).page.width >= 320)
})

test('a step names the tool and what it was given', () => {
  assert.equal(stepLine({ id: '1', name: 'open_tab', args: { url: 'https://example.com' } }), 'open tab: https://example.com')
  assert.equal(stepLine({ id: '1', name: 'list_tabs', args: {} }), 'list tabs')
})
