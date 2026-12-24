import { build } from 'esbuild'
import { copyFileSync, mkdirSync, rmSync } from 'fs'
rmSync('dist', { recursive: true, force: true }); mkdirSync('dist')
const c = { bundle: true, minify: true, target: ['chrome100'], loader: { '.woff2': 'file', '.woff': 'empty', '.ttf': 'empty', '.svg': 'dataurl' }, assetNames: 'fonts/[name]', logLevel: 'warning' }
await build({ ...c, entryPoints: ['src/app/app.js'], outfile: 'dist/app.js', format: 'iife', charset: 'utf8' })
await build({ ...c, entryPoints: ['src/style.css'], outfile: 'dist/app.css' })
copyFileSync('src/index.html', 'dist/index.html')
