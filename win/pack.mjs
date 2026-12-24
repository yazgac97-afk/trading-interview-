// Puts the course into the Electron runtime and names the program. Usage: node win/pack.mjs <folder of an Electron win32-x64 runtime> <its exe> <version>
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, renameSync, existsSync } from 'fs'
import { createRequire } from 'module'
import * as ResEdit from 'resedit'
const [, , rt, exe, V] = process.argv, asar = createRequire(process.env.TOOLS || process.cwd() + '/package.json')('@electron/asar'), N = 'Trader Math Course', B = 'out/win/' + N, A = 'out/win/app'
rmSync('out/win', { recursive: true, force: true }); mkdirSync(A, { recursive: true }); cpSync(rt, B, { recursive: true })
for (const f of ['resources/app.asar', 'resources/app-update.yml', 'resources/elevate.exe', 'resources/app.asar.unpacked']) rmSync(`${B}/${f}`, { recursive: true, force: true })
cpSync('win/app', A, { recursive: true }); cpSync('dist', A + '/www', { recursive: true }); cpSync('win/icon.png', A + '/icon.png'); writeFileSync(A + '/package.json', JSON.stringify({ name: 'trader-math-course', productName: N, version: V, main: 'main.js' }))
await asar.createPackage(A, B + '/resources/app.asar'); renameSync(`${B}/${exe}`, `${B}/${N}.exe`)
const pe = ResEdit.NtExecutable.from(readFileSync(`${B}/${N}.exe`), { ignoreCert: true }), res = ResEdit.NtExecutableResource.from(pe), ico = ResEdit.Data.IconFile.from(readFileSync('win/icon.ico'))
const g = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries); ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, g[0]?.id ?? 1, g[0]?.lang ?? 1033, ico.icons.map(i => i.data))
for (const vi of ResEdit.Resource.VersionInfo.fromEntries(res.entries)) { const v = [...V.split('.').map(Number), 0]; vi.setFileVersion(...v); vi.setProductVersion(...v); for (const l of vi.getAllLanguagesForStringValues()) vi.setStringValues(l, { ProductName: N, FileDescription: N, InternalName: N, OriginalFilename: N + '.exe', CompanyName: 'Eray Yazgaç', LegalCopyright: '', FileVersion: V, ProductVersion: V }); vi.outputToResourceEntries(res.entries) }
res.entries = res.entries.filter(e => !(typeof e.type === 'string' && /integrity/i.test(e.type) || /electronasar/i.test(String(e.id)))); res.outputResource(pe); writeFileSync(`${B}/${N}.exe`, Buffer.from(pe.generate()))
writeFileSync(`${B}/Read me first.txt`, `Trader Math Course ${V}\r\n\r\n1. Extract the whole folder.\r\n2. Start "Trader Math Course.exe".\r\n\r\nIf Windows shows "Windows protected your PC", choose "More info" and "Run anyway": the program is not signed with a paid certificate.\r\n\r\nYour progress is kept in your Windows user folder, not in this folder. To update, delete this folder and extract the new one.\r\n`)
console.log('packed', B, existsSync(`${B}/resources/app.asar`))
