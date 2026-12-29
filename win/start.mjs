// Starts the packed program, opens a 3D scene, a lesson and starts again. Usage: node start.mjs <exe> [folder for pictures]
import { _electron } from 'playwright-core'
import { mkdirSync } from 'fs'
const [, , exe, S = 'shots', ...more] = process.argv; mkdirSync(S, { recursive: true }); let bad = 0; const is = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) bad++ }, start = async () => { const a = await _electron.launch({ executablePath: exe, args: more }), p = await a.firstWindow(); await p.waitForSelector('#main h1, #main h2'); return [a, p] }
let [a, p] = await start(); const err = []; p.on('pageerror', e => err.push(e.message)); is((await p.title()).includes('Quantum from Zero'), 'the window opens')
if (await p.locator('.qzstart').count()) { for (let i = 0; i < 3; i++) { await p.locator('.qzstart .op').nth(i ? 0 : 1).click(); await p.waitForTimeout(500) } }
is(await p.evaluate(() => location.hash) === '#/l/math-1.1', 'the first questions lead to the first lesson'); await p.screenshot({ path: S + '/1-lesson.png' })
await p.evaluate(() => { location.hash = '#/lab/orbital' }); let t = ''; for (let i = 0; i < 40 && !/eV/.test(t); i++) { await p.waitForTimeout(500); t = await p.evaluate(() => [...document.querySelectorAll('.l3-read dd')].map(d => d.textContent).join(' | ')) } is(/eV/.test(t), 'a 3D scene runs: ' + t); await p.waitForTimeout(1500); await p.screenshot({ path: S + '/2-scene.png' })
await p.evaluate(() => { location.hash = '#/l/qm-3.5' }); await p.waitForTimeout(1500); is(await p.locator('#main h1').first().innerText() !== '', 'a lesson opens'); await a.close()
;[a, p] = await start(); is(/qm-3\.5/.test(await p.evaluate(() => JSON.stringify(localStorage.getItem('quantum-zero-1')))), 'it remembers the lesson after a restart'); await p.screenshot({ path: S + '/3-home.png' }); is(err.length === 0, 'no errors ' + err.join(' ')); await a.close(); process.exit(bad ? 1 : 0)
