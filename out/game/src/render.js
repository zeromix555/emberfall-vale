// render.js — paints the valley: terrain sheet, landmarks, trees, people, the cart.
import { WORLD, LANDMARKS, ROAD, ROAD_BRANCH, BEACONS, seededRandom } from './world-data.js';

export function makeTerrain(props) {
  const c = document.createElement('canvas'); c.width = WORLD.w; c.height = WORLD.h;
  const x = c.getContext('2d'); const rnd = seededRandom(777);
  const g = x.createLinearGradient(0, 0, WORLD.w, WORLD.h);
  g.addColorStop(0, '#7fae5a'); g.addColorStop(0.45, '#93bd63'); g.addColorStop(0.75, '#6f9e57'); g.addColorStop(1, '#5d8f52');
  x.fillStyle = g; x.fillRect(0, 0, WORLD.w, WORLD.h);
  // meadow patches + wheat fields
  for (let i = 0; i < 260; i++) {
    x.fillStyle = ['rgba(255,240,170,0.10)','rgba(60,110,50,0.12)','rgba(200,230,150,0.10)'][i % 3];
    x.beginPath(); x.ellipse(rnd()*WORLD.w, rnd()*WORLD.h, 90+rnd()*260, 50+rnd()*140, rnd()*3, 0, 7); x.fill();
  }
  const field = (fx, fy, w, h, col) => { x.fillStyle = col; x.fillRect(fx, fy, w, h);
    x.strokeStyle = 'rgba(120,90,30,0.35)'; x.lineWidth = 3;
    for (let i = 14; i < w; i += 26) { x.beginPath(); x.moveTo(fx+i, fy+6); x.lineTo(fx+i, fy+h-6); x.stroke(); } };
  field(1450, 1250, 520, 330, '#e3c46a'); field(2050, 1250, 420, 300, '#d9b45c');
  field(1300, 1950, 460, 300, '#a8c66a'); field(2850, 1750, 480, 320, '#e3c46a');
  // northern mountains
  for (let i = 0; i < 46; i++) {
    const mx = rnd()*WORLD.w, my = rnd()*360, s = 120 + rnd()*220;
    x.fillStyle = '#7d8794'; x.beginPath(); x.moveTo(mx-s, my+s*0.7); x.lineTo(mx, my-s); x.lineTo(mx+s, my+s*0.7); x.closePath(); x.fill();
    x.fillStyle = '#98a4b2'; x.beginPath(); x.moveTo(mx, my-s); x.lineTo(mx+s, my+s*0.7); x.lineTo(mx+s*0.25, my+s*0.7); x.closePath(); x.fill();
    x.fillStyle = '#f4f8fb'; x.beginPath(); x.moveTo(mx-s*0.28, my-s*0.52); x.lineTo(mx, my-s); x.lineTo(mx+s*0.28, my-s*0.52);
    x.lineTo(mx+s*0.1, my-s*0.4); x.lineTo(mx, my-s*0.55); x.lineTo(mx-s*0.12, my-s*0.38); x.closePath(); x.fill();
  }
  // the river: falls -> lake -> harbor sea
  const river = () => { x.beginPath(); x.moveTo(2350, 380);
    x.bezierCurveTo(2250, 800, 2750, 1100, 2600, 1500);
    x.bezierCurveTo(2500, 1850, 1900, 2050, 1500, 2300);
    x.bezierCurveTo(1150, 2520, 900, 2580, 620, 2720); };
  x.lineCap = 'round';
  x.strokeStyle = '#c9b183'; x.lineWidth = 118; river(); x.stroke();
  x.strokeStyle = '#4f9db8'; x.lineWidth = 96; river(); x.stroke();
  x.strokeStyle = 'rgba(190,235,250,0.55)'; x.lineWidth = 34; river(); x.stroke();
  // lake + sea corner
  x.fillStyle = '#c9b183'; x.beginPath(); x.ellipse(2620, 1520, 330, 215, 0.3, 0, 7); x.fill();
  x.fillStyle = '#55a8c4'; x.beginPath(); x.ellipse(2620, 1520, 300, 188, 0.3, 0, 7); x.fill();
  x.fillStyle = 'rgba(200,240,255,0.5)'; x.beginPath(); x.ellipse(2540, 1460, 170, 70, 0.3, 0, 7); x.fill();
  const sea = x.createLinearGradient(0, 2350, 0, WORLD.h);
  sea.addColorStop(0, '#5fb0c9'); sea.addColorStop(1, '#2f7ea6');
  x.fillStyle = sea; x.beginPath(); x.moveTo(0, WORLD.h); x.lineTo(0, 2620);
  x.bezierCurveTo(500, 2500, 950, 2720, 1450, 2900); x.lineTo(1600, WORLD.h); x.closePath(); x.fill();
  x.strokeStyle = '#e8d9a8'; x.lineWidth = 26; x.beginPath(); x.moveTo(0, 2620);
  x.bezierCurveTo(500, 2500, 950, 2720, 1450, 2900); x.stroke();
  // the Ember Road
  const drawRoad = (pts) => { x.beginPath(); pts.forEach(([px,py],i) => i ? x.lineTo(px,py) : x.moveTo(px,py)); };
  for (const pts of [ROAD, ROAD_BRANCH]) {
    x.strokeStyle = '#a98a5f'; x.lineWidth = 64; drawRoad(pts); x.stroke();
    x.strokeStyle = '#c8ab7a'; x.lineWidth = 50; drawRoad(pts); x.stroke();
    x.strokeStyle = 'rgba(255,246,220,0.8)'; x.lineWidth = 5; x.setLineDash([26, 30]); drawRoad(pts); x.stroke(); x.setLineDash([]);
  }
  // flowers
  for (const f of props.flowers) { x.fillStyle = f.c; x.beginPath(); x.arc(f.x, f.y, f.s, 0, 7); x.fill(); }
  return c;
}

function shadow(x, px, py, rx, ry) { x.fillStyle = 'rgba(30,50,30,0.28)'; x.beginPath(); x.ellipse(px, py, rx, ry, 0, 0, 7); x.fill(); }
function rr(x, px, py, w, h, r) { x.beginPath(); x.roundRect(px, py, w, h, r); }

export function drawTree(x, t, time) {
  const s = t.s, sway = Math.sin(time * 0.9 + t.x * 0.01) * 2;
  shadow(x, t.x, t.y + 4, 30*s, 9*s);
  x.fillStyle = '#6b4a2f'; x.fillRect(t.x - 4*s, t.y - 26*s, 8*s, 28*s);
  if (t.pine) {
    const greens = ['#2e6b46','#357a4e','#2a5f3e'];
    for (let i = 0; i < 3; i++) {
      x.fillStyle = greens[i];
      const w = (44 - i*11)*s, top = t.y - (52 + i*30)*s;
      x.beginPath(); x.moveTo(t.x - w + sway*(i+1)*0.4, t.y - (18 + i*26)*s);
      x.lineTo(t.x + sway*(i+1)*0.6, top); x.lineTo(t.x + w + sway*(i+1)*0.4, t.y - (18 + i*26)*s); x.closePath(); x.fill();
    }
  } else {
    const cols = t.tint < 0.18 ? ['#d98a3d','#e8a54b','#c97b32'] : ['#4d8f4a','#5da354','#6fb45e'];
    for (const [dx, dy, r, ci] of [[-20,-48,26,0],[20,-50,25,1],[0,-72,30,2],[-6,-40,22,1]]) {
      x.fillStyle = cols[ci]; x.beginPath(); x.arc(t.x + dx*s + sway, t.y + dy*s, r*s, 0, 7); x.fill();
    }
    x.fillStyle = 'rgba(255,255,220,0.25)'; x.beginPath(); x.arc(t.x - 10*s + sway, t.y - 78*s, 13*s, 0, 7); x.fill();
  }
}
export function drawRock(x, r) {
  shadow(x, r.x, r.y + 3, 22*r.s, 7*r.s);
  x.fillStyle = '#8b95a1'; x.beginPath();
  x.moveTo(r.x-24*r.s, r.y); x.lineTo(r.x-12*r.s, r.y-24*r.s); x.lineTo(r.x+10*r.s, r.y-30*r.s); x.lineTo(r.x+26*r.s, r.y); x.closePath(); x.fill();
  x.fillStyle = '#a7b2bd'; x.beginPath(); x.moveTo(r.x-12*r.s, r.y-24*r.s); x.lineTo(r.x+10*r.s, r.y-30*r.s); x.lineTo(r.x+8*r.s, r.y); x.lineTo(r.x-8*r.s, r.y); x.closePath(); x.fill();
}
export function drawHouse(x, h, night) {
  const w = h.w, hh = w * 0.72;
  shadow(x, h.x, h.y + 6, w*0.62, 14);
  x.fillStyle = '#f2e3c2'; rr(x, h.x - w/2, h.y - hh, w, hh, 6); x.fill();
  x.fillStyle = 'rgba(0,0,0,0.08)'; x.fillRect(h.x + w*0.18, h.y - hh, w*0.32, hh);
  x.fillStyle = h.hue; x.beginPath();
  x.moveTo(h.x - w*0.62, h.y - hh + 4); x.lineTo(h.x, h.y - hh - w*0.52); x.lineTo(h.x + w*0.62, h.y - hh + 4); x.closePath(); x.fill();
  x.fillStyle = 'rgba(255,255,255,0.18)'; x.beginPath();
  x.moveTo(h.x - w*0.62, h.y - hh + 4); x.lineTo(h.x, h.y - hh - w*0.52); x.lineTo(h.x, h.y - hh + 4); x.closePath(); x.fill();
  x.fillStyle = '#6b4a2f'; rr(x, h.x - 13, h.y - 44, 26, 44, 10); x.fill();
  x.fillStyle = '#ffd166'; x.beginPath(); x.arc(h.x + 7, h.y - 22, 3, 0, 7); x.fill();
  for (const dx of [-w*0.32, w*0.32]) {
    x.fillStyle = night > 0.35 ? '#ffca6a' : '#9fc8dd'; rr(x, h.x + dx - 11, h.y - hh + 22, 22, 26, 4); x.fill();
    x.strokeStyle = '#6b4a2f'; x.lineWidth = 3; x.stroke();
    x.beginPath(); x.moveTo(h.x + dx, h.y - hh + 22); x.lineTo(h.x + dx, h.y - hh + 48); x.stroke();
  }
  x.fillStyle = '#8a8f96'; x.fillRect(h.x + w*0.26, h.y - hh - w*0.44, 16, 34);
}

export function drawLandmark(x, lm, time, night, g) {
  const { x: px, y: py } = lm;
  if (lm.id === 'windmill') {
    shadow(x, px, py + 6, 70, 16);
    x.fillStyle = '#efe0bd'; x.beginPath(); x.moveTo(px-46, py); x.lineTo(px-26, py-190); x.lineTo(px+26, py-190); x.lineTo(px+46, py); x.closePath(); x.fill();
    x.fillStyle = '#b5523c'; x.beginPath(); x.moveTo(px-36, py-186); x.lineTo(px, py-238); x.lineTo(px+36, py-186); x.closePath(); x.fill();
    x.fillStyle = '#6b4a2f'; rr(x, px-14, py-52, 28, 52, 12); x.fill();
    x.fillStyle = night > 0.35 ? '#ffca6a' : '#9fc8dd'; rr(x, px-10, py-150, 20, 26, 4); x.fill();
    const a = time * 0.55;
    x.save(); x.translate(px, py - 205); x.rotate(a);
    for (let i = 0; i < 4; i++) { x.rotate(Math.PI/2);
      x.fillStyle = '#f7ecd2'; x.beginPath(); x.moveTo(0,0); x.lineTo(16,-118); x.lineTo(44,-108); x.lineTo(10,0); x.closePath(); x.fill();
      x.strokeStyle = '#8a6a44'; x.lineWidth = 4; x.beginPath(); x.moveTo(0,0); x.lineTo(22,-114); x.stroke(); }
    x.restore();
    x.fillStyle = '#6b4a2f'; x.beginPath(); x.arc(px, py-205, 10, 0, 7); x.fill();
  } else if (lm.id === 'castle') {
    shadow(x, px, py + 10, 190, 26);
    const tower = (tx, th, tw) => {
      x.fillStyle = '#c9ccd4'; x.fillRect(tx - tw/2, py - th, tw, th);
      x.fillStyle = 'rgba(0,0,0,0.10)'; x.fillRect(tx + tw*0.12, py - th, tw*0.38, th);
      x.fillStyle = '#7a4a8a'; x.beginPath(); x.moveTo(tx - tw*0.68, py - th); x.lineTo(tx, py - th - tw*1.05); x.lineTo(tx + tw*0.68, py - th); x.closePath(); x.fill();
      x.strokeStyle = '#5a3a6a'; x.lineWidth = 3; x.beginPath(); x.moveTo(tx, py - th - tw*1.05); x.lineTo(tx, py - th - tw*1.05 - 34); x.stroke();
      x.fillStyle = '#e8a13a'; const fl = Math.sin(time*4 + tx)*5;
      x.beginPath(); x.moveTo(tx, py - th - tw*1.05 - 34); x.lineTo(tx + 30, py - th - tw*1.05 - 26 + fl); x.lineTo(tx, py - th - tw*1.05 - 16); x.closePath(); x.fill();
      x.fillStyle = night > 0.3 ? '#ffca6a' : '#5a6a7a'; rr(x, tx-7, py - th + 34, 14, 24, 7); x.fill();
    };
    x.fillStyle = '#b9bdc8'; x.fillRect(px - 150, py - 150, 300, 150);
    x.fillStyle = 'rgba(0,0,0,0.08)'; x.fillRect(px + 40, py - 150, 110, 150);
    for (let i = 0; i < 9; i++) { x.fillStyle = '#c9ccd4'; x.fillRect(px - 150 + i*36, py - 172, 20, 24); }
    tower(px - 150, 250, 74); tower(px + 150, 250, 74); tower(px, 330, 96);
    x.fillStyle = '#4a3626'; rr(x, px - 34, py - 96, 68, 96, 30); x.fill();
    x.strokeStyle = '#2e2016'; x.lineWidth = 4; x.beginPath(); x.moveTo(px, py-96); x.lineTo(px, py); x.stroke();
    for (const dx of [-95, 95]) { x.fillStyle = night > 0.3 ? '#ffca6a' : '#5a6a7a'; rr(x, px+dx-9, py-118, 18, 30, 8); x.fill(); }
    // festival bunting
    for (const [ax, ay, bx, by] of [[px-150,py-230,px,py-300],[px,py-300,px+150,py-230]]) {
      x.strokeStyle = 'rgba(60,40,20,0.6)'; x.lineWidth = 2; x.beginPath(); x.moveTo(ax,ay);
      x.quadraticCurveTo((ax+bx)/2, (ay+by)/2 + 34, bx, by); x.stroke();
      for (let i = 1; i < 8; i++) { const t = i/8;
        const qx = (1-t)*(1-t)*ax + 2*(1-t)*t*(ax+bx)/2 + t*t*bx;
        const qy = (1-t)*(1-t)*ay + 2*(1-t)*t*((ay+by)/2+34) + t*t*by;
        x.fillStyle = ['#e85d4a','#ffd166','#5da354','#4f9db8','#b49ae0'][i%5];
        x.beginPath(); x.moveTo(qx-8, qy); x.lineTo(qx+8, qy); x.lineTo(qx, qy+18); x.closePath(); x.fill(); }
    }
  } else if (lm.id === 'lighthouse') {
    shadow(x, px, py + 8, 66, 15);
    for (let i = 0; i < 5; i++) { x.fillStyle = i % 2 ? '#e85d4a' : '#f7f2e4';
      const wTop = 34 - i*3.4, wBot = 38 - i*3.4, yTop = py - 60 - i*52;
      x.beginPath(); x.moveTo(px-wBot, yTop+52); x.lineTo(px-wTop, yTop); x.lineTo(px+wTop, yTop); x.lineTo(px+wBot, yTop+52); x.closePath(); x.fill(); }
    x.fillStyle = '#3a3f4a'; x.fillRect(px-30, py-338, 60, 14);
    const glow = 0.35 + night * 0.65;
    const lg = x.createRadialGradient(px, py-356, 4, px, py-356, 90);
    lg.addColorStop(0, `rgba(255,230,150,${0.95*glow})`); lg.addColorStop(1, 'rgba(255,230,150,0)');
    x.fillStyle = lg; x.beginPath(); x.arc(px, py-356, 90, 0, 7); x.fill();
    x.fillStyle = '#ffe9a8'; rr(x, px-17, py-374, 34, 36, 6); x.fill();
    x.fillStyle = '#3a3f4a'; x.beginPath(); x.moveTo(px-24, py-372); x.lineTo(px, py-404); x.lineTo(px+24, py-372); x.closePath(); x.fill();
    // rotating beam at dusk/night
    if (night > 0.12) {
      const a = time * 0.45;
      for (const off of [0, Math.PI]) {
        const grd = x.createLinearGradient(px, py-356, px + Math.cos(a+off)*560, py-356 + Math.sin(a+off)*180);
        grd.addColorStop(0, `rgba(255,236,170,${0.34*night})`); grd.addColorStop(1, 'rgba(255,236,170,0)');
        x.fillStyle = grd; x.beginPath(); x.moveTo(px, py-356);
        x.lineTo(px + Math.cos(a+off-0.09)*560, py-356 + Math.sin(a+off-0.09)*180 - 30);
        x.lineTo(px + Math.cos(a+off+0.09)*560, py-356 + Math.sin(a+off+0.09)*180 + 30);
        x.closePath(); x.fill();
      }
    }
    x.fillStyle = '#6b4a2f'; rr(x, px-13, py-48, 26, 48, 11); x.fill();
  } else if (lm.id === 'observatory') {
    shadow(x, px, py + 8, 110, 20);
    x.fillStyle = '#ddd6c8'; rr(x, px-86, py-130, 172, 130, 10); x.fill();
    x.fillStyle = 'rgba(0,0,0,0.08)'; x.fillRect(px+30, py-130, 56, 130);
    x.fillStyle = '#5a7a9a'; x.beginPath(); x.arc(px, py-128, 84, Math.PI, 0); x.closePath(); x.fill();
    x.fillStyle = 'rgba(255,255,255,0.22)'; x.beginPath(); x.arc(px-26, py-160, 34, Math.PI, 0); x.closePath(); x.fill();
    x.save(); x.translate(px+18, py-196); x.rotate(-0.7);
    x.fillStyle = '#c9a24a'; rr(x, -12, -96, 24, 110, 8); x.fill();
    x.fillStyle = '#8a6a2a'; rr(x, -15, -104, 30, 20, 6); x.fill(); x.restore();
    x.fillStyle = '#4a3626'; rr(x, px-16, py-58, 32, 58, 13); x.fill();
    for (const dx of [-52, 52]) { x.fillStyle = night > 0.3 ? '#ffca6a' : '#9fc8dd'; rr(x, px+dx-11, py-96, 22, 30, 9); x.fill(); }
  } else if (lm.id === 'market') {
    for (let i = 0; i < 5; i++) {
      const sx = px - 190 + i * 96, sy = py - 30 + (i % 2) * 74;
      shadow(x, sx, sy + 8, 52, 11);
      x.fillStyle = '#8a6a44'; x.fillRect(sx-42, sy-38, 84, 40);
      for (let sIdx = 0; sIdx < 6; sIdx++) { x.fillStyle = sIdx % 2 ? '#f7ecd2' : ['#e85d4a','#4f9db8','#e8a13a','#5da354','#b49ae0'][i];
        x.beginPath(); x.moveTo(sx-52+sIdx*18, sy-38); x.lineTo(sx-34+sIdx*18, sy-38); x.lineTo(sx-20+sIdx*14, sy-78); x.lineTo(sx-38+sIdx*14, sy-78); x.closePath(); x.fill(); }
      const goods = ['#e85d4a','#ffd166','#9ed08a','#ff8fab'];
      for (let gi = 0; gi < 7; gi++) { x.fillStyle = goods[(i+gi)%4]; x.beginPath(); x.arc(sx-30+gi*10, sy-44-(gi%2)*7, 6, 0, 7); x.fill(); }
    }
    // lantern string
    x.strokeStyle = 'rgba(60,40,20,0.55)'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(px-230, py-120); x.quadraticCurveTo(px, py-70, px+230, py-120); x.stroke();
    for (let i = 0; i <= 10; i++) { const t = i/10;
      const qx = (1-t)*(1-t)*(px-230) + 2*(1-t)*t*px + t*t*(px+230);
      const qy = (1-t)*(1-t)*(py-120) + 2*(1-t)*t*(py-70) + t*t*(py-120);
      const lg = x.createRadialGradient(qx, qy+12, 2, qx, qy+12, 30);
      lg.addColorStop(0, `rgba(255,200,110,${0.25+night*0.6})`); lg.addColorStop(1, 'rgba(255,200,110,0)');
      x.fillStyle = lg; x.beginPath(); x.arc(qx, qy+12, 30, 0, 7); x.fill();
      x.fillStyle = '#ffb703'; rr(x, qx-6, qy+4, 12, 16, 5); x.fill(); }
  } else if (lm.id === 'harbor') {
    x.fillStyle = '#8a6a44'; x.fillRect(px-230, py+38, 470, 26);
    x.strokeStyle = 'rgba(60,40,20,0.5)'; x.lineWidth = 3;
    for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(px-220+i*40, py+38); x.lineTo(px-220+i*40, py+64); x.stroke(); }
    for (const [bx, by, hue] of [[-150, 110, '#e85d4a'], [30, 140, '#4f9db8'], [180, 105, '#e8a13a']]) {
      const bob = Math.sin(time*1.4 + bx) * 4;
      x.fillStyle = hue; x.beginPath(); x.moveTo(px+bx-52, py+by+bob); x.lineTo(px+bx+52, py+by+bob);
      x.lineTo(px+bx+34, py+by+28+bob); x.lineTo(px+bx-34, py+by+28+bob); x.closePath(); x.fill();
      x.strokeStyle = '#6b4a2f'; x.lineWidth = 5; x.beginPath(); x.moveTo(px+bx, py+by+bob); x.lineTo(px+bx, py+by-92+bob); x.stroke();
      x.fillStyle = '#f7f2e4'; x.beginPath(); x.moveTo(px+bx+4, py+by-88+bob); x.lineTo(px+bx+44, py+by-8+bob); x.lineTo(px+bx+4, py+by-8+bob); x.closePath(); x.fill();
      x.fillStyle = '#e8a13a'; x.beginPath(); x.moveTo(px+bx, py+by-92+bob); x.lineTo(px+bx+24, py+by-84+bob); x.lineTo(px+bx, py+by-76+bob); x.closePath(); x.fill();
    }
  } else if (lm.id === 'falls') {
    x.fillStyle = '#8b95a1'; x.beginPath(); x.moveTo(px-150, py+40); x.lineTo(px-90, py-190); x.lineTo(px+90, py-190); x.lineTo(px+150, py+40); x.closePath(); x.fill();
    x.fillStyle = '#a7b2bd'; x.beginPath(); x.moveTo(px-90, py-190); x.lineTo(px+90, py-190); x.lineTo(px+60, py+40); x.lineTo(px-30, py+40); x.closePath(); x.fill();
    for (let i = 0; i < 5; i++) {
      x.strokeStyle = `rgba(210,242,255,${0.75 - i*0.1})`; x.lineWidth = 15 - i*2;
      x.beginPath(); x.moveTo(px - 44 + i*22, py - 186);
      const wob = Math.sin(time*6 + i*2) * 6;
      x.quadraticCurveTo(px - 40 + i*22 + wob, py - 60, px - 36 + i*20, py + 42); x.stroke();
    }
    x.fillStyle = 'rgba(255,255,255,0.65)';
    for (let i = 0; i < 9; i++) { const a = i/9*6.28 + time*0.7;
      x.beginPath(); x.arc(px + Math.cos(a)*58, py + 46 + Math.sin(a)*10, 9 + (i%3)*4, 0, 7); x.fill(); }
    x.strokeStyle = 'rgba(255,120,120,0.4)'; x.lineWidth = 9;
    x.beginPath(); x.arc(px, py+40, 150, Math.PI*1.12, Math.PI*1.88); x.stroke();
    x.strokeStyle = 'rgba(255,200,90,0.4)'; x.beginPath(); x.arc(px, py+40, 136, Math.PI*1.12, Math.PI*1.88); x.stroke();
    x.strokeStyle = 'rgba(120,200,255,0.4)'; x.beginPath(); x.arc(px, py+40, 122, Math.PI*1.12, Math.PI*1.88); x.stroke();
  } else if (lm.id === 'grove') {
    for (const [dx, dy, s] of [[-130,10,1.5],[130,0,1.4],[-60,-40,1.7],[70,-50,1.6],[0,40,1.3]]) {
      drawTree(x, { x:px+dx, y:py+dy, s, pine:true, tint:0.5 }, time);
    }
    for (let i = 0; i < 42; i++) {
      const a = i * 2.399 + time * 0.25, r = 40 + (i * 37) % 190;
      const fx = px + Math.cos(a) * r, fy = py - 60 + Math.sin(a * 1.3) * 70 + Math.sin(time*2+i)*8;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(time*2.4 + i*1.7));
      const lg = x.createRadialGradient(fx, fy, 1, fx, fy, 16);
      lg.addColorStop(0, `rgba(255,240,160,${tw*(0.35+night*0.65)})`); lg.addColorStop(1, 'rgba(255,240,160,0)');
      x.fillStyle = lg; x.beginPath(); x.arc(fx, fy, 16, 0, 7); x.fill();
    }
  }
}

export function drawBeacon(x, b, lit, time, night) {
  shadow(x, b.x, b.y + 5, 40, 10);
  x.fillStyle = '#7d8794'; x.beginPath(); x.moveTo(b.x-30, b.y); x.lineTo(b.x-16, b.y-120); x.lineTo(b.x+16, b.y-120); x.lineTo(b.x+30, b.y); x.closePath(); x.fill();
  x.fillStyle = '#98a4b2'; x.beginPath(); x.moveTo(b.x, b.y-120); x.lineTo(b.x+16, b.y-120); x.lineTo(b.x+30, b.y); x.lineTo(b.x+6, b.y); x.closePath(); x.fill();
  x.fillStyle = '#3a3f4a'; rr(x, b.x-24, b.y-142, 48, 24, 6); x.fill();
  if (lit) {
    const fl = Math.sin(time*9 + b.x) * 4;
    const lg = x.createRadialGradient(b.x, b.y-160, 4, b.x, b.y-160, 130 + night*90);
    lg.addColorStop(0, `rgba(255,190,90,${0.75})`); lg.addColorStop(1, 'rgba(255,190,90,0)');
    x.fillStyle = lg; x.beginPath(); x.arc(b.x, b.y-160, 130 + night*90, 0, 7); x.fill();
    x.fillStyle = '#ff9e3d'; x.beginPath(); x.moveTo(b.x-17, b.y-140);
    x.quadraticCurveTo(b.x-14, b.y-178+fl, b.x, b.y-196-fl); x.quadraticCurveTo(b.x+15, b.y-176-fl, b.x+17, b.y-140); x.closePath(); x.fill();
    x.fillStyle = '#ffe9a8'; x.beginPath(); x.moveTo(b.x-8, b.y-140);
    x.quadraticCurveTo(b.x-6, b.y-164, b.x, b.y-176-fl*0.6); x.quadraticCurveTo(b.x+7, b.y-162, b.x+8, b.y-140); x.closePath(); x.fill();
  } else {
    x.fillStyle = '#5a4632'; x.fillRect(b.x-15, b.y-152, 30, 12);
    x.strokeStyle = '#4a3626'; x.lineWidth = 5;
    x.beginPath(); x.moveTo(b.x-14, b.y-140); x.lineTo(b.x+14, b.y-154); x.moveTo(b.x+14, b.y-140); x.lineTo(b.x-14, b.y-154); x.stroke();
  }
}

export function drawPerson(x, p, time, opts = {}) {
  const bob = p.moving ? Math.abs(Math.sin(time * 9 + (p.phase || 0))) * 4 : Math.sin(time * 2 + (p.phase || 0)) * 1.2;
  const dir = p.dir || 1;
  shadow(x, p.x, p.y + 3, 17, 6);
  // cloak
  x.fillStyle = opts.cloak || p.hue || '#3f7a6a';
  x.beginPath(); x.moveTo(p.x - 15, p.y - bob);
  x.quadraticCurveTo(p.x - 17, p.y - 44 - bob, p.x, p.y - 50 - bob);
  x.quadraticCurveTo(p.x + 17, p.y - 44 - bob, p.x + 15, p.y - bob);
  x.quadraticCurveTo(p.x, p.y + 4 - bob, p.x - 15, p.y - bob); x.fill();
  x.fillStyle = 'rgba(0,0,0,0.15)';
  x.beginPath(); x.moveTo(p.x, p.y - 50 - bob); x.quadraticCurveTo(p.x + 17, p.y - 44 - bob, p.x + 15, p.y - bob);
  x.quadraticCurveTo(p.x + 6, p.y + 2 - bob, p.x, p.y - bob); x.closePath(); x.fill();
  // sash + satchel
  x.strokeStyle = '#ffd166'; x.lineWidth = 5;
  x.beginPath(); x.moveTo(p.x - 11, p.y - 40 - bob); x.lineTo(p.x + 11, p.y - 18 - bob); x.stroke();
  x.fillStyle = '#8a5a33'; rr(x, p.x + dir*8 - 7, p.y - 24 - bob, 14, 16, 4); x.fill();
  // head + hood/hat
  x.fillStyle = '#f2c79b'; x.beginPath(); x.arc(p.x, p.y - 58 - bob, 12, 0, 7); x.fill();
  x.fillStyle = opts.hat || '#e8a13a';
  x.beginPath(); x.arc(p.x, p.y - 62 - bob, 13, Math.PI, 0); x.closePath(); x.fill();
  x.fillRect(p.x - 17, p.y - 64 - bob, 34, 5);
  x.fillStyle = '#33302a';
  x.beginPath(); x.arc(p.x + dir*4 - 4, p.y - 57 - bob, 1.9, 0, 7); x.arc(p.x + dir*4 + 4, p.y - 57 - bob, 1.9, 0, 7); x.fill();
  x.strokeStyle = '#a86a4a'; x.lineWidth = 2;
  x.beginPath(); x.arc(p.x + dir*3, p.y - 52 - bob, 4, 0.15*Math.PI, 0.85*Math.PI); x.stroke();
  if (opts.lantern) {
    const lx = p.x + dir * 24, ly = p.y - 30 - bob + Math.sin(time*3)*2;
    x.strokeStyle = '#6b4a2f'; x.lineWidth = 4;
    x.beginPath(); x.moveTo(p.x + dir*12, p.y - 36 - bob); x.lineTo(lx, ly - 12); x.stroke();
    const lg = x.createRadialGradient(lx, ly, 2, lx, ly, 52);
    lg.addColorStop(0, 'rgba(255,214,130,0.85)'); lg.addColorStop(1, 'rgba(255,214,130,0)');
    x.fillStyle = lg; x.beginPath(); x.arc(lx, ly, 52, 0, 7); x.fill();
    x.fillStyle = '#ffb703'; rr(x, lx-7, ly-10, 14, 20, 5); x.fill();
    x.strokeStyle = '#6b4a2f'; x.lineWidth = 2.5; x.stroke();
  }
  if (opts.name) {
    x.font = '600 15px system-ui, sans-serif'; x.textAlign = 'center';
    const w = x.measureText(opts.name).width + 18;
    x.fillStyle = 'rgba(24,34,28,0.72)'; rr(x, p.x - w/2, p.y - 104 - bob, w, 24, 12); x.fill();
    x.fillStyle = '#fff6e0'; x.fillText(opts.name, p.x, p.y - 87 - bob);
  }
}

export function drawCart(x, cart, time, occupied) {
  const a = cart.angle || 0, dir = Math.cos(a) >= 0 ? 1 : -1;
  shadow(x, cart.x, cart.y + 6, 62, 15);
  x.save(); x.translate(cart.x, cart.y); x.scale(dir, 1);
  // wheels
  for (const [wx, wr] of [[-34, 20], [36, 15]]) {
    x.fillStyle = '#4a3626'; x.beginPath(); x.arc(wx, -wr + 4, wr, 0, 7); x.fill();
    x.strokeStyle = '#c8ab7a'; x.lineWidth = 4;
    for (let i = 0; i < 4; i++) { const sa = cart.wheel + i * Math.PI/2;
      x.beginPath(); x.moveTo(wx, -wr + 4); x.lineTo(wx + Math.cos(sa)*wr*0.85, -wr + 4 + Math.sin(sa)*wr*0.85); x.stroke(); }
    x.fillStyle = '#ffd166'; x.beginPath(); x.arc(wx, -wr + 4, 5, 0, 7); x.fill();
  }
  // body
  x.fillStyle = '#a5523a'; rr(x, -58, -58, 118, 38, 12); x.fill();
  x.fillStyle = '#c96a4a'; rr(x, -58, -58, 118, 16, 8); x.fill();
  x.strokeStyle = '#ffd166'; x.lineWidth = 4; x.beginPath(); x.moveTo(-58, -34); x.lineTo(60, -34); x.stroke();
  // canopy
  x.fillStyle = '#3f7a6a'; x.beginPath(); x.moveTo(-44, -56);
  x.quadraticCurveTo(-40, -104, 2, -106); x.quadraticCurveTo(40, -104, 38, -56); x.closePath(); x.fill();
  x.fillStyle = 'rgba(255,255,255,0.16)'; x.beginPath(); x.moveTo(-44, -56);
  x.quadraticCurveTo(-40, -104, 2, -106); x.quadraticCurveTo(-8, -80, -12, -56); x.closePath(); x.fill();
  // boiler + chimney + lamp
  x.fillStyle = '#5a6a7a'; rr(x, 38, -66, 30, 34, 9); x.fill();
  x.fillStyle = '#3a3f4a'; x.fillRect(52, -96, 13, 34);
  x.fillStyle = '#ffd166'; x.beginPath(); x.arc(70, -48, 8, 0, 7); x.fill();
  const lg = x.createRadialGradient(70, -48, 2, 70, -48, 46);
  lg.addColorStop(0, 'rgba(255,220,150,0.7)'); lg.addColorStop(1, 'rgba(255,220,150,0)');
  x.fillStyle = lg; x.beginPath(); x.arc(70, -48, 46, 0, 7); x.fill();
  if (occupied) drawPerson(x, { x:-4, y:-52, dir:1, moving:false, phase:0 }, time, { cloak:'#3f7a6a', hat:'#e8a13a' });
  x.restore();
  if (!occupied) {
    x.font = '700 15px system-ui, sans-serif'; x.textAlign = 'center';
    const label = 'Ember Cart — press E to drive';
    const w = x.measureText(label).width + 20;
    x.fillStyle = 'rgba(24,34,28,0.78)'; rr(x, cart.x - w/2, cart.y - 142 + Math.sin(time*2.4)*3, w, 26, 13); x.fill();
    x.fillStyle = '#ffe9a8'; x.fillText(label, cart.x, cart.y - 124 + Math.sin(time*2.4)*3);
  }
}

export function drawCrystal(x, c, time) {
  const bob = Math.sin(time * 2.2 + c.x * 0.01) * 6;
  const lg = x.createRadialGradient(c.x, c.y - 26 + bob, 2, c.x, c.y - 26 + bob, 56);
  lg.addColorStop(0, 'rgba(255,214,110,0.8)'); lg.addColorStop(1, 'rgba(255,214,110,0)');
  x.fillStyle = lg; x.beginPath(); x.arc(c.x, c.y - 26 + bob, 56, 0, 7); x.fill();
  x.fillStyle = '#ffca4a'; x.beginPath();
  x.moveTo(c.x, c.y - 58 + bob); x.lineTo(c.x + 17, c.y - 26 + bob); x.lineTo(c.x, c.y + 2 + bob); x.lineTo(c.x - 17, c.y - 26 + bob);
  x.closePath(); x.fill();
  x.fillStyle = '#ffe9a8'; x.beginPath();
  x.moveTo(c.x, c.y - 58 + bob); x.lineTo(c.x + 17, c.y - 26 + bob); x.lineTo(c.x, c.y - 26 + bob); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 2;
  const sp = time * 3 + c.x;
  x.beginPath(); x.moveTo(c.x + Math.cos(sp)*26, c.y - 44 + bob); x.lineTo(c.x + Math.cos(sp)*26, c.y - 30 + bob); x.stroke();
}
export function drawFeather(x, f, time) {
  const bob = Math.sin(time * 2 + f.bob) * 5;
  x.save(); x.translate(f.x, f.y - 22 + bob); x.rotate(Math.sin(time + f.bob) * 0.35 - 0.5);
  x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(0, 16);
  x.quadraticCurveTo(-13, -6, 0, -24); x.quadraticCurveTo(13, -6, 0, 16); x.fill();
  x.strokeStyle = '#c8ab7a'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(0, 18); x.lineTo(0, -22); x.stroke();
  x.restore();
}
export function drawLampPost(x, l, night) {
  x.strokeStyle = '#4a4238'; x.lineWidth = 5;
  x.beginPath(); x.moveTo(l.x, l.y); x.lineTo(l.x, l.y - 62); x.stroke();
  if (night > 0.1) {
    const lg = x.createRadialGradient(l.x, l.y - 70, 2, l.x, l.y - 70, 62);
    lg.addColorStop(0, `rgba(255,205,120,${0.75*night})`); lg.addColorStop(1, 'rgba(255,205,120,0)');
    x.fillStyle = lg; x.beginPath(); x.arc(l.x, l.y - 70, 62, 0, 7); x.fill();
  }
  x.fillStyle = '#ffb703'; rr(x, l.x - 7, l.y - 80, 14, 20, 5); x.fill();
  x.strokeStyle = '#4a4238'; x.lineWidth = 2.5; x.stroke();
}
export { LANDMARKS, BEACONS };
