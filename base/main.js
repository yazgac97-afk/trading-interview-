// The Windows window around the course page. The lessons are local; only the AI (and the picture search in it) goes to the internet.
const { app, BrowserWindow, ipcMain, session, Menu, nativeTheme, screen, shell, safeStorage, clipboard } = require('electron')
const path = require('path'), fs = require('fs')
app.setName('Quantum from Zero'); if (process.env.QZ_DATA) app.setPath('userData', process.env.QZ_DATA)
if (!app.requestSingleInstanceLock()) app.quit()
const file = n => path.join(app.getPath('userData'), n), read = n => { try { return fs.readFileSync(file(n), 'utf8') } catch { return null } }
const write = (n, s) => { try { fs.mkdirSync(app.getPath('userData'), { recursive: true }); fs.writeFileSync(file(n + '.new'), s); fs.renameSync(file(n + '.new'), file(n)) } catch (e) { console.error(e.message) } }
ipcMain.on('load', e => { let s = read('progress.json'); try { JSON.parse(s) } catch { s = read('progress.bak.json') } e.returnValue = s })
let saved = 0; ipcMain.on('save', (e, s) => { if (typeof s === 'string' && s.startsWith('{')) { if (Date.now() - saved > 36e5) { const o = read('progress.json'); if (o) write('progress.bak.json', o); saved = Date.now() } write('progress.json', s) } })
ipcMain.on('load3', e => { let s = read('progress3.json'); try { JSON.parse(s) } catch { s = read('progress3.bak.json') } e.returnValue = s })
let saved3 = 0; ipcMain.on('save3', (e, s) => { if (typeof s === 'string' && s.startsWith('{')) { if (Date.now() - saved3 > 36e5) { const o = read('progress3.json'); if (o) write('progress3.bak.json', o); saved3 = Date.now() } write('progress3.json', s) } })
let look = ''; ipcMain.on('bg', (_e, c) => { if (/^#[0-9a-f]{6}$/.test(c)) { look = c; win?.setBackgroundColor(c) } })
let win
// the AI key, encrypted by Windows for this user
const vault = () => { try { return JSON.parse(read('secrets.json')) || {} } catch { return {} } }
ipcMain.handle('secret-get', (_e, k) => { const v = vault()[k]; if (!v) return ''; try { return safeStorage.decryptString(Buffer.from(v, 'base64')) } catch { return '' } })
ipcMain.handle('secret-set', (_e, k, v) => { const all = vault(); if (!v) delete all[k]; else if (safeStorage.isEncryptionAvailable()) all[k] = safeStorage.encryptString(String(v)).toString('base64'); else return false; write('secrets.json', JSON.stringify(all)); return true })
// clipboard: text, formatted text with equations, pictures (Electron 45 writes ClipboardItems)
async function put({ text, html, png, raw }) {
  if (typeof clipboard.writeImage !== 'function') {
    const { ClipboardItem } = require('electron'), rec = {}; if (text != null) rec['text/plain'] = String(text); if (html != null) rec['text/html'] = String(html); if (png) rec['image/png'] = new Blob([png], { type: 'image/png' }); if (raw) for (const [f, b] of Object.entries(raw)) rec[`electron application/osclipboard;format="${f}"`] = new Blob([b])
    try { await clipboard.write([new ClipboardItem(rec)]) } catch (e) { if (!raw) throw e; await put({ text, html, png }) }
  } else { const { nativeImage } = require('electron'), d = {}; if (text != null) d.text = String(text); if (html != null) d.html = String(html); if (png) d.image = nativeImage.createFromBuffer(png); clipboard.write(d) }
  return true
}
ipcMain.handle('copy-text', (_e, t) => put({ text: t ?? '' })); ipcMain.handle('read-text', async () => await clipboard.readText()); ipcMain.handle('copy-rich', (_e, html, text) => put({ html, text }))
ipcMain.handle('copy-image', (_e, url) => { const { nativeImage } = require('electron'); return put({ png: /^data:image\/png/.test(url) ? Buffer.from(String(url).split(',')[1] || '', 'base64') : nativeImage.createFromDataURL(url).toPNG() }) })
ipcMain.handle('copy-mathml', (_e, m, tex) => put({ html: `<p>${m}</p>`, text: tex ? `$$${tex}$$` : m, raw: process.platform === 'win32' ? { 'MathML Presentation': Buffer.concat([Buffer.from('<?xml version="1.0" encoding="UTF-8"?>' + m, 'utf8'), Buffer.from([0])]) } : null }))
// a picture of an area of this window, exactly as it is on the screen (for the AI)
ipcMain.handle('capture', async (_e, r) => { const z = win.webContents.getZoomFactor(), n = v => Math.round(v * z); return (await win.webContents.capturePage({ x: n(r.x), y: n(r.y), width: Math.max(1, n(r.width)), height: Math.max(1, n(r.height)) })).toDataURL() })
ipcMain.handle('voice-typing', () => { // Windows' own voice typing, the same as pressing Win+H
  if (process.platform !== 'win32') return false; win?.focus()
  const ps = 'Add-Type -Namespace W -Name K -MemberDefinition \'[DllImport("user32.dll")] public static extern void keybd_event(byte b, byte s, uint f, System.UIntPtr e);\'; [W.K]::keybd_event(0x5B,0,0,[UIntPtr]::Zero); [W.K]::keybd_event(0x48,0,0,[UIntPtr]::Zero); [W.K]::keybd_event(0x48,0,2,[UIntPtr]::Zero); [W.K]::keybd_event(0x5B,0,2,[UIntPtr]::Zero)'
  return new Promise(res => require('child_process').execFile('powershell.exe', ['-NoProfile', '-WindowStyle', 'Hidden', '-Command', ps], { windowsHide: true }, e => res(!e)))
})
const outside = u => { if (/^https:\/\//.test(u)) shell.openExternal(u) }
function open() {
  let b = {}; try { b = JSON.parse(read('window.json')) || {} } catch { }
  const d = screen.getDisplayMatching({ x: b.x || 0, y: b.y || 0, width: b.width || 1360, height: b.height || 900 }).workArea, inside = b.x !== undefined && b.x < d.x + d.width - 80 && b.y < d.y + d.height - 80 && b.x + b.width > d.x + 80 && b.y >= d.y - 10
  win = new BrowserWindow({ width: Math.min(b.width || 1360, d.width), height: Math.min(b.height || 900, d.height), ...(inside ? { x: b.x, y: b.y } : {}), minWidth: 380, minHeight: 520, show: false, title: 'Quantum from Zero', backgroundColor: look = /^#[0-9a-f]{6}$/.test(b.bg) ? b.bg : '#f4efec', icon: path.join(__dirname, process.platform === 'win32' ? 'icon.ico' : 'icon.png'), webPreferences: { spellcheck: false, preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false } })
  if (b.max) win.maximize()
  win.once('ready-to-show', () => win.show()); win.on('close', () => { const n = win.getNormalBounds(); write('window.json', JSON.stringify({ ...n, max: win.isMaximized(), bg: look })) })
  win.webContents.setWindowOpenHandler(({ url }) => { outside(url); return { action: 'deny' } }); win.webContents.on('will-navigate', (e, u) => { if (!u.startsWith('file:')) { e.preventDefault(); outside(u) } })
  win.webContents.on('before-input-event', (e, i) => { if (i.type !== 'keyDown') return; const z = win.webContents, c = i.control || i.meta; if (c && i.key === '0') return z.setZoomLevel(0) /* the page does the zooming; this only undoes the whole-window zoom of older versions */; if (i.key === 'F11') win.setFullScreen(!win.isFullScreen()); else if (i.alt && i.key === 'ArrowLeft') z.navigationHistory.goBack(); else if (i.alt && i.key === 'ArrowRight') z.navigationHistory.goForward(); else return; e.preventDefault() })
  win.on('app-command', (e, c) => { if (c === 'browser-backward') win.webContents.navigationHistory.goBack(); if (c === 'browser-forward') win.webContents.navigationHistory.goForward() })
  win.loadFile(path.join(__dirname, 'www', 'index.html'))
}
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus() } })
app.whenReady().then(() => {
  session.defaultSession.setSpellCheckerDictionaryDownloadURL('file:///no-word-lists/'); session.defaultSession.setSpellCheckerLanguages([]); session.defaultSession.setSpellCheckerEnabled(false) // nothing is fetched from the internet
  app.setAppUserModelId('com.eray.quantumfromzero'); Menu.setApplicationMenu(null)
  // no page and no script ever comes from the internet; requests of the AI may go out (https only)
  session.defaultSession.webRequest.onBeforeRequest((d, cb) => cb({ cancel: !(/^(file|devtools|data|blob):/.test(d.url) || (/^https:/.test(d.url) && ['xhr', 'image'].includes(d.resourceType))) }))
  session.defaultSession.webRequest.onHeadersReceived((d, cb) => { const h = d.responseHeaders || {}; if (/^https:/.test(d.url) && d.resourceType === 'xhr') { for (const k of Object.keys(h)) if (/^access-control-allow-(origin|headers|methods)$/i.test(k)) delete h[k]; h['Access-Control-Allow-Origin'] = ['*']; h['Access-Control-Allow-Headers'] = ['*, authorization, content-type, x-api-key, anthropic-version, anthropic-dangerous-direct-browser-access']; h['Access-Control-Allow-Methods'] = ['GET, POST, OPTIONS'] } cb({ responseHeaders: h }) })
  session.defaultSession.setPermissionRequestHandler((w, p, cb) => cb(p === 'clipboard-sanitized-write' || p === 'clipboard-read'))
  open()
})
app.on('window-all-closed', () => app.quit())
