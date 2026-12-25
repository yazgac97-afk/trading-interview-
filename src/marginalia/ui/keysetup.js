// The easy place for the API key: welcome screen, inline card, status chip.
import { h, icon, modal, toast } from './dom.js'
import { readClipboardText } from './clip.js'
import { settings, hasKey, onSettings } from '../settings.js'
import { chat } from '../ai/client.js'
import { TRADERMATH } from '../../ai/edition.js'

const KEY_URL = { anthropic: 'https://console.anthropic.com/', openai: 'https://platform.openai.com/api-keys' }

/** A self-contained "connect AI" card: paste → test → done. */
export function keyCard({ onDone, compact = false } = {}) {
  const input = h('input', { class: 'input key-input', type: 'password', autocomplete: 'off', spellcheck: false,
    placeholder: settings.provider === 'anthropic' ? 'sk-ant-api03-…' : 'sk-…', value: settings.apiKey || '' })
  const status = h('div', { class: 'key-status' })
  const eye = h('button', { class: 'icon-btn small', title: 'Show / hide', onclick: () => { input.type = input.type === 'password' ? 'text' : 'password' } }, icon('eye', 16))
  const paste = h('button', { class: 'btn', onclick: async () => {
    try { const t = (await readClipboardText()).trim(); if (t) { input.value = t; save() } }
    catch { input.focus(); toast('Press Ctrl+V (or long-press → Paste) in the box') }
  } }, icon('clipboard', 16), 'Paste')
  const provider = h('div', { class: 'seg' }, [['anthropic', 'Claude'], ['openai', 'OpenAI-compatible']].map(([k, l]) =>
    h('button', { class: 'seg-btn' + (settings.provider === k ? ' on' : ''), onclick: e => {
      settings.provider = k
      if (k === 'openai' && settings.model.startsWith('claude')) { settings.model = 'gpt-4o'; settings.fastModel = 'gpt-4o-mini' }
      if (k === 'anthropic' && !settings.model.startsWith('claude')) { settings.model = 'claude-sonnet-5-5'; settings.fastModel = 'claude-haiku-5-5' }
      e.currentTarget.parentNode.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('on', b === e.currentTarget))
      input.placeholder = k === 'anthropic' ? 'sk-ant-api03-…' : 'sk-…'
      getLink.href = KEY_URL[k]
    } }, l)))
  const getLink = h('a', { href: KEY_URL[settings.provider], target: '_blank', rel: 'noopener', class: 'get-key' }, 'Get a key ↗')
  const testBtn = h('button', { class: 'btn primary', onclick: () => save(true) }, icon('check', 16), 'Save & test')
  async function save(test = true) {
    const v = input.value.trim().replace(/^["']|["']$/g, '')
    if (!v) { status.className = 'key-status err'; status.textContent = 'Paste your key first.'; return }
    const old = settings.apiKey; window.__keyTesting = true; settings.apiKey = v
    if (!test) { window.__keyTesting = false; return }
    status.className = 'key-status'; status.textContent = 'Testing connection…'
    testBtn.disabled = true
    window.__keyTesting = true
    try {
      await chat([{ role: 'user', content: 'Reply with exactly: OK' }], { maxTokens: 8, model: settings.fastModel || settings.model })
      status.className = 'key-status ok'; status.textContent = '✓ Connected — AI is ready.'
      toast('AI connected ✓')
      setTimeout(() => onDone?.(), 600)
    } catch (e) {
      if (/401|invalid|authentication/i.test(e.message)) settings.apiKey = old || ''
      status.className = 'key-status err'
      status.textContent = /401|invalid|authentication/i.test(e.message) ? '✗ This key was rejected. Check that you copied the whole key.' : '✗ ' + e.message
    } finally { testBtn.disabled = false; window.__keyTesting = false }
  }
  input.addEventListener('keydown', e => { if (e.key === 'Enter') save(true) })
  input.addEventListener('paste', () => setTimeout(() => save(true), 30))
  return h('div', { class: 'key-card' + (compact ? ' compact' : '') },
    compact ? null : h('div', { class: 'key-head' }, h('span', { class: 'key-icon' }, icon('key', 22)), h('div', {}, h('b', {}, 'Connect AI'), h('div', { class: 'muted small' }, 'The same key you use in Marginalia. One key unlocks explanations, translation, flashcards and chat.'))),
    provider,
    h('div', { class: 'key-row' }, input, eye),
    h('div', { class: 'key-row' }, paste, testBtn, h('div', { class: 'spacer' }), getLink),
    status,
    compact ? null : h('div', { class: 'muted small' }, settings.provider === 'anthropic'
      ? 'Anthropic Console → API Keys → Create Key → copy → Paste here. The key never leaves this device except to call the AI.'
      : 'Any OpenAI-compatible service works (set the address in Settings).'))
}

export function openKeyModal(onDone) {
  const m = modal({ title: 'AI key', body: keyCard({ onDone: () => { m.close(); onDone?.() } }) })
  setTimeout(() => m.el.querySelector('.key-input')?.focus(), 50)
  return m
}

/** First-run welcome. */
export function maybeWelcome() {
  if (settings.onboarded || hasKey()) return
  const m = modal({
    title: TRADERMATH ? 'Welcome to Marginalia Trader' : 'Welcome to Marginalia',
    wide: true,
    body: h('div', { class: 'welcome-modal' },
      h('p', {}, 'A reader for PDF, EPUB, MOBI, AZW3, DOCX and web articles — with an AI that can read with you.'),
      keyCard({ onDone: () => { settings.onboarded = true; m.close() } }),
      h('div', { class: 'row end' }, h('button', { class: 'link', onclick: () => { settings.onboarded = true; m.close() } }, 'Skip for now — I’ll add it later'))),
    onClose: () => { settings.onboarded = true },
  })
}

/** Small status chip for top bars: shows whether AI is connected. */
export function aiChip() {
  const el = h('button', { class: 'ai-chip', onclick: () => openKeyModal() })
  const render = () => {
    const ok = hasKey()
    el.classList.toggle('ok', ok)
    el.title = ok ? 'AI connected — click to change key' : 'Add your API key to enable AI'
    el.replaceChildren(h('span', { class: 'dot' }), ok ? icon('key', 14) : h('span', { class: 'chip-label' }, 'Add API key'))
  }
  render()
  requestAnimationFrame(() => { el._seen = true })
  const off = onSettings(k => {
    if (!el.isConnected) { if (el._seen) off(); return }
    if (k === 'apiKey' || k === 'provider') render()
  })
  return el
}

window.addEventListener('marginalia:need-key', () => openKeyModal())
