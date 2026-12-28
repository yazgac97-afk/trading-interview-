// Minimal bridge for the sandboxed renderer: local disk backups, the optional AI assistant and extra windows.
// No other Node access. API keys go in, but are never handed back.
const { contextBridge, ipcRenderer } = require('electron');
const listeners = new Map(); // stream id → { onChunk, onDone, onStatus }
ipcRenderer.on('ti:ai-chunk', (_e, m) => listeners.get(m.id)?.onChunk?.(m.delta));
ipcRenderer.on('ti:ai-status', (_e, m) => listeners.get(m.id)?.onStatus?.(m));
ipcRenderer.on('ti:ai-done', (_e, m) => { const l = listeners.get(m.id); listeners.delete(m.id); l?.onDone?.(m); });
contextBridge.exposeInMainWorld('tiDesktop', {
  saveBackup: (json) => ipcRenderer.invoke('ti:backup-save', json),
  listBackups: () => ipcRenderer.invoke('ti:backup-list'),
  readBackup: (name) => ipcRenderer.invoke('ti:backup-read', name),
  backupDir: () => ipcRenderer.invoke('ti:backup-dir'),
  aiSetKey: (provider, key) => ipcRenderer.invoke('ti:ai-key-set', provider, key),
  aiKeyInfo: (provider) => ipcRenderer.invoke('ti:ai-key-info', provider),
  aiModels: (req) => ipcRenderer.invoke('ti:ai-models', req),
  aiStream: (id, req, onChunk, onDone, onStatus) => { listeners.set(id, { onChunk, onDone, onStatus }); return ipcRenderer.invoke('ti:ai-stream', id, req); },
  aiCancel: (id) => ipcRenderer.invoke('ti:ai-cancel', id),
  aiChat: (req) => ipcRenderer.invoke('ti:ai-chat', req),
  openWindow: (hash) => ipcRenderer.invoke('ti:open-window', hash),
  zoom: (op) => ipcRenderer.invoke('ti:zoom', op),
  capture: (rect) => ipcRenderer.invoke('ti:capture', rect),
  onZoom: (cb) => { const h = (_e, z) => cb(z); ipcRenderer.on('ti:zoom', h); return () => ipcRenderer.removeListener('ti:zoom', h); },
});
