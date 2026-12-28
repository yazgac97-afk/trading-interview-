/**
 * Trading Interview — Electron shell for Windows. Loads the bundled web app from dist/.
 * Hardened: context isolation + sandbox, no Node in the renderer, navigation locked to the
 * bundled files, external links open in the system browser, single instance, window size remembered.
 * Everything runs offline; progress lives in Chromium storage under the app's userData folder.
 */
const { app, BrowserWindow, shell, ipcMain, screen, session, safeStorage, Menu } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

 ['disable-component-update', 'disable-background-networking', 'disable-domain-reliability', 'no-pings'].forEach((f) => app.commandLine.appendSwitch(f));

// The app was called "Spread Desk" before it became "Trading Interview". Chromium storage (all progress) lives in
// the userData folder, whose default name follows the product name. Pin it to the original folder so the rename
// never hides existing history.
app.setPath('userData', path.join(app.getPath('appData'), 'Spread Desk'));

// Disk backups written by the renderer (rotating, newest 14 kept) in userData/backups.
const backupDir = () => path.join(app.getPath('userData'), 'backups');
ipcMain.handle('ti:backup-save', (_e, json) => {
  try {
    if (typeof json !== 'string' || json.length > 200e6) return { ok: false };
    fs.mkdirSync(backupDir(), { recursive: true });
    const name = `trading-interview-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    fs.writeFileSync(path.join(backupDir(), name), json);
    const files = fs.readdirSync(backupDir()).filter((f) => f.endsWith('.json')).sort();
    for (const f of files.slice(0, Math.max(0, files.length - 14))) fs.unlinkSync(path.join(backupDir(), f));
    return { ok: true, name, dir: backupDir() };
  } catch (err) { return { ok: false, err: String(err) }; }
});
ipcMain.handle('ti:backup-list', () => { try { return fs.readdirSync(backupDir()).filter((f) => f.endsWith('.json')).sort().reverse(); } catch { return []; } });
ipcMain.handle('ti:backup-read', (_e, name) => {
  try { if (!/^trading-interview-[\w-]+\.json$/.test(name)) return null; return fs.readFileSync(path.join(backupDir(), name), 'utf8'); } catch { return null; }
});
ipcMain.handle('ti:backup-dir', () => backupDir());

// ---------- optional AI assistant: providers, keys, streaming (see ai.cjs) ----------
require('./ai.cjs').register();

const APP_ROOT = path.join(__dirname, '..', 'dist');
const INDEX = path.join(APP_ROOT, 'index.html');

const stateFile = (name = 'main') => path.join(app.getPath('userData'), name === 'main' ? 'window-state.json' : `window-state-${name}.json`);
function loadBounds(name = 'main') {
  try {
    const b = JSON.parse(fs.readFileSync(stateFile(name), 'utf8'));
    if ([b.width, b.height].every((n) => Number.isFinite(n) && n >= 380 && n <= 10000)) {
      // a monitor that was unplugged: only reuse the position if it is still on a connected display
      if (Number.isFinite(b.x) && Number.isFinite(b.y)) {
        const on = screen.getAllDisplays().some((d) => { const w = d.workArea; return b.x + 80 > w.x && b.y + 40 > w.y && b.x < w.x + w.width - 80 && b.y < w.y + w.height - 40; });
        if (!on) { delete b.x; delete b.y; b.maximized = false; }
      }
      return b;
    }
  } catch { /* first run */ }
  return name === 'main' ? { width: 1440, height: 920 } : { width: 560, height: 860 };
}
function saveBounds(win, name = 'main') {
  try { fs.writeFileSync(stateFile(name), JSON.stringify({ ...win.getNormalBounds(), maximized: win.isMaximized(), zoom: win.webContents.getZoomFactor() })); } catch { /* ignore */ }
}
// Zoom (3.3.6): Ctrl + / Ctrl − / Ctrl 0, Ctrl + mouse wheel or touchpad pinch, and the − 100% + buttons in the status bar.
// The built-in menu is off (see below), so its zoom accelerators are re-created here. The level is kept per window.
const ZOOMS = [0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3];
function setZoom(wc, z) {
  const v = Math.min(3, Math.max(0.5, Number(z) || 1));
  // Chromium keeps one zoom level per origin, so every app window (main, detached AI) shares it; tell them all
  wc.setZoomFactor(v); for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed()) w.webContents.send('ti:zoom', v); return v;
}
function stepZoom(wc, dir) {
  const z = wc.getZoomFactor();
  if (dir === 0) return setZoom(wc, 1);
  return setZoom(wc, dir > 0 ? (ZOOMS.find((v) => v > z + 0.001) ?? 3) : ([...ZOOMS].reverse().find((v) => v < z - 0.001) ?? 0.5));
}
// 3.3.9: picture of a page area for the AI (the rectangle comes in CSS pixels; the window may be zoomed)
ipcMain.handle('ti:capture', async (e, r) => {
  try {
    const wc = e.sender; const z = wc.getZoomFactor();
    const rect = { x: Math.max(0, Math.round(r.x * z)), y: Math.max(0, Math.round(r.y * z)), width: Math.max(1, Math.round(r.width * z)), height: Math.max(1, Math.round(r.height * z)) };
    const img = await wc.capturePage(rect);
    return img.isEmpty() ? null : img.toDataURL();
  } catch { return null; }
});
ipcMain.handle('ti:zoom', (e, op) => (op === 'in' ? stepZoom(e.sender, 1) : op === 'out' ? stepZoom(e.sender, -1) : op === 'reset' ? stepZoom(e.sender, 0) : e.sender.getZoomFactor()));
const isExternalHttp = (url) => { try { const u = new URL(url); return u.protocol === 'https:' || u.protocol === 'http:'; } catch { return false; } };
const fold = (p) => { const n = path.normalize(p).replace(/^[\\/](?=[A-Za-z]:)/, ''); return process.platform === 'win32' ? n.toLowerCase() : n; };
const isAppFile = (url) => { try { const u = new URL(url); return u.protocol === 'file:' && fold(decodeURIComponent(u.pathname)).startsWith(fold(APP_ROOT)); } catch { return false; } };

const DETACHED = { ai: 'Trading Interview — AI Copilot' }; // the only windows that may be opened from the renderer
const windows = new Map();
function createWindow(name = 'main') {
  const b = loadBounds(name);
  const win = new BrowserWindow({
    width: b.width, height: b.height,
    ...(Number.isFinite(b.x) && Number.isFinite(b.y) ? { x: b.x, y: b.y } : {}),
    minWidth: 380, backgroundColor: '#0E0F11', title: name === 'main' ? 'Trading Interview' : DETACHED[name], autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true,
      allowRunningInsecureContent: false, spellcheck: false,
      backgroundThrottling: false, // real-time games keep their clocks when the window is in the background
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });
  if (b.maximized) win.maximize();
  win.loadFile(INDEX, name === 'main' ? undefined : { hash: `window=${name}` });
  win.webContents.setWindowOpenHandler(({ url }) => { if (isExternalHttp(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (isAppFile(url)) return; e.preventDefault(); if (isExternalHttp(url)) shell.openExternal(url); });
  win.webContents.on('will-attach-webview', (e) => e.preventDefault());
  const wc = win.webContents;
  wc.on('did-finish-load', () => { if (name === 'main') setZoom(wc, Number.isFinite(b.zoom) ? b.zoom : 1); else wc.send('ti:zoom', wc.getZoomFactor()); });
  wc.on('zoom-changed', (_e, dir) => stepZoom(wc, dir === 'in' ? 1 : -1)); // Ctrl + wheel, touchpad pinch
  wc.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown' || !(input.control || input.meta) || input.alt) return;
    const k = input.key, c = input.code;
    if (k === '+' || k === '=' || c === 'NumpadAdd') { e.preventDefault(); stepZoom(wc, 1); }
    else if (k === '-' || k === '_' || c === 'NumpadSubtract') { e.preventDefault(); stepZoom(wc, -1); }
    else if (k === '0' || c === 'Numpad0') { e.preventDefault(); stepZoom(wc, 0); }
  });
  win.on('close', () => saveBounds(win, name));
  windows.set(name, win); win.on('closed', () => { if (windows.get(name) === win) windows.delete(name); });
  return win;
}
// detachable panels (e.g. the AI copilot on a second monitor); one window per panel, focused if already open
ipcMain.handle('ti:open-window', (_e, hash) => {
  const name = String(hash || '').replace(/^#?window=/, '');
  if (!Object.prototype.hasOwnProperty.call(DETACHED, name)) return false;
  const w = windows.get(name);
  if (w && !w.isDestroyed()) { if (w.isMinimized()) w.restore(); w.focus(); return true; }
  createWindow(name); return true;
});

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { const w = windows.get('main') ?? BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
  app.whenReady().then(() => {
    // No built-in menu: its accelerators (Ctrl+R reload, Ctrl+M minimise, Ctrl+W close…) would steal the app's own shortcuts
    Menu.setApplicationMenu(null);
    // Privacy: the app is fully offline. No spell-check dictionary downloads and no network request of any kind
    // leaves the renderer (only the bundled file:// pages load; links open in the system browser instead).
    const ses = session.defaultSession;
    try { ses.setSpellCheckerEnabled(false); ses.setSpellCheckerDictionaryDownloadURL('http://127.0.0.1:9/'); } catch { /* older Electron */ }
    ses.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] }, (_d, cb) => cb({ cancel: true }));
    app.on('web-contents-created', (_e, wc) => wc.session.setPermissionRequestHandler((_wc, _perm, cb) => cb(false)));
    createWindow();
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
