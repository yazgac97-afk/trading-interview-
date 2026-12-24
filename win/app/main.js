// The Windows window around the course page. Everything is local: no page is loaded from the internet.
const { app, BrowserWindow, ipcMain, session, Menu, nativeTheme, screen } = require('electron')
const path = require('path'), fs = require('fs')
app.setName('Trader Math Course'); if (process.env.TMC_DATA) app.setPath('userData', process.env.TMC_DATA)
if (!app.requestSingleInstanceLock()) app.quit()
const file = n => path.join(app.getPath('userData'), n), read = n => { try { return fs.readFileSync(file(n), 'utf8') } catch { return null } }
const write = (n, s) => { try { fs.mkdirSync(app.getPath('userData'), { recursive: true }); fs.writeFileSync(file(n + '.new'), s); fs.renameSync(file(n + '.new'), file(n)) } catch (e) { console.error(e.message) } }
ipcMain.on('load', e => { let s = read('progress.json'); try { JSON.parse(s) } catch { s = read('progress.bak.json') } e.returnValue = s })
let saved = 0; ipcMain.on('save', (e, s) => { if (typeof s === 'string' && s.startsWith('{')) { if (Date.now() - saved > 36e5) { const o = read('progress.json'); if (o) write('progress.bak.json', o); saved = Date.now() } write('progress.json', s) } })
let win
function open() {
  let b = {}; try { b = JSON.parse(read('window.json')) || {} } catch { }
  const d = screen.getDisplayMatching({ x: b.x || 0, y: b.y || 0, width: b.width || 1360, height: b.height || 900 }).workArea, inside = b.x !== undefined && b.x < d.x + d.width - 80 && b.y < d.y + d.height - 80 && b.x + b.width > d.x + 80 && b.y >= d.y - 10
  win = new BrowserWindow({ width: Math.min(b.width || 1360, d.width), height: Math.min(b.height || 900, d.height), ...(inside ? { x: b.x, y: b.y } : {}), minWidth: 380, minHeight: 520, show: false, title: 'Trader Math Course', backgroundColor: nativeTheme.shouldUseDarkColors ? '#131b26' : '#eaeff5', icon: path.join(__dirname, 'icon.png'), webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false } })
  if (b.max) win.maximize()
  win.once('ready-to-show', () => win.show()); win.on('close', () => { const n = win.getNormalBounds(); write('window.json', JSON.stringify({ ...n, max: win.isMaximized() })) })
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); win.webContents.on('will-navigate', (e, u) => { if (!u.startsWith('file:')) e.preventDefault() })
  win.webContents.on('before-input-event', (e, i) => { if (i.type !== 'keyDown') return; const z = win.webContents, c = i.control || i.meta; if (c && (i.key === '+' || i.key === '=')) z.setZoomLevel(Math.min(3, z.getZoomLevel() + 0.5)); else if (c && i.key === '-') z.setZoomLevel(Math.max(-3, z.getZoomLevel() - 0.5)); else if (c && i.key === '0') z.setZoomLevel(0); else if (i.key === 'F11') win.setFullScreen(!win.isFullScreen()); else if (i.alt && i.key === 'ArrowLeft') z.navigationHistory.goBack(); else if (i.alt && i.key === 'ArrowRight') z.navigationHistory.goForward(); else return; e.preventDefault() })
  win.on('app-command', (e, c) => { if (c === 'browser-backward') win.webContents.navigationHistory.goBack(); if (c === 'browser-forward') win.webContents.navigationHistory.goForward() })
  win.loadFile(path.join(__dirname, 'www', 'index.html'))
}
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus() } })
app.whenReady().then(() => {
  app.setAppUserModelId('com.eray.tradermathcourse'); Menu.setApplicationMenu(null)
  session.defaultSession.webRequest.onBeforeRequest((d, cb) => cb({ cancel: !/^(file|devtools|data|blob):/.test(d.url) }))
  session.defaultSession.setPermissionRequestHandler((w, p, cb) => cb(p === 'clipboard-sanitized-write'))
  open()
})
app.on('window-all-closed', () => app.quit())
