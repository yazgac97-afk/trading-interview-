import { createRequire } from 'module'
const req = createRequire('/home/claude/marginalia-trader/package.json'); const { chromium } = req('@playwright/test')
const URL0 = process.argv[2] || 'file:///home/claude/tm-course/dist/index.html'
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }), errs = []; let ok = 0
const is = (c, m) => { if (c) ok++; else { errs.push(m); console.log('FAIL', m) } }
const open = async (o = {}) => { const c = await b.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true, ...o }), p = await c.newPage(); p.on('pageerror', e => { errs.push(e.message); console.log('ERR', e.message, e.stack?.split('\n')[1]) }); await p.goto(URL0); await p.waitForTimeout(300); return p }
const go = async (p, h) => { await p.evaluate(h => { location.hash = h }, h); await p.waitForTimeout(150) }
const S = p => p.evaluate(() => JSON.parse(JSON.stringify(TM.S())))
let p = await open()
// a whole lesson, part by part
await p.getByText('Start the course').click(); await p.waitForTimeout(200); is(await p.locator('h1').innerText().then(t => /1\.1/.test(t)), 'start opens lesson 1.1')
let k = 0; while (await p.locator('.cn .main').count() && k++ < 20) { await p.locator('.cn .main').click(); await p.waitForTimeout(60) }
is(await p.locator('.q.ex').count() === await p.evaluate(() => TM.LES['fund-1.1'].ex.length), 'exercises shown'); is(await p.locator('.work').count() >= 1, 'worked example shown')
// worked example: wrong, then right
const w = p.locator('.work').first(); while (await w.locator('.wfoot .soft').count()) await w.locator('.wfoot .soft').click()
await w.locator('.num').fill('0.5'); await w.locator('form .main').click(); is((await w.locator('.msg').innerText()).includes('Not this one'), 'wrong blank is refused'); is(await w.innerText().then(t => !t.includes('0.9375')), 'the result is hidden before the answer')
await w.locator('.num').fill('15/16'); await w.locator('form .main').click(); is(await w.locator('.ansok').count() === 1, 'a fraction is accepted and the result appears')
// chart goals, by typing into the value box
await go(p, '#/l/quant-1.2'); await p.locator('.cn .text').click(); const ch = p.locator('.chart').first(); const nv = ch.locator('.cr').nth(1).locator('.nv'); await nv.fill('1.3'); await nv.press('Enter'); await p.waitForTimeout(80); is(await ch.locator('.goals li.on').count() === 1, 'goal is ticked')
await ch.locator('.cr').nth(1).locator('.pm').nth(1).click(); is(await nv.inputValue() === '1.4', 'plus button moves one step'); await ch.locator('header .b').click(); is(await nv.inputValue() === '0', 'reset')
const before = await ch.locator('.res').innerText(); await ch.locator('input[type=range]').first().evaluate(e => { e.value = '2'; e.dispatchEvent(new Event('input', { bubbles: true })) }); is(before !== await ch.locator('.res').innerText(), 'the slider changes the results')
// exercises: number check, solution, rating
await go(p, '#/l/fund-1.8'); await p.locator('.cn .text').click(); const x = p.locator('.q.ex').first(); await x.locator('.num').fill('0,3'); await x.locator('form .main').click(); is(await x.locator('.sol').isVisible() && (await x.innerText()).includes('Your number is in the solution'), 'exercise accepts 0,3 with a comma'); await x.getByText('Got it').click()
const x2 = p.locator('.q.ex').nth(1); await x2.getByText('Show solution').click(); await x2.getByText('Not yet').click(); is(Object.keys((await S(p)).R).some(k => k.startsWith('x:fund-1.8')), 'a missed exercise goes to the review')
// quiz: one right, one wrong, lesson done
await go(p, '#/l/fund-1.1'); const q = await p.evaluate(() => TM.LES['fund-1.1'].quiz.map(q => q.a ?? q.v)); const qs = p.locator('.part').last().locator('.q')
for (let i = 0; i < q.length; i++) { const e = qs.nth(i); if (await e.locator('.op').count()) await e.locator('.op').nth(i === 0 ? (q[i] + 1) % 4 : q[i]).click(); else { await e.locator('.num').fill(String(q[i])); await e.locator('form .main').click() } }
let s = await S(p); is(!!s.L['fund-1.1'].d, 'lesson is done after the quiz'); is(Object.keys(s.R).some(k => k === 'q:fund-1.1:0'), 'a wrong quiz answer goes to the review'); is(await qs.first().locator('.fb.bad').count() === 1 && await qs.first().locator('.op.right').count() === 1, 'wrong answer is explained')
is(Object.keys(s.R).some(k => k.startsWith('h:fund-1.1')), 'memory hook joins the review'); await p.waitForTimeout(250)
await p.reload(); await p.waitForTimeout(300); is(!!(await S(p)).L['fund-1.1'].d, 'progress survives a restart'); is(await p.locator('.fb.bad').count() >= 1, 'answers are still shown after a restart')
// course page
await go(p, '#/c/fund'); is((await p.locator('.ts').first().locator('.sd').innerText()).startsWith('1 '), 'section counts one done'); await p.locator('.course .find').fill('bayes'); is(await p.locator('.tl:visible').count() < 20 && await p.locator('.tl:visible').count() > 0, 'lesson search on the course page')
// drill
await go(p, '#/l/etf-D1'); await p.locator('.mode').nth(2).click(); const dr = await p.evaluate(() => TM.LES['etf-D1'].drill.map(q => q.v)); for (const v of dr) { await p.locator('.run .num').fill(String(v)); await p.locator('.run form .main').click(); await p.locator('.run .rf .main').click() }
is((await p.locator('.score').innerText()).includes('10 of 10'), 'original drill: ten right'); is((await S(p)).L['etf-D1'].dr.ok === 10, 'drill result is saved')
await go(p, '#/c/etf'); await go(p, '#/l/omm-D3'); await p.locator('.mode').first().click(); for (let i = 0; i < 10; i++) { if (await p.locator('.run .op').count()) await p.locator('.run .op').first().click(); else { await p.locator('.run .num').fill('7777'); await p.locator('.run form .main').click() } await p.locator('.run .rf .main').click() } is(await p.locator('.score').count() === 1 && await p.locator('.q .fb').count() >= 5, 'fresh drill ends with the mistakes')
// section test
await go(p, '#/t/fund/0'); await p.getByText('Start the test').click(); for (let i = 0; i < 10; i++) { if (await p.locator('.run .op').count()) await p.locator('.run .op').first().click(); else { await p.locator('.run .num').fill('0.5'); await p.locator('.run form .main').click() } is(await p.locator('.run .fb:visible').count() === 0, 'no answers during a test'); await p.locator('.run .rf .main').click() } is(await p.locator('.score').count() === 1, 'test ends with a score'); is(!!(await S(p)).X['fund:0'], 'test score saved')
// review: bring every card to today
await p.evaluate(() => { for (const r of Object.values(TM.S().R)) r.d = 0 }); await go(p, '#/review'); let c = 0; while (await p.locator('.rev .card,.rev .q').count() && c++ < 150) { if (await p.locator('.rev .q .op').count()) { await p.locator('.rev .op').first().click(); await p.locator('.rev .rf .main').click() } else if (await p.locator('.rev .q .num').count()) { await p.locator('.rev .num').fill('1'); await p.locator('.rev form .main').click(); await p.locator('.rev .rf .main').click() } else { await p.locator('.rev .rf .main').click(); await p.locator('.rev .rf .main').click() } } is(c > 3 && await p.locator('.rev .score').count() === 1, 'review runs to the end (' + c + ' cards)')
// search, settings, language, code to another device
await go(p, '#/search'); await p.locator('.find.big').fill('kelly'); await p.waitForTimeout(100); is(await p.locator('.hit').count() > 3, 'search finds Kelly'); await p.locator('.hit').first().click(); await p.waitForTimeout(150); is(await p.locator('.lesson h1').count() === 1, 'a hit opens the lesson')
await go(p, '#/settings'); await p.getByText('Dark', { exact: true }).click(); is(await p.evaluate(() => document.documentElement.dataset.theme) === 'dark', 'dark theme'); await p.getByText('Türkçe').click(); is(await p.locator('.bn').innerText().then(t => t.includes('Tekrar')), 'Turkish buttons'); await p.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject() }); await p.getByText('İlerlememi kopyala').click(); await p.waitForTimeout(100); const code = await p.locator('textarea').inputValue(); is(code.startsWith('TMC1.'), 'progress code')
const p2 = await open({ viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false }); await go(p2, '#/settings'); await p2.locator('textarea').fill('rubbish'); await p2.getByText('Load progress').click(); is(await p2.locator('.msg.bad').count() === 1, 'a wrong code is refused'); await p2.locator('textarea').fill(code); await p2.getByText('Load progress').click(); is(!!(await S(p2)).L['fund-1.1']?.d, 'progress moves to the other device')
// keyboard and outline on the PC
await go(p2, '#/l/game-2.1'); await p2.keyboard.press('n'); is(await p2.locator('.part').count() === 2, 'n opens the next part'); await p2.keyboard.press('Shift+ArrowRight'); await p2.waitForTimeout(200); is(p2.url().endsWith('game-2.2'), 'shift and right goes to the next lesson'); await p2.locator('.rail .rh button').last().click(); await p2.waitForTimeout(200); is(await p2.locator('.part').last().locator('h2').innerText() === 'Test your knowledge', 'outline jumps to the quiz'); await p2.keyboard.press('Control+k'); await p2.waitForTimeout(150); is(p2.url().endsWith('search'), 'Ctrl K opens the search')
await p2.goBack(); await p2.waitForTimeout(150); is(p2.url().endsWith('game-2.2'), 'back returns to the lesson')
// outline drawer on the phone
await go(p, '#/l/game-2.1'); await p.locator('.out').click(); is(await p.evaluate(() => document.querySelector('#app').classList.contains('drawer')), 'outline opens'); is(await p.evaluate(() => tmBack()) === true, 'back closes the outline first'); is(await p.evaluate(() => tmBack()) === false, 'then back leaves the page')
await go(p, '#/settings'); await p.getByText('Baştan başla').last().click(); await p.getByText('Evet, hepsini sil').click(); is(Object.keys((await S(p)).L).length === 0, 'start over deletes the progress'); is((await S(p)).set.lang === 'tr', 'settings stay')
console.log(ok, 'checks passed,', errs.length, 'failed'); await b.close(); process.exit(errs.length ? 1 : 0)
