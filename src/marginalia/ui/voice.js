// Voice: ask by speaking, hear the answer.
//   Speaking → text:  Android: the phone's speech recogniser (native plugin).  Windows app: Windows voice typing
//   (Win+H, types into the box — Turkish is supported by Windows).  Browser: Web Speech API where available.
//   Text → speech:    Web Speech (Windows voices, e.g. Microsoft Tolga for Turkish) or Android TTS.
import { h, icon, toast } from './dom.js'
import { settings } from '../settings.js'
import { isNative, isElectron } from '../../ai/platform.js'
const registerPlugin = name => globalThis.TMPlugins?.[name] || null

const NativeTTS = isNative ? registerPlugin('TextToSpeech') : null
const NativeVoice = isNative ? registerPlugin('MarginaliaVoice') : null
const hasSynth = () => typeof window.speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined'
const SR = () => window.SpeechRecognition || window.webkitSpeechRecognition

/** BCP-47 tag for the answer language (or the text itself). */
export function langTag(text = '') {
  const l = settings.answerLanguage
  const map = { English: 'en-US', Turkish: 'tr-TR', French: 'fr-FR', Spanish: 'es-ES', Italian: 'it-IT', German: 'de-DE', Portuguese: 'pt-PT', Russian: 'ru-RU', Arabic: 'ar-SA', Dutch: 'nl-NL', Greek: 'el-GR' }
  if (map[l]) return map[l]
  if (/[çğıöşüÇĞİÖŞÜ]/.test(text) || document.documentElement.lang === 'tr') return 'tr-TR'
  return 'en-US'
}

/** Markdown / LaTeX → something a voice can read. */
export function speakable(md) {
  return String(md || '')
    .replace(/```[\s\S]*?```/g, ' (code) ')
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, f) => ' ' + mathWords(f) + ' ')
    .replace(/\$([^$\n]+?)\$/g, (_, f) => mathWords(f))
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s*\|?[-:| ]+\|[-:| ]*$/gm, '')
    .replace(/\|/g, ', ')
    .replace(/^#+\s*/gm, '').replace(/[*_`>#]+/g, '')
    .replace(/\[(p\.|§)\s?\d+\]/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\n{2,}/g, '.\n').replace(/[ \t]+/g, ' ').trim()
}
const mathWords = f => f.replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1 over $2').replace(/\\(sigma|mu|alpha|beta|gamma|delta|lambda|theta|pi|rho|tau|phi|omega|Delta|Sigma)/g, '$1')
  .replace(/\\sqrt\{([^}]*)\}/g, 'root of $1').replace(/\^\{?2\}?/g, ' squared').replace(/\^/g, ' to the ').replace(/_\{?([^}\s]*)\}?/g, ' $1').replace(/\\[a-zA-Z]+/g, ' ').replace(/[{}]/g, '')

const sentences = text => { try { return [...new Intl.Segmenter(undefined, { granularity: 'sentence' }).segment(text)].map(s => s.segment.trim()).filter(Boolean) } catch { return text.split(/(?<=[.!?])\s+/) } }

let token = 0
export let speaking = false
const listeners = new Set()
const notify = () => listeners.forEach(f => { try { f(speaking) } catch {} })
export const onSpeaking = f => { listeners.add(f); return () => listeners.delete(f) }

/** Pick a voice for a language; `alt` picks a different voice (second podcast host). */
export function pickVoice(lang, alt = false) {
  if (!hasSynth()) return null
  const all = speechSynthesis.getVoices()
  const base = lang.slice(0, 2).toLowerCase()
  const same = all.filter(v => v.lang?.toLowerCase().startsWith(base))
  if (!alt && settings.ttsVoice) { const v = all.find(v => v.name === settings.ttsVoice && v.lang?.toLowerCase().startsWith(base)); if (v) return v }
  if (!same.length) return null
  return alt ? (same[1] || same[0]) : same[0]
}

/** Speak text (markdown ok). Resolves when finished or stopped. opts: { lang, rate, voice, onSentence(i, s) } */
export async function speak(text, opts = {}) {
  stopSpeaking()
  const my = ++token
  const plain = speakable(text)
  if (!plain) return
  const lang = opts.lang || langTag(plain)
  const parts = sentences(plain)
  speaking = true; notify()
  try {
    for (let i = 0; i < parts.length; i++) {
      if (my !== token) return
      opts.onSentence?.(i, parts[i])
      await speakOne(parts[i], { ...opts, lang }, my)
    }
  } finally { if (my === token) { speaking = false; notify() } }
}
function speakOne(s, { lang, rate, voice }, my) {
  return new Promise(res => {
    if (hasSynth() && !isNative) {
      const u = new SpeechSynthesisUtterance(s)
      u.rate = rate || +settings.ttsRate || 1
      const v = voice || pickVoice(lang)
      if (v) u.voice = v
      u.lang = v?.lang || lang
      u.onend = u.onerror = () => res()
      speechSynthesis.speak(u)
      // Chrome sometimes never fires onend → poll
      const t = setInterval(() => { if (my !== token || !speechSynthesis.speaking) { clearInterval(t); setTimeout(res, 50) } }, 400)
    } else if (NativeTTS) NativeTTS.speak({ text: s, lang, rate: rate || +settings.ttsRate || 1 }).then(res, res)
    else res()
  })
}
export function stopSpeaking() {
  token++
  if (hasSynth()) speechSynthesis.cancel()
  NativeTTS?.stop?.().catch(() => {})
  if (speaking) { speaking = false; notify() }
}
export const canSpeak = () => hasSynth() || !!NativeTTS

/** 🔊 button: reads get() aloud; click again to stop. */
export function speakButton(get, { label = '' } = {}) {
  const b = h('button', { class: 'mini-btn speak-btn', title: 'Listen — read this answer aloud (click again to stop)' }, icon('volume', 13), label ? ' ' + label : '')
  let mine = false
  b.onclick = async () => {
    if (mine && speaking) { stopSpeaking(); return }
    mine = true; b.classList.add('on')
    await speak(get())
    mine = false; b.classList.remove('on')
  }
  onSpeaking(on => { if (!on) { b.classList.remove('on'); mine = false } })
  if (!canSpeak()) b.hidden = true
  return b
}

// ---------------------------------------------------------------- speech → text
export const canListen = () => !!NativeVoice || isElectron || !!SR()

/**
 * Listen once. Resolves with the recognised text ('' if nothing).
 * Electron: opens Windows voice typing into the focused field and resolves with null (the text is typed in).
 */
export async function listen({ lang = langTag(), onPartial, input } = {}) {
  if (NativeVoice) {
    const r = await NativeVoice.listen({ lang, prompt: lang.startsWith('tr') ? 'Sorunu söyle…' : 'Ask your question…' })
    return r?.text || ''
  }
  const Rec = SR()
  if (Rec && !isElectron) {
    return new Promise((res, rej) => {
      const r = new Rec()
      r.lang = lang; r.interimResults = true; r.maxAlternatives = 1; r.continuous = false
      let final = ''
      r.onresult = e => { let t = ''; for (const x of e.results) t += x[0].transcript; final = t; onPartial?.(t) }
      r.onerror = e => e.error === 'no-speech' || e.error === 'aborted' ? res(final) : rej(new Error(e.error === 'not-allowed' ? 'Microphone access was blocked' : `Speech recognition: ${e.error}`))
      r.onend = () => res(final)
      r.start()
      listen.stop = () => { try { r.stop() } catch {} }
    })
  }
  if (isElectron && window.marginaliaDesktop?.voiceTyping) {
    input?.focus()
    const ok = await window.marginaliaDesktop.voiceTyping()
    if (!ok) throw new Error('Could not start Windows voice typing — press Win+H yourself')
    return null
  }
  throw new Error('Voice input is not available on this device')
}

/**
 * Microphone button for a text box. Speak → the text lands in the box → sent automatically (onSend).
 * Windows: voice typing types into the box; it is sent after ~2.5 s of silence (or press Enter).
 */
export function micButton(input, { onSend, autoSend = () => settings.voiceAutoSend !== false } = {}) {
  const b = h('button', { class: 'icon-btn mic-btn', title: isElectron ? 'Ask by voice (Windows voice typing, Win+H) — speak, it sends when you stop' : 'Ask by voice — speak, it sends when you stop' }, icon('mic', 18))
  if (!canListen()) { b.hidden = true; return b }
  let idle = 0, watching = false
  const stopWatch = () => { watching = false; clearTimeout(idle); input.removeEventListener('input', onInput); b.classList.remove('on') }
  const onInput = () => { clearTimeout(idle); idle = setTimeout(() => { if (watching && input.value.trim() && autoSend()) { stopWatch(); onSend?.() } }, 2500) }
  b.onclick = async () => {
    if (watching) { stopWatch(); listen.stop?.(); return }
    stopSpeaking()
    b.classList.add('on')
    try {
      const before = input.value
      const text = await listen({ input, onPartial: t => { input.value = (before ? before + ' ' : '') + t; input.dispatchEvent(new Event('input')) } })
      if (text === null) { // Windows voice typing: watch the box
        watching = true; input.addEventListener('input', onInput)
        toast('Speak now — Windows voice typing writes into the box and it is sent when you stop', 4000)
        setTimeout(() => { if (watching && !input.value.trim()) stopWatch() }, 30000)
        return
      }
      b.classList.remove('on')
      if (text) { input.value = (before ? before + ' ' : '') + text; input.dispatchEvent(new Event('input')); if (autoSend()) onSend?.() }
    } catch (e) { b.classList.remove('on'); toast(e.message || String(e), 5000) }
  }
  return b
}

/** Small toggle: read every new answer aloud automatically. */
export function voiceReplyToggle() {
  const b = h('button', { class: 'icon-btn voice-reply' + (settings.voiceReply ? ' active' : ''), title: 'Voice answers: read every new AI answer aloud' }, icon('volume', 16))
  b.onclick = () => { settings.voiceReply = !settings.voiceReply; b.classList.toggle('active', settings.voiceReply); if (!settings.voiceReply) stopSpeaking(); toast(settings.voiceReply ? 'Voice answers on — new answers are read aloud' : 'Voice answers off') }
  if (!canSpeak()) b.hidden = true
  return b
}
