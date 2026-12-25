// Streaming chat client for Anthropic Claude and OpenAI-compatible APIs.
import { settings } from '../settings.js'
import { holdOpenMath } from './texfix.js'

export class AIError extends Error {}

/**
 * messages: [{ role: 'user'|'assistant', content: string | [{type:'text',text}|{type:'image',dataURL}] }]
 * opts: { system, model, maxTokens, onDelta(textSoFar, delta), signal, webSearch }
 */
export async function chat(messages, opts = {}) {
  if (!settings.apiKey) {
    if (!window.__keyTesting) window.dispatchEvent(new Event('marginalia:need-key'))
    throw new AIError('Add your API key to use AI features (the key button opens it).')
  }
  // 8.11.2: a formula still being written is held back until it is complete, so answers don't jiggle while they arrive
  if (opts.onDelta) { const od = opts.onDelta; opts = { ...opts, onDelta: (t, d, meta) => od(holdOpenMath(t), d, meta) } }
  return settings.provider === 'openai' ? openaiChat(messages, opts) : anthropicChat(messages, opts)
}

const splitDataURL = d => { const m = /^data:([^;]+);base64,(.*)$/.exec(d); return m ? { media_type: m[1], data: m[2] } : null }

/** 8.9.6: long answers never fail on the output limit — a lower limit is retried, and a cut-off answer is continued. */
async function anthropicChat(messages, opts = {}) {
  let { maxTokens = 4096 } = opts
  for (let attempt = 0; ; attempt++) {
    try {
      const first = await anthropicOnce(messages, { ...opts, maxTokens })
      let text = first.text, stop = first.stop
      for (let k = 0; stop === 'max_tokens' && maxTokens >= 6000 && k < (opts.continues ?? 2) && !opts.signal?.aborted; k++) {
        const base = text
        const more = await anthropicOnce([...messages, { role: 'assistant', content: base.replace(/\s+$/, '') }, { role: 'user', content: 'Continue exactly where you stopped, with no repetition and no preamble. Keep the same format.' }],
          { ...opts, maxTokens, webSearch: false, onDelta: opts.onDelta && ((t, d) => opts.onDelta(base + t, d)) })
        text = base + more.text; stop = more.stop
      }
      return text
    } catch (e) {
      const m = String(e.message || '')
      const allowed = +(/maximum allowed[^0-9]*(\d+)|> ?(\d+)/i.exec(m) || []).slice(1).find(Boolean) || 0
      const tooBig = e.status === 400 && /max_tokens/i.test(m)
      const otpm = e.status === 429 && /output tokens/i.test(m)
      const busy = [429, 500, 502, 503, 529].includes(e.status) && !otpm
      if (attempt < 2 && busy && !opts.signal?.aborted) { await new Promise(r => setTimeout(r, 2000 * (attempt + 1))); continue }
      if (attempt < 3 && maxTokens > 4000 && (tooBig || otpm) && !opts.signal?.aborted) {
        maxTokens = tooBig && allowed && allowed < maxTokens ? allowed : Math.max(4000, Math.floor(maxTokens / 2))
        if (otpm) await new Promise(r => setTimeout(r, 1500 * (attempt + 1)))
        continue
      }
      throw e
    }
  }
}

async function anthropicOnce(messages, { system, model, maxTokens = 4096, onDelta, signal, webSearch } = {}) {
  const body = {
    model: model || settings.model,
    max_tokens: maxTokens,
    stream: true,
    system,
    messages: messages.map(m => ({
      role: m.role,
      content: typeof m.content === 'string' ? m.content : m.content.map(p =>
        p.type === 'image' ? { type: 'image', source: { type: 'base64', ...splitDataURL(p.dataURL) } } : { type: 'text', text: p.text }),
    })),
  }
  if (webSearch) body.tools = [{ type: 'web_search_20250305', name: 'web_search', max_uses: 4 }]
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', signal,
    headers: {
      'content-type': 'application/json',
      'x-api-key': settings.apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    let msg = `${res.status}`
    try { const j = await res.json(); msg = j.error?.message || msg } catch {}
    if (webSearch && /web.?search|tool/i.test(msg)) return anthropicOnce(messages, { system, model, maxTokens, onDelta, signal, webSearch: false })
    if (res.status === 401 && !window.__keyTesting) window.dispatchEvent(new Event('marginalia:need-key'))
    const err = new AIError(res.status === 401 ? 'Your API key was rejected (401). Update it in the key screen.' : `Claude API error: ${msg}`)
    err.status = res.status
    throw err
  }
  let text = '', stop = null
  await readSSE(res, (event, data) => {
    if (data === '[DONE]') return
    let j; try { j = JSON.parse(data) } catch { return }
    if (j.type === 'content_block_delta' && j.delta?.type === 'text_delta') {
      text += j.delta.text; onDelta?.(text, j.delta.text)
    } else if (j.type === 'content_block_start' && j.content_block?.type === 'server_tool_use') {
      onDelta?.(text, '', { status: 'Searching the web…' })
    } else if (j.type === 'content_block_start' && j.content_block?.type === 'text' && text && !text.endsWith('\n')) {
      // separate text blocks that follow tool results
    } else if (j.type === 'message_delta' && j.delta?.stop_reason) {
      stop = j.delta.stop_reason
    } else if (j.type === 'error') { const err = new AIError(j.error?.message || 'Stream error'); err.status = /overloaded/i.test(j.error?.type || '') ? 529 : 0; throw err }
  })
  return { text, stop }
}

async function openaiChat(messages, { system, model, maxTokens = 4096, onDelta, signal } = {}) {
  const base = (settings.baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '')
  const msgs = []
  if (system) msgs.push({ role: 'system', content: system })
  for (const m of messages) msgs.push({
    role: m.role,
    content: typeof m.content === 'string' ? m.content : m.content.map(p =>
      p.type === 'image' ? { type: 'image_url', image_url: { url: p.dataURL } } : { type: 'text', text: p.text }),
  })
  const res = await fetch(base + '/chat/completions', {
    method: 'POST', signal,
    headers: { 'content-type': 'application/json', authorization: `Bearer ${settings.apiKey}` },
    body: JSON.stringify({ model: model || settings.model, messages: msgs, stream: true, max_tokens: maxTokens }),
  })
  if (!res.ok) {
    let msg = `${res.status}`
    try { const j = await res.json(); msg = j.error?.message || msg } catch {}
    throw new AIError(`API error: ${msg}`)
  }
  let text = ''
  await readSSE(res, (event, data) => {
    if (data === '[DONE]') return
    let j; try { j = JSON.parse(data) } catch { return }
    const d = j.choices?.[0]?.delta?.content
    if (d) { text += d; onDelta?.(text, d) }
  })
  return text
}

async function readSSE(res, onEvent) {
  const reader = res.body.getReader()
  const dec = new TextDecoder()
  let buf = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    buf += dec.decode(value, { stream: true })
    let i
    while ((i = buf.search(/\r?\n\r?\n/)) !== -1) {
      const chunk = buf.slice(0, i)
      buf = buf.slice(i).replace(/^\r?\n\r?\n/, '')
      let event = 'message', data = ''
      for (const line of chunk.split(/\r?\n/)) {
        if (line.startsWith('event:')) event = line.slice(6).trim()
        else if (line.startsWith('data:')) data += line.slice(5).trim()
      }
      if (data) onEvent(event, data)
    }
  }
}

/** Non-streaming convenience with limited concurrency helpers */
export async function complete(prompt, opts = {}) {
  return chat([{ role: 'user', content: prompt }], opts)
}

export async function pool(items, n, fn) {
  const out = new Array(items.length)
  let next = 0
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (next < items.length) { const i = next++; out[i] = await fn(items[i], i) }
  }))
  return out
}
