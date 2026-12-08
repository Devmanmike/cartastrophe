// Playwright smoke/play test for Cartastrophe. Usage: node tests/play.js [url]
const { chromium } = require('/workspace/pw-tools/node_modules/playwright-core');
const URL = process.argv[2] || 'http://127.0.0.1:8765/index.html';
const OUT = __dirname + '/../screenshots/';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const results = [];
const ok = (name, cond, info = '') => { results.push({ name, pass: !!cond, info }); console.log((cond ? 'PASS ' : 'FAIL ') + name + (info ? '  ' + info : '')); };

async function run(label, ctxOpts, mobile) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(URL);
  await sleep(1200);
  await page.screenshot({ path: OUT + `${label}-title.png` });
  const st = () => page.evaluate(() => { const p = CART.players[0]; return { state: CART.state, x: p && p.x, y: p && p.y, vy: p && p.vy, junk: p && p.junk, junkPts: p && p.junkPts, crashed: p && p.crashed }; });
  if (mobile) await page.tap('#btn1p'); else await page.click('#btn1p');
  await sleep(300);
  ok(`${label}: countdown starts`, (await st()).state === 'countdown');
  if (mobile) ok(`${label}: touch controls visible`, await page.isVisible('#tbL') && await page.isVisible('#tbBoost'));
  await page.waitForFunction(() => CART.state === 'race', null, { timeout: 8000 });
  await sleep(1500);
  const s1 = await st();
  ok(`${label}: cart rolls downhill`, s1.y > 150 && s1.vy > 100, `y=${s1.y.toFixed(0)} vy=${s1.vy.toFixed(0)}`);
  // steer right
  const holdSteer = async (dir, ms) => {
    if (mobile) {
      const box = await page.locator(dir > 0 ? '#tbR' : '#tbL').boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await sleep(ms); await page.mouse.up();
    } else { const k = dir > 0 ? 'ArrowRight' : 'ArrowLeft'; await page.keyboard.down(k); await sleep(ms); await page.keyboard.up(k); }
  };
  const lat = () => page.evaluate(() => { const p = CART.players[0]; return { x: p.x, vx: p.vx }; });
  let a = await lat(); await holdSteer(1, 350); let b = await lat();
  ok(`${label}: steers right`, b.x - a.x > 25 && b.vx > 100, `dx=${(b.x - a.x).toFixed(0)} vx=${b.vx.toFixed(0)}`);
  await sleep(400);
  a = await lat(); await holdSteer(-1, 450); b = await lat();
  ok(`${label}: steers left`, b.vx < -100 && b.x < a.x, `dx=${(b.x - a.x).toFixed(0)} vx=${b.vx.toFixed(0)}`);
  // boost
  const vyA = (await st()).vy;
  const b0 = await page.evaluate(() => CART.players[0].boost);
  if (mobile) { const box = await page.locator('#tbBoost').boundingBox(); await page.mouse.move(box.x + 40, box.y + 40); await page.mouse.down(); }
  else await page.keyboard.down('ArrowUp');
  let boosting = false; for (let i = 0; i < 8; i++) { await sleep(60); boosting = boosting || await page.evaluate(() => CART.players[0].boosting); }
  if (mobile) await page.mouse.up(); else await page.keyboard.up('ArrowUp');
  const b1 = await page.evaluate(() => CART.players[0].boost);
  ok(`${label}: boost works`, boosting, `boosting seen=${boosting} meter ${b0.toFixed(2)}->${b1.toFixed(2)} vyBefore=${vyA.toFixed(0)}`);
  // let autopilot drive to show pickups & finish; screenshot mid-race
  await page.evaluate(() => { CART.autopilot = true; CART.timeScale = 2; });
  await page.waitForFunction(() => CART.players[0].junk >= 2, null, { timeout: 30000 }).catch(() => {});
  await page.evaluate(() => { CART.timeScale = 1; });
  await sleep(700);
  await page.screenshot({ path: OUT + `${label}-gameplay.png` });
  const s2 = await st();
  ok(`${label}: junk collected`, s2.junk > 0 && s2.junkPts > 0, `junk=${s2.junk} pts=${s2.junkPts}`);
  await page.evaluate(() => { CART.timeScale = 3; });
  await page.waitForFunction(() => CART.state === 'results', null, { timeout: 90000 });
  await page.evaluate(() => { CART.timeScale = 1; });
  await sleep(600);
  const res = await page.evaluate(() => CART.results);
  ok(`${label}: race ends with results`, res && res.length === 4 && await page.isVisible('#results'), JSON.stringify(res.map(r => [r.place, r.name, r.total, r.time && +r.time.toFixed(1)])));
  await page.screenshot({ path: OUT + `${label}-results.png` });
  // restart
  if (mobile) await page.tap('#btnAgain'); else await page.click('#btnAgain');
  await sleep(300);
  const s3 = await page.evaluate(() => ({ state: CART.state, y: CART.players[0].y, junk: CART.players[0].junk, hidden: document.getElementById('results').classList.contains('hidden') }));
  ok(`${label}: restart works`, s3.state === 'countdown' && s3.y === 0 && s3.junk === 0 && s3.hidden);
  // Enter key restart path (desktop) / menu
  await page.evaluate(() => { CART.autopilot = false; });
  await page.waitForFunction(() => CART.state === 'race', null, { timeout: 8000 });
  await sleep(2500);
  await page.screenshot({ path: OUT + `${label}-race-start.png` });
  ok(`${label}: no console errors`, errors.length === 0, errors.join(' | '));
  await browser.close();
}

(async () => {
  await run('desktop', { viewport: { width: 1280, height: 800 } }, false);
  await run('phone', { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-A155F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36' }, true);
  const fails = results.filter(r => !r.pass);
  console.log(`\n${results.length - fails.length}/${results.length} passed`);
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
