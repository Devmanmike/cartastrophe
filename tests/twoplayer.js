// Quick 2-player (same keyboard) smoke test
const { chromium } = require('/workspace/pw-tools/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto(process.argv[2] || 'http://127.0.0.1:8931/index.html'); await p.click('#btn2p');
  await p.waitForFunction(() => CART.state === 'race', null, { timeout: 8000 });
  await new Promise(r => setTimeout(r, 1000));
  const a = await p.evaluate(() => CART.players.map(c => c.vx));
  await p.keyboard.down('KeyA'); await p.keyboard.down('ArrowRight'); await new Promise(r => setTimeout(r, 300));
  const v = await p.evaluate(() => CART.players.map(c => c.vx));
  await p.keyboard.up('KeyA'); await p.keyboard.up('ArrowRight');
  console.log('players', v.length, 'P1 vx', v[0].toFixed(0), 'P2 vx', v[1].toFixed(0));
  await p.screenshot({ path: __dirname + '/../screenshots/desktop-2p.png' });
  await p.evaluate(() => { CART.timeScale = 4; });
  // let both coast with no input to the end (they may wipe out; catch-up warp keeps them together)
  await p.waitForFunction(() => CART.state === 'results', null, { timeout: 120000 });
  console.log('2P results:', await p.evaluate(() => document.getElementById('rTitle').textContent), 'errors:', errs.length ? errs : 'none');
  console.log(v[0] < -100 && v[1] > 100 && !errs.length ? 'PASS 2P' : 'FAIL 2P');
  await b.close();
})();
