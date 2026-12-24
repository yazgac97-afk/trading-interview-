import { createRequire } from 'module'
const req = createRequire('/home/claude/marginalia-trader/package.json'); const { chromium } = req('@playwright/test')
const [, , out, size, theme, ...hashes] = process.argv, [w, h] = size.split('x').map(Number)
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files'] })
const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 500 ? 2 : 1, colorScheme: theme, hasTouch: w < 900, isMobile: w < 900 }), p = await c.newPage(); p.on('pageerror', e => console.log('ERR', e.message, (e.stack || '').split('\n')[1])); p.on('console', m => m.type() === 'error' && console.log('CON', m.text()))
let i = 0
for (const x of hashes) { const [hash, act] = x.split('@'); await p.goto('file:///home/claude/tm-course/dist/index.html#/' + hash); await p.waitForTimeout(350); if (act) { await p.evaluate(act); await p.waitForTimeout(500) } const full = hash.includes('!') ; await p.screenshot({ path: `${out}-${i++}.png`, fullPage: process.env.FULL === '1' }) }
await b.close()
