// The Windows folder: Electron, the app built from src/animus, icon and version in the exe.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'fs'
import { fileURLToPath } from 'url'
import * as RE from 'resedit'
const W = fileURLToPath(new URL('.', import.meta.url)), R = W + '../', V = JSON.parse(readFileSync(R + 'version.json')).version, A = R + 'src/animus', B = `${R}out/Animus ${V}`
if (JSON.parse(readFileSync(A + '/package.json')).version !== V) throw new Error('the source has another version')
rmSync(R + 'out', { recursive: true, force: true }); mkdirSync(R + 'out'); cpSync(W + 'node_modules/electron/dist', B, { recursive: true }); rmSync(B + '/resources/default_app.asar', { force: true }); renameSync(B + '/electron.exe', B + '/Animus.exe')
const app = B + '/resources/app'; mkdirSync(app + '/app', { recursive: true }); for (const f of ['main.js', 'preload.js', 'icon.ico']) cpSync(`${A}/desktop/${f}`, `${app}/${f}`); writeFileSync(app + '/package.json', JSON.stringify({ ...JSON.parse(readFileSync(A + '/desktop/package.json')), version: V })); cpSync(A + '/dist/index.html', app + '/app/index.html')
const pe = RE.NtExecutable.from(readFileSync(B + '/Animus.exe'), { ignoreCert: true }), res = RE.NtExecutableResource.from(pe), ico = RE.Data.IconFile.from(readFileSync(A + '/desktop/icon.ico')), g = RE.Resource.IconGroupEntry.fromEntries(res.entries)
RE.Resource.IconGroupEntry.replaceIconsForResource(res.entries, g[0]?.id ?? 1, g[0]?.lang ?? 1033, ico.icons.map((i) => i.data))
for (const vi of RE.Resource.VersionInfo.fromEntries(res.entries)) { const v = [...V.split('.').map(Number), 0]; vi.setFileVersion(...v); vi.setProductVersion(...v); for (const l of vi.getAllLanguagesForStringValues()) vi.setStringValues(l, { ProductName: 'Animus', FileDescription: 'Animus', InternalName: 'Animus', OriginalFilename: 'Animus.exe', CompanyName: 'Eray Yazgaç', LegalCopyright: '', FileVersion: V, ProductVersion: V }); vi.outputToResourceEntries(res.entries) }
res.outputResource(pe); writeFileSync(B + '/Animus.exe', Buffer.from(pe.generate())); writeFileSync(B + '/OKUBENI.txt', '\ufeff' + readFileSync(W + 'okubeni.txt', 'utf8').replaceAll('{V}', V).replace(/\r?\n/g, '\r\n')); console.log('packed', B)
