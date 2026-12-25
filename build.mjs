// lessons and menus live in #app, Marginalia's AI in #mg; each stylesheet is fenced into its own half here, so neither can touch the other
import { build } from 'esbuild'
import postcss from 'postcss'
import { copyFileSync, mkdirSync, rmSync, readFileSync } from 'fs'
rmSync('dist', { recursive: true, force: true }); mkdirSync('dist')
const split = s => { const o = []; let d = 0, c = ''; for (const x of s) { if (x === '(' || x === '[') d++; else if (x === ')' || x === ']') d--; if (x === ',' && !d) { o.push(c.trim()); c = '' } else c += x } o.push(c.trim()); return o }
const each = (css, f) => { const r = postcss.parse(css); r.walkRules(x => { if (x.parent.type === 'atrule' && /keyframes$/.test(x.parent.name)) return; const s = [...new Set(split(x.selector).flatMap(f))].filter(Boolean); if (s.length) x.selector = s.join(','); else x.remove() }); return r.toString() }
const ROOT = 'ui-dark|is-dark|spacing-compact|ed-[a-z]+|theme-(?:light|sepia|paper|dark|black)|fw-detached-body'
const STATE = /^\.(phone|hasmenu|aidock|narrow|roomy|kbd|nopage)(?![\w-])/
const app = s => s.startsWith('.drawer') ? ['#app' + s] : STATE.test(s) ? app('html' + s) : /^(:root|html|body|\[data-)/.test(s) ? [s.replace(/^((?::root|html|body|\[data-[^\]]*\])(?:[.:[][^\s>+~]*)*)([\s>+~].*)$/, '$1 #app$2')] : [`#app ${s}`]
const mg = s => { let x = s.replace(/^:root/, '.mg').replace(/^(?:html|body)(?=[.:[\s]|$)/, '.mg'); if (x === '#app') return []; x = x.replace(/^#app /, '.mg '); const m = new RegExp(`^\\.(?:${ROOT})\\b`).test(x); return [x.startsWith('.mg') ? x : m ? '.mg' + x : `.mg ${x}`] }
const fence = { name: 'fence', setup(b) {
  b.onLoad({ filter: /src\/style\.css$/ }, a => ({ contents: each(readFileSync(a.path, 'utf8'), app), loader: 'css' }))
  b.onLoad({ filter: /src\/marginalia\/styles\.css$/ }, a => ({ contents: each(readFileSync(a.path, 'utf8'), mg), loader: 'css' }))
  b.onLoad({ filter: /src\/ai\/ai\.css$/ }, a => ({ contents: each(readFileSync(a.path, 'utf8'), mg), loader: 'css' }))
} }
const c = { bundle: true, minify: true, target: ['chrome105'], loader: { '.woff2': 'file', '.woff': 'empty', '.ttf': 'empty', '.svg': 'dataurl' }, assetNames: 'fonts/[name]', logLevel: 'warning', logOverride: { 'duplicate-object-key': 'silent', 'duplicate-class-member': 'silent' }, plugins: [fence] }
await build({ ...c, entryPoints: ['src/app/app.js'], outfile: 'dist/app.js', format: 'iife', charset: 'utf8' })
await build({ ...c, entryPoints: ['src/all.css'], outfile: 'dist/app.css' })
copyFileSync('src/index.html', 'dist/index.html')
