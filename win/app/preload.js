const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('tmDesk', { load: () => ipcRenderer.sendSync('load'), save: s => ipcRenderer.send('save', String(s)) })
