// main.js — Emberfall Vale: loop, input, camera, HUD, map, quests in play.
import { WORLD, LANDMARKS, ROAD, BEACONS, CRYSTALS, PEOPLE, buildProps } from './world-data.js';
import { makeTerrain, drawTree, drawRock, drawHouse, drawLandmark, drawBeacon, drawPerson, drawCart, drawCrystal, drawFeather, drawLampPost } from './render.js';
import { QUESTS, questTarget, questLine } from './quests.js';
import { initAudio, toggleMute, sfx, ambience } from './audio.js';

const cv = document.getElementById('game'), ctx = cv.getContext('2d');
const statusEl = document.getElementById('status');
let W = 1280, H = 800, DPR = 1;
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  cv.width = W * DPR; cv.height = H * DPR;
}
window.addEventListener('resize', resize); resize();

const props = buildProps();
const terrain = makeTerrain(props);
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const G = {
  screen: shot ? 'play' : 'title', // title | play | help | win
  time: 0, clock: 9.2, // hour of day, advances slowly
  p: { x: 1050, y: 1830, vx: 0, vy: 0, dir: 1, moving: false, phase: 0, stamina: 100 },
  cart: { x: 1180, y: 1990, angle: 0, speed: 0, wheel: 0 },
  driving: false,
  cam: { x: 1050, y: 1750 },
  quest: 0, crystalsGot: 0, beaconsLit: [], feathersGot: 0, coins: 0,
  crystals: CRYSTALS.map(c => ({ ...c, got: false })),
  people: PEOPLE.map(p => ({ ...p, tx: p.x, ty: p.y, wait: Math.random() * 3, moving: false, dir: 1, phase: Math.random() * 6 })),
  discovered: new Set(), met: new Set(),
  toast: '', toastT: 0, dialogue: null, mapOpen: false, waypoint: null,
  particles: [], startedAt: performance.now(), finishedAt: 0,
};
const keys = new Set();
let mouse = { x: W/2, y: H/2 };

function toast(msg, dur = 4) { G.toast = msg; G.toastT = dur; statusEl.textContent = msg; }
function burst(x, y, col, n = 22) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28, s = 40 + Math.random() * 150;
    G.particles.push({ x, y, vx: Math.cos(a)*s, vy: Math.sin(a)*s - 70, life: 0.9 + Math.random()*0.6, col, r: 2.5 + Math.random()*3.5 });
  }
}
function nightAmount() {
  const h = G.clock % 24;
  if (h > 6.5 && h < 17.5) return 0;
  if (h >= 17.5 && h < 19.5) return (h - 17.5) / 2;
  if (h >= 19.5 || h < 5) return 1;
  return 1 - (h - 5) / 1.5;
}
function clockLabel() {
  const h = Math.floor(G.clock % 24), m = Math.floor((G.clock % 1) * 60);
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
}

// ---------- interaction ----------
function nearestInteract() {
  const p = G.p;
  if (G.driving) return { kind:'cart', label:'E — hop off the ember cart' };
  if (Math.hypot(p.x - G.cart.x, p.y - G.cart.y) < 95) return { kind:'cart', label:'E — drive the ember cart' };
  for (const b of BEACONS) if (Math.hypot(p.x-b.x, p.y-b.y) < 95 && !G.beaconsLit.includes(b.id))
    return { kind:'beacon', beacon:b, label:`E — light the ${b.name}` };
  for (const person of G.people) if (Math.hypot(p.x-person.x, p.y-person.y) < 85)
    return { kind:'person', person, label:`E — talk to ${person.name}` };
  if (G.quest === 5 && Math.hypot(p.x-3150, p.y-860) < 170) return { kind:'festival', label:'E — join the festival' };
  return null;
}
function advanceQuest(to, msg) {
  G.quest = to; sfx.quest(); burst(G.p.x, G.p.y - 60, '#ffd166', 30);
  toast(msg || `Quest complete! Next: ${QUESTS[to].title}`, 5);
}
function interact() {
  initAudio();
  if (G.dialogue) { G.dialogue = null; return; }
  const it = nearestInteract(); if (!it) return;
  if (it.kind === 'cart') {
    G.driving = !G.driving;
    if (G.driving) { G.p.x = G.cart.x; G.p.y = G.cart.y; sfx.cart(); toast('Driving the ember cart — W/S throttle, A/D steer, E to hop off.'); }
    else { G.p.x = G.cart.x + 60; G.p.y = G.cart.y + 30; G.cart.speed = 0; }
    return;
  }
  if (it.kind === 'beacon') {
    if (G.quest < 4) { toast('The beacon is stacked and ready — but Keeper Wren should bless the lighting first.'); return; }
    G.beaconsLit.push(it.beacon.id); sfx.beacon(); burst(it.beacon.x, it.beacon.y - 160, '#ff9e3d', 42);
    if (G.beaconsLit.length >= 3 && G.quest === 4) advanceQuest(5, 'All three beacons blaze! The road home is lit — return to Castle Emberfall.');
    else toast(`${it.beacon.name} lit! (${G.beaconsLit.length}/3)`);
    return;
  }
  if (it.kind === 'festival') {
    G.quest = 6; G.screen = 'win'; G.finishedAt = performance.now(); sfx.quest();
    burst(3150, 700, '#ffd166', 80); burst(3000, 760, '#ff8fab', 60); burst(3300, 760, '#7fd4c1', 60);
    return;
  }
  if (it.kind === 'person') {
    const person = it.person; G.met.add(person.id); sfx.talk();
    let line = person.line;
    if (person.id === 'mira' && G.quest === 0) { advanceQuest(1, 'Mira needs 3 sun-crystals. Follow the golden marker!'); line = person.line; }
    else if (person.id === 'mira' && G.quest === 2) { advanceQuest(3, 'Mira packs the lamp-oil. Carry it north to Keeper Wren at Gullspire Light.'); line = 'Three perfect crystals! I have ground them into lamp-oil. Take it north to Keeper Wren — the cart will make the road short.'; }
    else if (person.id === 'mira' && G.quest === 1) line = `Crystals glow gold in the meadows, traveller. You have ${G.crystalsGot} of 3.`;
    else if (person.id === 'wren' && G.quest === 3) { advanceQuest(4, 'Wren blesses the oil. Now light the 3 road beacons!'); line = 'Lamp-oil, still warm from Mira\u2019s crystals. Pour a little on each road beacon and light them — north, east and south. Then the vale can celebrate.'; }
    else if (person.id === 'wren' && G.quest < 3) line = 'The great lamp fades, traveller. Mira at Bramble Market knows the remedy — sun-crystals.';
    G.dialogue = { name: person.name, line };
  }
}

// ---------- input ----------
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)) e.preventDefault();
  initAudio();
  if (G.screen === 'title' && (k === 'enter' || k === ' ')) { G.screen = 'play'; G.startedAt = performance.now(); toast('Welcome to Emberfall Vale! Follow the golden quest marker. M opens the map.'); return; }
  if (G.screen === 'win' && (k === 'enter' || k === ' ')) { G.screen = 'play'; toast('Free roam: feathers, friends and sunsets await.'); return; }
  if (k === 'm') { G.mapOpen = !G.mapOpen; return; }
  if (k === 'h' || k === '?') { G.screen = G.screen === 'help' ? 'play' : 'help'; return; }
  if (k === 'escape') { G.mapOpen = false; G.dialogue = null; if (G.screen === 'help') G.screen = 'play'; return; }
  if (k === 'n') { toast(toggleMute() ? 'Sound off' : 'Sound on', 1.6); return; }
  if (k === 'e') { interact(); return; }
  keys.add(k);
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
cv.addEventListener('mousemove', (e) => { mouse = { x: e.clientX, y: e.clientY }; });
cv.addEventListener('click', (e) => {
  initAudio();
  if (G.screen === 'title') { G.screen = 'play'; G.startedAt = performance.now(); return; }
  if (G.screen === 'win') { G.screen = 'play'; return; }
  if (G.mapOpen) { G.mapOpen = false; return; }
  if (G.dialogue) { G.dialogue = null; return; }
  // click sets a waypoint and walks/drives toward it
  const wx = G.cam.x + (e.clientX - W/2), wy = G.cam.y + (e.clientY - H/2);
  G.waypoint = { x: Math.max(40, Math.min(WORLD.w-40, wx)), y: Math.max(40, Math.min(WORLD.h-40, wy)) };
  burst(G.waypoint.x, G.waypoint.y, '#ffffff', 8);
});

// ---------- update ----------
function blocked(x, y) {
  if (x < 50 || y < 60 || x > WORLD.w - 50 || y > WORLD.h - 40) return true;
  for (const h of props.houses) if (Math.abs(x-h.x) < h.w*0.52 && y > h.y-h.w*0.72 && y < h.y+8) return true;
  for (const lm of LANDMARKS) {
    const r = lm.id === 'castle' ? 150 : lm.id === 'market' || lm.id === 'harbor' || lm.id === 'grove' ? 0 : 52;
    if (r && Math.hypot(x-lm.x, y-(lm.y-20)) < r && y < lm.y + 16) return true;
  }
  return false;
}
function update(dt) {
  G.time += dt;
  if (G.screen !== 'play') return;
  G.clock = (G.clock + dt / 55) % 24; // a full day in ~22 minutes
  ambience(G.time, nightAmount());
  if (G.toastT > 0) G.toastT -= dt;
  const p = G.p;
  const up = keys.has('w') || keys.has('arrowup'), dn = keys.has('s') || keys.has('arrowdown');
  const lf = keys.has('a') || keys.has('arrowleft'), rt = keys.has('d') || keys.has('arrowright');
  if (G.driving) {
    const c = G.cart;
    if (up) c.speed = Math.min(520, c.speed + 420*dt);
    else if (dn) c.speed = Math.max(-170, c.speed - 460*dt);
    else c.speed *= Math.pow(0.35, dt);
    const steer = (lf ? -1 : 0) + (rt ? 1 : 0);
    if (Math.abs(c.speed) > 12) c.angle += steer * 1.9 * dt * Math.sign(c.speed) * Math.min(1, Math.abs(c.speed)/240);
    if (G.waypoint && !up && !dn && !lf && !rt) {
      const want = Math.atan2(G.waypoint.y - c.y, G.waypoint.x - c.x);
      let diff = want - c.angle; while (diff > Math.PI) diff -= 6.283; while (diff < -Math.PI) diff += 6.283;
      c.angle += Math.max(-2.2*dt, Math.min(2.2*dt, diff));
      c.speed = Math.min(430, c.speed + 380*dt);
      if (Math.hypot(G.waypoint.x-c.x, G.waypoint.y-c.y) < 70) { G.waypoint = null; }
    }
    const nx = c.x + Math.cos(c.angle) * c.speed * dt;
    const ny = c.y + Math.sin(c.angle) * c.speed * dt * 0.82;
    if (!blocked(nx, ny + 10)) { c.x = nx; c.y = ny; } else c.speed *= 0.4;
    c.wheel += c.speed * dt / 18;
    p.x = c.x; p.y = c.y; p.moving = Math.abs(c.speed) > 20; p.dir = Math.cos(c.angle) >= 0 ? 1 : -1;
    if (Math.abs(c.speed) > 160 && Math.random() < 0.5)
      G.particles.push({ x:c.x - Math.cos(c.angle)*50, y:c.y - 8, vx:-Math.cos(c.angle)*40, vy:-46, life:0.8, col:'rgba(240,240,240,0.8)', r:6+Math.random()*6 });
  } else {
    let mx = (rt?1:0) - (lf?1:0), my = (dn?1:0) - (up?1:0);
    if (!mx && !my && G.waypoint) {
      const dx = G.waypoint.x - p.x, dy = G.waypoint.y - p.y, d = Math.hypot(dx, dy);
      if (d < 26) G.waypoint = null; else { mx = dx/d; my = dy/d; }
    }
    const sprint = (keys.has('shift')) && p.stamina > 2 && (mx || my);
    p.stamina = Math.max(0, Math.min(100, p.stamina + (sprint ? -26 : 15) * dt));
    const sp = sprint ? 335 : 205;
    const len = Math.hypot(mx, my) || 1;
    const nx = p.x + (mx/len) * sp * dt, ny = p.y + (my/len) * sp * dt * 0.86;
    if ((mx || my) && !blocked(nx, p.y)) p.x = nx;
    if ((mx || my) && !blocked(p.x, ny)) p.y = ny;
    p.moving = !!(mx || my);
    if (mx) p.dir = mx > 0 ? 1 : -1;
    if (p.moving && Math.random() < dt * 5) sfx.step();
  }
  // camera follows with lookahead toward the mouse
  const lookX = (mouse.x - W/2) * 0.14, lookY = (mouse.y - H/2) * 0.12;
  G.cam.x += ((p.x + lookX) - G.cam.x) * Math.min(1, dt * 4.5);
  G.cam.y += ((p.y - 40 + lookY) - G.cam.y) * Math.min(1, dt * 4.5);
  G.cam.x = Math.max(W/2 - 120, Math.min(WORLD.w - W/2 + 120, G.cam.x));
  G.cam.y = Math.max(H/2 - 160, Math.min(WORLD.h - H/2 + 120, G.cam.y));
  // people wander around home
  for (const person of G.people) {
    person.wait -= dt;
    const dx = person.tx - person.x, dy = person.ty - person.y, d = Math.hypot(dx, dy);
    if (d > 8) {
      person.x += dx/d * 52 * dt; person.y += dy/d * 52 * dt * 0.86;
      person.moving = true; person.dir = dx >= 0 ? 1 : -1;
    } else {
      person.moving = false;
      if (person.wait <= 0) {
        person.tx = person.home[0] + (Math.random()-0.5) * 340;
        person.ty = person.home[1] + (Math.random()-0.5) * 220;
        person.wait = 2 + Math.random() * 4;
      }
    }
  }
  // pickups
  for (const c of G.crystals) if (!c.got && Math.hypot(p.x-c.x, p.y-c.y) < 56) {
    c.got = true; G.crystalsGot++; sfx.pickup(); burst(c.x, c.y - 30, '#ffca4a', 26);
    if (G.quest === 1 && G.crystalsGot >= 3) advanceQuest(2, 'Three sun-crystals! Return them to Mira at Bramble Market.');
    else toast(`Sun-crystal gathered (${G.crystalsGot}/3)`);
  }
  for (const f of props.feathers) if (!f.got && Math.hypot(p.x-f.x, p.y-f.y) < 50) {
    f.got = true; G.feathersGot++; G.coins += 5; sfx.feather(); burst(f.x, f.y - 24, '#ffffff', 16);
    toast(`Sky-feather found! ${G.feathersGot}/20  (+5 coins)`);
  }
  // discovery
  for (const lm of LANDMARKS) if (!G.discovered.has(lm.id) && Math.hypot(p.x-lm.x, p.y-lm.y) < 300) {
    G.discovered.add(lm.id); sfx.discover(); G.coins += 10;
    toast(`Discovered ${lm.name} — ${lm.blurb} (+10 coins)`, 5);
  }
  // particles
  G.particles = G.particles.filter(pt => (pt.life -= dt) > 0);
  for (const pt of G.particles) { pt.x += pt.vx*dt; pt.y += pt.vy*dt; pt.vy += 190*dt; }
}

// ---------- drawing ----------
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function panel(x, y, w, h, alpha = 0.78) {
  ctx.fillStyle = `rgba(22,34,28,${alpha})`; rr(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,160,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
}
function drawWorld() {
  const night = nightAmount(), t = G.time;
  const ox = W/2 - G.cam.x, oy = H/2 - G.cam.y;
  ctx.fillStyle = '#5d8f52'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(ox, oy);
  ctx.drawImage(terrain, 0, 0);
  // quest route dashes from player to target
  const target = questTarget(G);
  ctx.strokeStyle = 'rgba(255,209,102,0.85)'; ctx.lineWidth = 5; ctx.setLineDash([4, 26]); ctx.lineCap = 'round';
  ctx.lineDashOffset = -t * 60;
  ctx.beginPath(); ctx.moveTo(G.p.x, G.p.y - 10);
  ctx.quadraticCurveTo((G.p.x+target.x)/2, Math.min(G.p.y, target.y) - 130, target.x, target.y - 30); ctx.stroke();
  ctx.setLineDash([]);
  // waypoint flag
  if (G.waypoint) {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(G.waypoint.x, G.waypoint.y); ctx.lineTo(G.waypoint.x, G.waypoint.y - 46); ctx.stroke();
    ctx.fillStyle = '#e85d4a'; ctx.beginPath(); ctx.moveTo(G.waypoint.x, G.waypoint.y - 46);
    ctx.lineTo(G.waypoint.x + 26, G.waypoint.y - 37); ctx.lineTo(G.waypoint.x, G.waypoint.y - 28); ctx.closePath(); ctx.fill();
  }
  // y-sorted scene
  const items = [];
  const inView = (x, y, m = 320) => x + ox > -m && x + ox < W + m && y + oy > -m - 260 && y + oy < H + m;
  for (const tr of props.trees) if (inView(tr.x, tr.y)) items.push({ y: tr.y, f: () => drawTree(ctx, tr, t) });
  for (const r of props.rocks) if (inView(r.x, r.y)) items.push({ y: r.y, f: () => drawRock(ctx, r) });
  for (const h of props.houses) if (inView(h.x, h.y)) items.push({ y: h.y, f: () => drawHouse(ctx, h, night) });
  for (const l of props.lamps) if (inView(l.x, l.y)) items.push({ y: l.y, f: () => drawLampPost(ctx, l, night) });
  for (const lm of LANDMARKS) if (inView(lm.x, lm.y, 620)) items.push({ y: lm.y + (lm.id==='market'||lm.id==='harbor' ? -60 : 4), f: () => drawLandmark(ctx, lm, t, night, G) });
  for (const b of BEACONS) if (inView(b.x, b.y)) items.push({ y: b.y, f: () => drawBeacon(ctx, b, G.beaconsLit.includes(b.id), t, night) });
  for (const c of G.crystals) if (!c.got && inView(c.x, c.y)) items.push({ y: c.y, f: () => drawCrystal(ctx, c, t) });
  for (const f of props.feathers) if (!f.got && inView(f.x, f.y)) items.push({ y: f.y, f: () => drawFeather(ctx, f, t) });
  for (const person of G.people) if (inView(person.x, person.y))
    items.push({ y: person.y, f: () => drawPerson(ctx, person, t, { name: person.name, hat: '#7a5a8a' }) });
  items.push({ y: G.cart.y + 2, f: () => drawCart(ctx, G.cart, t, G.driving) });
  if (!G.driving) items.push({ y: G.p.y + 2, f: () => drawPerson(ctx, G.p, t, { cloak:'#3f7a6a', hat:'#e8a13a', lantern: night > 0.25, name:'You' }) });
  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.f();
  // landmark name plates
  ctx.font = '700 19px system-ui, sans-serif'; ctx.textAlign = 'center';
  for (const lm of LANDMARKS) if (inView(lm.x, lm.y, 700)) {
    const label = lm.name;
    const w = ctx.measureText(label).width + 26;
    const ly = lm.y - (lm.id==='castle' ? 470 : lm.id==='lighthouse' ? 452 : lm.id==='windmill' ? 292 : lm.id==='observatory' ? 330 : 168);
    ctx.fillStyle = 'rgba(22,34,28,0.66)'; rr(lm.x - w/2, ly, w, 32, 16); ctx.fill();
    ctx.fillStyle = '#fff6e0'; ctx.fillText(label, lm.x, ly + 22);
  }
  // quest target beacon of light
  const pulse = 1 + Math.sin(t * 3.4) * 0.14;
  const tg = ctx.createLinearGradient(0, target.y - 260, 0, target.y);
  tg.addColorStop(0, 'rgba(255,209,102,0)'); tg.addColorStop(1, 'rgba(255,209,102,0.5)');
  ctx.fillStyle = tg; ctx.fillRect(target.x - 17*pulse, target.y - 260, 34*pulse, 260);
  ctx.fillStyle = '#ffd166'; ctx.save(); ctx.translate(target.x, target.y - 282 + Math.sin(t*3)*7); ctx.rotate(Math.PI/4);
  ctx.fillRect(-13, -13, 26, 26); ctx.restore();
  ctx.font = '700 16px system-ui, sans-serif';
  const tw = ctx.measureText(target.label).width + 20;
  ctx.fillStyle = 'rgba(90,58,10,0.85)'; rr(target.x - tw/2, target.y - 330 + Math.sin(t*3)*7, tw, 27, 13); ctx.fill();
  ctx.fillStyle = '#ffe9a8'; ctx.fillText(target.label, target.x, target.y - 312 + Math.sin(t*3)*7);
  // particles
  for (const pt of G.particles) { ctx.globalAlpha = Math.min(1, pt.life); ctx.fillStyle = pt.col;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  ctx.restore();
  // day/night tint + vignette
  if (night > 0.02) { ctx.fillStyle = `rgba(18,24,64,${night * 0.42})`; ctx.fillRect(0, 0, W, H); }
  const dusk = Math.max(0, 1 - Math.abs((G.clock % 24) - 18.4) / 1.6);
  if (dusk > 0) { ctx.fillStyle = `rgba(255,140,60,${dusk * 0.13})`; ctx.fillRect(0, 0, W, H); }
  const vg = ctx.createRadialGradient(W/2, H/2, Math.min(W,H)*0.42, W/2, H/2, Math.max(W,H)*0.78);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,20,16,0.34)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}

function drawMinimap() {
  const mw = 232, mh = mw * WORLD.h / WORLD.w, mx = W - mw - 18, my = 18;
  panel(mx - 8, my - 8, mw + 16, mh + 42, 0.82);
  ctx.save(); rr(mx, my, mw, mh, 10); ctx.clip();
  ctx.drawImage(terrain, mx, my, mw, mh);
  const sx = mw / WORLD.w, sy = mh / WORLD.h;
  ctx.strokeStyle = 'rgba(255,209,102,0.95)'; ctx.lineWidth = 2.5; ctx.setLineDash([5, 5]);
  const target = questTarget(G);
  ctx.beginPath(); ctx.moveTo(mx + G.p.x*sx, my + G.p.y*sy); ctx.lineTo(mx + target.x*sx, my + target.y*sy); ctx.stroke();
  ctx.setLineDash([]);
  for (const lm of LANDMARKS) { ctx.fillStyle = '#e85d4a'; ctx.beginPath(); ctx.arc(mx + lm.x*sx, my + lm.y*sy, 3.5, 0, 7); ctx.fill(); }
  for (const b of BEACONS) { ctx.fillStyle = G.beaconsLit.includes(b.id) ? '#ff9e3d' : '#ffffff';
    ctx.beginPath(); ctx.arc(mx + b.x*sx, my + b.y*sy, 3.5, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#ffd166'; ctx.save(); ctx.translate(mx + target.x*sx, my + target.y*sy); ctx.rotate(Math.PI/4);
  ctx.fillRect(-5, -5, 10, 10); ctx.restore();
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#2e6b46'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(mx + G.p.x*sx, my + G.p.y*sy, 6, 0, 7); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#ffe9a8'; ctx.font = '700 14px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`Emberfall Vale  ${clockLabel()}`, mx, my + mh + 24);
  ctx.fillStyle = 'rgba(255,246,224,0.75)'; ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText('M = map', mx + mw - 58, my + mh + 24);
}

function drawHUD() {
  const q = questLine(G), target = questTarget(G);
  const dist = Math.round(Math.hypot(target.x - G.p.x, target.y - G.p.y) / 10);
  panel(18, 18, 392, 104);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166'; ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText(`◆ QUEST ${Math.min(G.quest+1,7)}/7 — ${q.title.toUpperCase()}`, 36, 46);
  ctx.fillStyle = '#fff6e0'; ctx.font = '600 17px system-ui, sans-serif';
  wrapText(q.text, 36, 72, 360, 21, 2);
  ctx.fillStyle = 'rgba(255,246,224,0.8)'; ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText(`➤ ${target.label} · ${dist} m`, 36, 112);
  // stats strip
  panel(18, H - 58, 560, 42, 0.72);
  ctx.fillStyle = '#fff6e0'; ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText(`Coins ${G.coins}    Feathers ${G.feathersGot}/20    Beacons ${G.beaconsLit.length}/3    Places ${G.discovered.size}/8    Met ${G.met.size}/6`, 34, H - 31);
  // stamina
  if (!G.driving) {
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; rr(592, H - 46, 130, 12, 6); ctx.fill();
    ctx.fillStyle = '#9ed08a'; rr(592, H - 46, 130 * G.p.stamina/100, 12, 6); ctx.fill();
    ctx.fillStyle = 'rgba(255,246,224,0.85)'; ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText('sprint', 592, H - 52 + 0);
  }
  // controls
  ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,246,224,0.92)'; ctx.font = '600 14px system-ui, sans-serif';
  panel(W - 468, H - 58, 450, 42, 0.66);
  ctx.fillStyle = 'rgba(255,246,224,0.92)';
  ctx.fillText(G.driving ? 'W/S throttle · A/D steer · E hop off · M map · H help'
    : 'WASD walk · Shift sprint · E talk/drive · click = go there · M map', W - 34, H - 31);
  ctx.textAlign = 'left';
  // compass
  const cx = W/2, cy = 34;
  panel(cx - 150, 14, 300, 40, 0.66);
  ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  const dirs = [['W',-130],['NW',-82],['N',0],['NE',82],['E',130]];
  for (const [d, dx] of dirs) { ctx.fillStyle = d === 'N' ? '#ffd166' : 'rgba(255,246,224,0.85)'; ctx.fillText(d, cx + dx, cy + 5); }
  const ang = Math.atan2(target.y - G.p.y, target.x - G.p.x);
  const compassX = cx + Math.max(-140, Math.min(140, Math.sin(ang + Math.PI/2) * 140));
  ctx.fillStyle = '#ffd166'; ctx.beginPath();
  ctx.moveTo(compassX, 44); ctx.lineTo(compassX - 7, 54); ctx.lineTo(compassX + 7, 54); ctx.closePath(); ctx.fill();
  ctx.textAlign = 'left';
  // interact prompt
  const it = nearestInteract();
  if (it && !G.dialogue) {
    ctx.font = '700 17px system-ui, sans-serif';
    const w = ctx.measureText(it.label).width + 36;
    panel(W/2 - w/2, H - 128, w, 40, 0.88);
    ctx.fillStyle = '#ffe9a8'; ctx.textAlign = 'center'; ctx.fillText(it.label, W/2, H - 102); ctx.textAlign = 'left';
  }
  // toast
  if (G.toastT > 0 && G.toast) {
    ctx.font = '600 17px system-ui, sans-serif';
    const w = Math.min(W - 80, ctx.measureText(G.toast).width + 44);
    panel(W/2 - w/2, 70, w, 44, 0.9);
    ctx.fillStyle = '#fff6e0'; ctx.textAlign = 'center';
    ctx.fillText(G.toast.length > 92 ? G.toast.slice(0, 92) + '…' : G.toast, W/2, 98); ctx.textAlign = 'left';
  }
  // dialogue
  if (G.dialogue) {
    panel(W/2 - 380, H - 216, 760, 104, 0.94);
    ctx.fillStyle = '#ffd166'; ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText(G.dialogue.name, W/2 - 348, H - 182);
    ctx.fillStyle = '#fff6e0'; ctx.font = '500 17px system-ui, sans-serif';
    wrapText(G.dialogue.line, W/2 - 348, H - 154, 696, 23, 2);
    ctx.fillStyle = 'rgba(255,246,224,0.7)'; ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('E / click — close', W/2 + 238, H - 126);
  }
}
function wrapText(text, x, y, maxW, lh, maxLines) {
  const words = text.split(' '); let line = '', lines = 0;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      ctx.fillText(line, x, y + lines*lh); lines++; line = '';
      if (lines >= maxLines) return;
    }
    line += word + ' ';
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines*lh);
}

function drawFullMap() {
  ctx.fillStyle = 'rgba(14,24,20,0.88)'; ctx.fillRect(0, 0, W, H);
  const mw = Math.min(W - 140, (H - 150) * WORLD.w / WORLD.h), mh = mw * WORLD.h / WORLD.w;
  const mx = (W - mw)/2, my = (H - mh)/2 + 18;
  ctx.fillStyle = '#f2e3c2'; rr(mx - 14, my - 14, mw + 28, mh + 28, 18); ctx.fill();
  ctx.save(); rr(mx, my, mw, mh, 12); ctx.clip();
  ctx.drawImage(terrain, mx, my, mw, mh);
  const sx = mw / WORLD.w, sy = mh / WORLD.h;
  // route
  ctx.strokeStyle = 'rgba(160,90,30,0.85)'; ctx.lineWidth = 3.5; ctx.setLineDash([9, 7]);
  ctx.beginPath(); ROAD.forEach(([x,y],i) => i ? ctx.lineTo(mx+x*sx, my+y*sy) : ctx.moveTo(mx+x*sx, my+y*sy)); ctx.stroke();
  ctx.setLineDash([]);
  const target = questTarget(G);
  ctx.strokeStyle = '#e8a13a'; ctx.lineWidth = 4; ctx.setLineDash([3, 12]); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(mx+G.p.x*sx, my+G.p.y*sy); ctx.lineTo(mx+target.x*sx, my+target.y*sy); ctx.stroke(); ctx.setLineDash([]);
  ctx.textAlign = 'center';
  for (const lm of LANDMARKS) {
    ctx.fillStyle = '#e85d4a'; ctx.strokeStyle = '#fff6e0'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(mx + lm.x*sx, my + lm.y*sy, 7, 0, 7); ctx.fill(); ctx.stroke();
    ctx.font = '700 15px system-ui, sans-serif';
    const w = ctx.measureText(lm.name).width + 16;
    ctx.fillStyle = 'rgba(22,34,28,0.78)'; rr(mx + lm.x*sx - w/2, my + lm.y*sy + 8, w, 24, 12); ctx.fill();
    ctx.fillStyle = G.discovered.has(lm.id) ? '#ffe9a8' : 'rgba(255,246,224,0.75)';
    ctx.fillText(lm.name, mx + lm.x*sx, my + lm.y*sy + 25);
  }
  for (const b of BEACONS) {
    ctx.fillStyle = G.beaconsLit.includes(b.id) ? '#ff9e3d' : '#5a4632';
    ctx.font = '18px system-ui, sans-serif'; ctx.beginPath(); ctx.arc(mx + b.x*sx, my + b.y*sy, 6, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#ffd166'; ctx.save(); ctx.translate(mx+target.x*sx, my+target.y*sy); ctx.rotate(Math.PI/4);
  ctx.fillRect(-8, -8, 16, 16); ctx.restore();
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#2e6b46'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(mx+G.p.x*sx, my+G.p.y*sy, 9, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2e6b46'; ctx.font = '800 14px system-ui, sans-serif';
  ctx.fillText('YOU', mx+G.p.x*sx, my+G.p.y*sy - 16);
  ctx.restore();
  ctx.fillStyle = '#ffe9a8'; ctx.font = '800 30px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('EMBERFALL VALE — the Ember Road', W/2, my - 34);
  ctx.font = '600 16px system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,246,224,0.9)';
  const q = questLine(G);
  ctx.fillText(`Quest: ${q.text}   ·   M / Esc / click — close map`, W/2, my + mh + 48);
  ctx.textAlign = 'left';
}

function drawTitle() {
  drawWorld();
  const grd = ctx.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, 'rgba(16,30,26,0.42)'); grd.addColorStop(0.55, 'rgba(16,30,26,0.10)'); grd.addColorStop(1, 'rgba(16,30,26,0.62)');
  ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillText('✦  AN OPEN WORLD IN ONE VALLEY  ✦', W/2, H*0.20);
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 5;
  ctx.fillStyle = '#fff6e0'; ctx.font = '900 92px Georgia, serif';
  ctx.fillText('EMBERFALL VALE', W/2, H*0.20 + 92);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.font = '500 21px system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,246,224,0.96)';
  ctx.fillText('Cross the vale on foot or by ember cart — market, windmill, castle, harbor and the great light.', W/2, H*0.20 + 136);
  ctx.fillText('Gather sun-crystals, light the three road beacons, and bring the festival home.', W/2, H*0.20 + 166);
  const bw = 340, bx = W/2 - bw/2, by = H*0.66;
  ctx.fillStyle = '#e8a13a'; rr(bx, by, bw, 62, 31); ctx.fill();
  ctx.fillStyle = '#3a2608'; ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText('▶  START EXPLORING', W/2, by + 40);
  ctx.fillStyle = 'rgba(255,246,224,0.92)'; ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText('WASD / arrows walk · Shift sprint · E talk & drive · click to go there · M map · H help', W/2, by + 102);
  ctx.textAlign = 'left';
}
function drawHelp() {
  drawWorld(); drawHUD();
  ctx.fillStyle = 'rgba(14,24,20,0.78)'; ctx.fillRect(0, 0, W, H);
  panel(W/2 - 340, H/2 - 250, 680, 500, 0.96);
  ctx.fillStyle = '#ffd166'; ctx.font = '800 30px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('How to roam Emberfall Vale', W/2, H/2 - 196);
  ctx.textAlign = 'left'; ctx.fillStyle = '#fff6e0'; ctx.font = '500 18px system-ui, sans-serif';
  const lines = [
    'WASD / arrows — walk the vale        Shift — sprint',
    'E beside the ember cart — drive it (W/S + A/D), E hops off',
    'E beside a person — talk; quests start with Mira at the market',
    'Click anywhere — set a flag and travel there',
    'M — full map with the Ember Road and every landmark',
    '◆  The golden diamond + dashed route always mark your quest',
    'Light the 3 road beacons, find 20 sky-feathers, meet 6 locals',
    'A full day passes as you roam — lamps, fireflies, lighthouse',
    'N — sound on/off        H / Esc — close this help',
  ];
  lines.forEach((l, i) => ctx.fillText(l, W/2 - 300, H/2 - 140 + i * 42));
  ctx.textAlign = 'left';
}
function drawWin() {
  drawWorld();
  ctx.fillStyle = 'rgba(16,24,40,0.45)'; ctx.fillRect(0, 0, W, H);
  panel(W/2 - 360, H/2 - 230, 720, 460, 0.95);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = '900 54px Georgia, serif'; ctx.fillText('✦ ✦ ✦', W/2, H/2 - 140);
  ctx.fillStyle = '#ffd166'; ctx.font = '900 46px Georgia, serif';
  ctx.fillText('THE FESTIVAL BEGINS!', W/2, H/2 - 78);
  ctx.fillStyle = '#fff6e0'; ctx.font = '500 19px system-ui, sans-serif';
  const mins = Math.max(1, Math.round((G.finishedAt - G.startedAt) / 60000));
  wrapTextCenter(`The beacons blaze, the comet crosses the sky, and all of Emberfall Vale dances on the castle green. You crossed the whole valley in about ${mins} minute${mins>1?'s':''}.`, W/2, H/2 - 34, 620, 27);
  ctx.font = '700 19px system-ui, sans-serif'; ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`${G.coins} coins    ${G.feathersGot}/20 feathers    ${G.discovered.size}/8 places    ${G.met.size}/6 locals met`, W/2, H/2 + 84);
  ctx.fillStyle = '#e8a13a'; rr(W/2 - 190, H/2 + 118, 380, 56, 28); ctx.fill();
  ctx.fillStyle = '#3a2608'; ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillText('▶  KEEP ROAMING (Enter)', W/2, H/2 + 154);
  ctx.textAlign = 'left';
}
function wrapTextCenter(text, cx, y, maxW, lh) {
  const words = text.split(' '); let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) { ctx.fillText(line, cx, yy); yy += lh; line = ''; }
    line += word + ' ';
  }
  if (line) ctx.fillText(line, cx, yy);
}

// ---------- screenshot staging (real game state, posed for the camera) ----------
function stageShot(name) {
  G.screen = 'play';
  if (name === 'cover') {
    G.clock = 17.9; G.quest = 0;
    G.p.x = 1010; G.p.y = 1975; G.p.dir = 1; G.cart.x = 1185; G.cart.y = 1985; G.cart.angle = 0.05;
    G.discovered.add('market'); G.toast = 'Discovered Bramble Market — stalls, cider and every rumour in the vale.'; G.toastT = 99;
    G.cam.x = 1060; G.cam.y = 1830;
  } else if (name === 'map') {
    G.clock = 11.4; G.quest = 4; G.beaconsLit = ['b1'];
    G.p.x = 2150; G.p.y = 950; G.cart.x = 2280; G.cart.y = 980;
    for (const lm of LANDMARKS) G.discovered.add(lm.id);
    G.mapOpen = true; G.cam.x = 2150; G.cam.y = 950;
  } else if (name === 'drive') {
    G.clock = 16.6; G.quest = 5; G.beaconsLit = ['b1','b2','b3'];
    G.driving = true; G.cart.x = 2620; G.cart.y = 845; G.cart.angle = -0.06; G.cart.speed = 380;
    G.p.x = G.cart.x; G.p.y = G.cart.y;
    G.discovered.add('castle'); G.discovered.add('falls');
    G.toast = 'All three beacons blaze! The road home is lit — return to Castle Emberfall.'; G.toastT = 99;
    G.cam.x = 2840; G.cam.y = 745;
  } else if (name === 'beacon') {
    G.clock = 20.6; G.quest = 4; G.beaconsLit = ['b1','b3'];
    G.p.x = 420; G.p.y = 760; G.p.dir = -1; G.cart.x = 560; G.cart.y = 800; G.cart.angle = 2.6;
    G.discovered.add('lighthouse');
    G.toast = 'Gullspire Light sweeps the coast — one beacon still dark.'; G.toastT = 99;
    G.cam.x = 520; G.cam.y = 610;
  }
  // settle NPCs near their staged spots for the frame
  for (const person of G.people) { person.tx = person.x; person.ty = person.y; person.moving = false; }
}
if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!shot) update(dt); else { G.time += dt; }
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (G.screen === 'title') drawTitle();
  else if (G.screen === 'help') drawHelp();
  else if (G.screen === 'win') { drawWin(); }
  else { drawWorld(); if (G.mapOpen) drawFullMap(); else { drawMinimap(); drawHUD(); } }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__game = { G, interact, stageShot, nearestInteract,
  teleport(x, y) { G.p.x = x; G.p.y = y; G.cam.x = x; G.cam.y = y; } };
