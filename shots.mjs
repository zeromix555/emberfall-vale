// shots.mjs — 4 entry screenshots + full quest-chain playtest, headless Chrome/CDP.
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const CHROME = '/home/hatch/.cache/puppeteer/chrome-headless-shell/linux-157.0.8103.78/chrome-headless-shell-linux64/chrome-headless-shell';
const DIR = '/home/hatch/workspace/makefun/best-open-world-game-20261224-0000-entry';
const BASE = 'http://127.0.0.1:8918/index.html';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox',
  '--remote-debugging-port=9334', '--window-size=1280,800', 'about:blank'], { stdio: 'ignore' });
async function target() {
  for (let i = 0; i < 40; i++) {
    try { const l = await (await fetch('http://127.0.0.1:9334/json/list')).json();
      const p = l.find((t) => t.type === 'page'); if (p) return p; } catch {}
    await sleep(400);
  } throw new Error('no CDP target');
}
const page = await target();
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map(); const errors = [];
ws.onmessage = (e) => { const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id);
    m.error ? rej(new Error(m.error.message)) : res(m.result); }
  if (m.method === 'Runtime.exceptionThrown') errors.push(JSON.stringify(m.params.exceptionDetails).slice(0, 300));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(m.params.entry.text);
};
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400)); return r.result.value; };
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
async function go(url) { await send('Page.navigate', { url }); await sleep(1100); }
async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
  const buf = Buffer.from(r.data, 'base64');
  writeFileSync(`${DIR}/screenshots/${name}`, buf);
  console.log(name, buf.length, 'bytes');
}
for (const [name, q] of [['1-cover.jpg','cover'],['2-map.jpg','map'],['3-drive.jpg','drive'],['4-beacon.jpg','beacon']]) {
  await go(`${BASE}?shot=${q}`); await shot(name);
}
await go(BASE);
const result = await ev(`(async () => {
  const g = window.__game, G = g.G, log = [];
  const wait = (ms) => new Promise(r => setTimeout(r, ms));
  const key = (k, type='keydown') => window.dispatchEvent(new KeyboardEvent(type, { key: k }));
  log.push('title screen: ' + G.screen);
  key('Enter'); log.push('after Enter: ' + G.screen + ' quest ' + G.quest);
  // walk east with real keys
  const x0 = G.p.x; key('d'); await wait(600); key('d','keyup');
  log.push('walked east: ' + Math.round(G.p.x - x0) + 'px');
  // talk to Mira
  g.teleport(1120, 1720); g.interact(); log.push('mira dialogue: ' + !!G.dialogue + ' quest ' + G.quest);
  g.interact();
  // gather 3 crystals by standing on them
  for (const c of G.crystals.slice(0,3)) { g.teleport(c.x, c.y); await wait(180); }
  log.push('crystals ' + G.crystalsGot + ' quest ' + G.quest);
  g.teleport(1120, 1720); g.interact(); g.interact();
  log.push('back to mira, quest ' + G.quest);
  // drive the cart
  g.teleport(G.cart.x + 40, G.cart.y); g.interact();
  log.push('driving: ' + G.driving);
  const cx0 = G.cart.x; key('w'); await wait(900); key('w','keyup');
  log.push('cart moved: ' + Math.round(G.cart.x - cx0) + 'px speed ' + Math.round(G.cart.speed));
  g.interact(); log.push('hopped off: ' + !G.driving);
  // Wren, beacons, festival
  g.teleport(400, 740); g.interact(); g.interact();
  log.push('wren, quest ' + G.quest);
  for (const b of [[2350,600],[3500,1190],[1800,2440]]) { g.teleport(b[0], b[1]); g.interact(); }
  log.push('beacons ' + G.beaconsLit.length + '/3 quest ' + G.quest);
  g.teleport(3150, 900); g.interact();
  log.push('festival screen: ' + G.screen + ' quest ' + G.quest + ' coins ' + G.coins + ' discovered ' + G.discovered.size);
  key('Enter'); log.push('free roam: ' + G.screen);
  key('m'); log.push('map open: ' + G.mapOpen); key('m');
  return log.join('\\n');
})()`);
console.log('PLAYTEST\n' + result);
console.log('page errors:', errors.length ? errors.join(' | ') : 'none');
ws.close(); chrome.kill();
