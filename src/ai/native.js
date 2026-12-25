// What the AI needs from the phone or from Windows: a safe place for the key, the clipboard, speech, sharing.
// Loaded before everything else. In a plain browser nothing of this exists and the web functions are used.
const A = globalThis.TMAndroid, wait = new Map(); let n = 0
globalThis.MG = () => document.getElementById('mg')
// a phone is used by finger, also when it says that a mouse or a pen is connected
globalThis.tmTouch = () => !!A || matchMedia('(pointer:coarse)').matches
if (A?.secret) {
  globalThis.tmNative = (id, ok, v) => { const w = wait.get(id); if (!w) return; wait.delete(id); ok ? w[0](v) : w[1](new Error(v || 'Not available on this phone')) }
  const call = (name, ...a) => new Promise((res, rej) => { const id = String(++n); wait.set(id, [res, rej]); try { A[name](id, ...a) } catch (e) { wait.delete(id); rej(e) } })
  const share = o => call('share', String(o.text || ''), String(o.title || o.name || ''), String(o.base64 || ''), String(o.mime || ''))
  globalThis.marginaliaDesktop = {
    secrets: { get: async k => A.secret(k) || '', set: async (k, v) => A.setSecret(k, v || '') },
    copyText: async t => A.copy(String(t), ''), copyRich: async (html, t) => A.copy(String(t), String(html)), readText: async () => A.paste() || '',
    // pictures on the clipboard, and a picture of an area of the screen (the page asks in its own units, the phone counts pixels)
    ...(A.pictures ? { readPictures: () => call('pictures'), capture: r => { const k = devicePixelRatio, n = v => Math.round(v * k); return call('capture', n(r.x), n(r.y), n(r.width), n(r.height)) } } : {}),
  }
  globalThis.TMPlugins = {
    TextToSpeech: { speak: o => call('speak', o.text, o.lang, +o.rate || 1), stop: async () => A.hush() },
    MarginaliaVoice: { listen: async o => ({ text: await call('listen', o.lang, o.prompt || '') }) },
  }
  globalThis.TMShare = share
}
