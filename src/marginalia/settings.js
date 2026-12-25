// Persistent user settings (localStorage). The API key is kept in the OS keychain
// (Electron safeStorage) on desktop, and in app-private storage on Android/web.
const KEY = 'marginalia.settings.v1'
const SECRET_FIELDS = ['apiKey']

const defaults = {
  theme: 'sepia',            // light | sepia | dark
  warmth: 0,                 // 0..100 warm-light overlay
  dim: 0,                    // 0..80 dimming overlay
  fontSize: 19,
  lineHeight: 1.6,
  fontFamily: 'publisher',   // publisher | serif | sans | mono | dyslexic
  justify: true,
  hyphenate: true,
  flow: 'paginated',         // paginated | scrolled
  animated: true,            // page-turn animation
  backdrop: 'dark',          // dark | white | theme — area around the page
  backdropV: 2,
  margin: 48,
  maxWidth: 720,
  columns: 'auto',           // auto | 1
  brightness: 100,           // 8.0: page brightness % (filter)
  contrast: 100,             // 8.0: page contrast %
  paraSpacing: 0,            // 8.0: extra space between paragraphs (em); 0 = book default
  pageShadow: true,
  pdfDark: 'invert',
  articleLayout: 'substack',  // 8.1: web/Substack articles: substack | book
  articleFontSize: 0,        // 0 = Substack default for the screen
  articleFont: 'spectral',         // 8.0.1: PDF pages in dark mode — invert | dim | original          // 8.0: shadow around the page card
  voiceReply: false,         // 8.0: read new AI answers aloud
  provider: 'anthropic',     // anthropic | openai
  apiKey: '',
  model: 'claude-sonnet-5-5',
  fastModel: 'claude-haiku-5-5',
  baseUrl: 'https://api.openai.com/v1',
  answerLanguage: 'English',
  targetLanguage: 'Turkish',
  translatePair: 'English>Turkish',
  aiTranslateTo: 'Turkish',
  autoTranslate: false,
  autoDefine: true,
  webSearch: true,
  cacheAI: true,
  saveWords: false,           // add looked-up words to the vocabulary builder
  ttsRate: 1,
  ttsVoice: '',
  onboarded: false,
  libSort: 'recent',         // recent | title | author | progress | added
  libView: 'grid',           // grid | list
  libShelf: 'all',
  libType: 'any',
  snipLang: 'Auto',          // answer language for area-grab tools
  snipAutoCopy: true,        // Image → Text result goes straight to the clipboard (OneNote-ready)
  snipAutoRun: 'none',       // none | img2text | purpose | explain — run automatically after a grab
  snipHold: true,            // press-and-hold on the page starts an area grab
  grabOpens: 'panel',       // 8.8.6: after grabbing an area → the side AI panel (Topic) opens; 'popup' = the old menu on the page
  touchHold: 'grab',         // 8.5 phones: long-press + drag stretches a box ('select' = the phone's own text selection)
  docTarget: 'Turkish',
  onenoteClientId: '', onenoteTenant: 'common', onenoteTarget: null, onenoteAuto: false, onenoteMath: 'image', onenoteNotesSync: 'linked', // Marginalia OneNote      // 8.5: Translate menu — this page, whole documents, the translated PDF
  snipShape: 'box',
  answerLength: 'medium',    // short | medium | long — default length of AI answers
  oneNoteHeadings: 'medium', // 8.8.3: large | medium | small | text — heading size in OneNote / Word copies
  answerSpacing: 'airy', // 8.11.0: airy (default) | compact — line spacing of answers in the app and in OneNote / Word copies
  oneNoteHeadingFont: '', // 8.10.2: font of the headings in OneNote / Word copies ('' = OneNote's own)
  oneNoteMode: 'mathml',     // mathml | latex | picture — how 'Copy for OneNote' puts math on the clipboard          // box | free — shape drawn when grabbing
  snipHotkey: true,          // desktop: Ctrl+Shift+Space grabs any area of the screen
}

let state = { ...defaults }
let stored = {}
try { stored = JSON.parse(localStorage.getItem(KEY) || '{}') } catch {}
Object.assign(state, stored)
if (stored.backdropV !== 2) { state.backdrop = 'dark'; state.backdropV = 2 } // v3 → v4: dark-grey surround by default

const listeners = new Set()
const desktopSecrets = () => window.marginaliaDesktop?.secrets

const persist = () => {
  const copy = { ...state }
  if (desktopSecrets()) for (const f of SECRET_FIELDS) delete copy[f]
  try { localStorage.setItem(KEY, JSON.stringify(copy)) } catch {}
}

export const settings = new Proxy(state, {
  set(t, k, v) {
    t[k] = v
    persist()
    if (SECRET_FIELDS.includes(k)) desktopSecrets()?.set(k, v ?? '')
    for (const fn of listeners) fn(k, v)
    return true
  },
})

/** Load encrypted secrets on desktop (migrates a key previously kept in localStorage). */
export async function loadSecrets() {
  const s = desktopSecrets()
  if (!s) return
  for (const f of SECRET_FIELDS) {
    try {
      const v = await s.get(f)
      if (v) state[f] = v
      else if (state[f]) await s.set(f, state[f])
    } catch {}
  }
  persist()
}

export const onSettings = fn => (listeners.add(fn), () => listeners.delete(fn))
export const hasKey = () => !!(state.apiKey && state.apiKey.trim().length > 8)

export const THEMES = {
  light: { name: 'Light', bg: '#ffffff', fg: '#141414', muted: '#6b6b6b', link: '#1a5fb4', chrome: '#f6f6f6', line: '#e4e4e4' },
  sepia: { name: 'Sepia', bg: '#f4ecd8', fg: '#4b3a2a', muted: '#8a7660', link: '#8a4b12', chrome: '#ece2c9', line: '#dccfb0' },
  paper: { name: 'Paper', bg: '#fbf7ee', fg: '#2b2620', muted: '#7d7468', link: '#7a4a12', chrome: '#f2ecdf', line: '#e3dccb' },
  dark:  { name: 'Dark',  bg: '#141416', fg: '#d8d4cc', muted: '#8d8a84', link: '#8fb8ff', chrome: '#1c1c1f', line: '#2c2c30' },
  black: { name: 'OLED',  bg: '#000000', fg: '#c9c5bd', muted: '#7b776f', link: '#8fb8ff', chrome: '#0b0b0b', line: '#222222' },
}
export const DARK_THEMES = new Set(['dark', 'black'])

export const LANGUAGES = ['English', 'Turkish', 'French', 'Spanish', 'Italian', 'German', 'Portuguese', 'Russian', 'Arabic', 'Chinese', 'Japanese', 'Korean', 'Dutch', 'Greek', 'Persian', 'Hindi']

export const MODELS = {
  anthropic: ['claude-sonnet-5-5', 'claude-sonnet-5-6', 'claude-opus-5-5', 'claude-opus-5-6', 'claude-haiku-5-5', 'claude-fable-5-2'],
  openai: ['gpt-4o', 'gpt-4o-mini'],
}

// 8.1.1: translation pairs Eray picks from (source > target)
export const TRANSLATE_PAIRS = [['English', 'Turkish'], ['English', 'French'], ['English', 'Italian'], ['English', 'Spanish'], ['French', 'Turkish'], ['Italian', 'Turkish'], ['Spanish', 'Turkish']]
const CODE = { English: 'EN', Turkish: 'TR', French: 'FR', Italian: 'IT', Spanish: 'ES' }
export const pairLabel = ([a, b]) => `${a ? (CODE[a] || a) + ' ' : ''}→ ${CODE[b] || b}`
export function currentPair() { const p = String(settings.translatePair || '').split('>'); return TRANSLATE_PAIRS.find(([a, b]) => a === p[0] && b === p[1]) || TRANSLATE_PAIRS[0] }
/** The "into …" instruction for actionPrompt('translate'): whole text, sentence by sentence, from the chosen source language. */
/** 8.5: Turkish translations keep the original of every technical term in parentheses: “türev (derivative)”. */
export const termRule = (tgt = '') => /turk/i.test(tgt) ? `\nTechnical terms: when you translate a technical or specialist term (finance, economics, science, mathematics, law, computing, medicine…) into Turkish, write the Turkish term followed by the original term in parentheses — e.g. “türev (derivative)”, “oynaklık (volatility)”, “getiri eğrisi (yield curve)” — at least the first time it appears in each paragraph. Proper names, tickers, code, numbers, units and formulas stay unchanged.` : ''
export function translateExtra(pair = currentPair()) {
  const [src, tgt] = pair
  return `${tgt}. ${src ? `The source text is ${src}.` : 'Translate from whatever language it is written in.'} Translate ALL of it — every sentence, in order, nothing summarised or left out (a single word or phrase: give its meaning in this context, plus other common meanings on one line)${termRule(tgt)}`
}
