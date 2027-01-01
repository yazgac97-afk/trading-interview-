const { contextBridge, ipcRenderer: R } = require('electron')
contextBridge.exposeInMainWorld('tmDesk', { load: () => R.sendSync('load'), save: s => R.send('save', String(s)), load3: () => R.sendSync('load3'), save3: s => R.send('save3', String(s)), bg: c => R.send('bg', String(c)) })
contextBridge.exposeInMainWorld('marginaliaDesktop', {
  secrets: { get: k => R.invoke('secret-get', k), set: (k, v) => R.invoke('secret-set', k, v) }, copyText: t => R.invoke('copy-text', t), readText: () => R.invoke('read-text'), copyRich: (h, t) => R.invoke('copy-rich', h, t),
  copyImage: u => R.invoke('copy-image', u), copyMathML: (m, t) => R.invoke('copy-mathml', m, t), capture: r => R.invoke('capture', { x: +r.x, y: +r.y, width: +r.width, height: +r.height }), voiceTyping: () => R.invoke('voice-typing'),
})
