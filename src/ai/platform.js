// phone, Windows or browser: the few functions the AI modules ask for
export const isNative = !!globalThis.TMAndroid?.secret, isAndroid = isNative, isElectron = !isNative && !!globalThis.marginaliaDesktop
const blob = (d, type) => { const b = atob(d), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Blob([a], { type }) }
const b64 = s => { const u = new TextEncoder().encode(s); let o = ''; for (let i = 0; i < u.length; i += 0x8000) o += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(o) }
export async function shareImage(url, name = 'picture.png', text) {
  const [head, data] = String(url).split(','), mime = /data:([^;]+)/.exec(head)?.[1] || 'image/png'
  if (globalThis.TMShare) { try { await TMShare({ base64: data, name, mime, text }); return true } catch (e) { console.warn(e) } }
  try { const f = new File([blob(data, mime)], name, { type: mime }); if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], text }); return true } } catch { }
  return false
}
export async function shareText(text, title = 'Trader Math Course') {
  if (globalThis.TMShare) { try { await TMShare({ text, title }); return true } catch (e) { console.warn(e) } }
  try { await navigator.clipboard.writeText(text) } catch { }
  return 'copied'
}
export async function saveTextFile(name, text, mime = 'text/markdown') {
  if (globalThis.TMShare) { try { await TMShare({ base64: b64(text), name, mime }); return true } catch { return false } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: mime })); a.download = name; MG().append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return true
}
