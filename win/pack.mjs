// The Windows folder. First tools/build.py (makes out/app), then: cd win && npm ci && node node_modules/electron/install.js && node pack.mjs
// On another system: npm_config_platform=win32 npm_config_arch=x64 node node_modules/electron/install.js
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, renameSync, readdirSync } from 'fs'
import { fileURLToPath } from 'url'
import asar from '@electron/asar'
import * as RE from 'resedit'
const W = fileURLToPath(new URL('.', import.meta.url)), Q = W + '../', V = JSON.parse(readFileSync(Q + 'package.json')).version, N = 'Quantum from Zero', B = Q + 'out/win/' + N
rmSync(Q + 'out/win', { recursive: true, force: true }); mkdirSync(Q + 'out/win', { recursive: true }); cpSync(W + 'node_modules/electron/dist', B, { recursive: true })
for (const f of ['resources/default_app.asar', 'version']) rmSync(`${B}/${f}`, { force: true })
for (const f of readdirSync(B + '/locales')) if (!/^(en-US|tr|de|fr|es|es-419|it)\.pak$/.test(f)) rmSync(`${B}/locales/${f}`)
renameSync(B + '/LICENSE', B + '/LICENSE.electron.txt'); renameSync(B + '/electron.exe', `${B}/${N}.exe`); await asar.createPackage(Q + 'out/app', B + '/resources/app.asar')
const pe = RE.NtExecutable.from(readFileSync(`${B}/${N}.exe`), { ignoreCert: true }), res = RE.NtExecutableResource.from(pe), ico = RE.Data.IconFile.from(readFileSync(Q + 'base/icon.ico')), g = RE.Resource.IconGroupEntry.fromEntries(res.entries)
RE.Resource.IconGroupEntry.replaceIconsForResource(res.entries, g[0]?.id ?? 1, g[0]?.lang ?? 1033, ico.icons.map(i => i.data))
for (const vi of RE.Resource.VersionInfo.fromEntries(res.entries)) {
  const v = [...V.split('.').map(Number), 0]; vi.setFileVersion(...v); vi.setProductVersion(...v)
  for (const l of vi.getAllLanguagesForStringValues()) vi.setStringValues(l, { ProductName: N, FileDescription: N, InternalName: N, OriginalFilename: N + '.exe', CompanyName: 'Eray Yazgaç', LegalCopyright: '', FileVersion: V, ProductVersion: V })
  vi.outputToResourceEntries(res.entries)
}
res.entries = res.entries.filter(e => !(typeof e.type === 'string' && /integrity/i.test(e.type) || /electronasar/i.test(String(e.id)))); res.outputResource(pe); writeFileSync(`${B}/${N}.exe`, Buffer.from(pe.generate()))
writeFileSync(B + '/Read me first.txt', '\ufeff' + readFileSync(W + 'read-me.txt', 'utf8').replaceAll('{V}', V).replace(/\r?\n/g, '\r\n'))
console.log('packed', B, V)
