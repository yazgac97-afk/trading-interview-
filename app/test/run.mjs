// node test/run.mjs : checks every generated question, every card and every sign
import { buildSync } from 'esbuild'; import { spawnSync } from 'child_process'; import { mkdtempSync } from 'fs'; import { tmpdir } from 'os'; import { fileURLToPath } from 'url'
const T = fileURLToPath(new URL('.', import.meta.url)), D = mkdtempSync(tmpdir() + '/qz'); let bad = 0
for (const f of ['questions', 'cards', 'signs', 'history']) { buildSync({ entryPoints: [T + f + '.mjs'], bundle: true, platform: 'node', format: 'esm', outfile: `${D}/${f}.mjs`, inject: [T + 'dom.mjs'], logLevel: 'error' }); const r = spawnSync('node', [`${D}/${f}.mjs`], { encoding: 'utf8', maxBuffer: 1e8 }); const o = (r.stdout + r.stderr).split('\n').filter((x) => x && !/^Warning|FEW|^none /.test(x)); console.log('## ' + f + '\n' + o.slice(0, 60).map((x) => x.slice(0, 300)).join('\n')); if (r.status) bad++; if (/THROW|STEP|ERR=ANS|DUP|NaN|TEX |no sense|no topic|MISSING/.test(o.join('\n'))) bad++ }
process.exit(bad ? 1 : 0)
