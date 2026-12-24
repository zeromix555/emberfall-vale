// world-data.js — the valley of Emberfall: size, landmarks, roads, people, props.
export const WORLD = { w: 4200, h: 3000 };

export const LANDMARKS = [
  { id:'market',     name:'Bramble Market',    x:1050, y:1750, icon:'🏮', blurb:'Stalls, cider and every rumour in the vale.' },
  { id:'windmill',   name:'Saffron Windmill',  x:1750, y:1050, icon:'🌾', blurb:'Its sails turn even when the air is still.' },
  { id:'castle',     name:'Castle Emberfall',  x:3150, y:760,  icon:'🏰', blurb:'The old keep above the festival green.' },
  { id:'observatory',name:'Star Observatory',  x:3650, y:1500, icon:'🔭', blurb:'Astronomers chart the ember comet here.' },
  { id:'harbor',     name:'Lantern Harbor',    x:760,  y:2550, icon:'⚓', blurb:'Boats knock softly against the lantern posts.' },
  { id:'lighthouse', name:'Gullspire Light',   x:330,  y:620,  icon:'🗼', blurb:'Keeper Wren keeps the great lamp burning.' },
  { id:'falls',      name:'Whisper Falls',     x:2350, y:420,  icon:'💧', blurb:'The river leaps down singing over stone.' },
  { id:'grove',      name:'Firefly Grove',     x:2550, y:2250, icon:'✨', blurb:'A thousand lights drift between the pines.' },
];

// The Ember Road: one route that threads every landmark a traveller needs.
export const ROAD = [
  [330,700],[620,1050],[880,1450],[1050,1750],[1400,1500],[1750,1150],
  [2150,900],[2600,800],[3150,820],[3500,1150],[3650,1500],[3300,1950],
  [2550,2250],[1800,2400],[1200,2500],[760,2550]
];
export const ROAD_BRANCH = [[1050,1750],[950,2150],[760,2550]];

export const BEACONS = [
  { id:'b1', name:'North Beacon', x:2350, y:560 },
  { id:'b2', name:'East Beacon',  x:3500, y:1150 },
  { id:'b3', name:'South Beacon', x:1800, y:2400 },
];

export const CRYSTALS = [
  { x:1500, y:1350 }, { x:2050, y:1750 }, { x:1250, y:2050 },
  { x:2900, y:1400 }, { x:600, y:1200 },
];

export const PEOPLE = [
  { id:'mira', name:'Mira the Chandler', x:1120, y:1680, hue:'#e8a13a', home:[1050,1750], line:'Sun-crystals, traveller! The Gullspire lamp is fading — bring me three and I will pack them for Keeper Wren.' },
  { id:'wren', name:'Keeper Wren', x:400, y:700, hue:'#7fb4d8', home:[330,620], line:'You climbed all this way? Light the three road beacons tonight and the whole vale will find its way home.' },
  { id:'pip', name:'Pip', x:980, y:1830, hue:'#9ed08a', home:[1050,1750], line:'I hid twenty sky-feathers around the vale. Bet you cannot find them all!' },
  { id:'sella', name:'Sella the Ferryman', x:840, y:2480, hue:'#d88ab0', home:[760,2550], line:'River is kind today. The ember cart by the market is faster than my boat, mind.' },
  { id:'orin', name:'Orin the Astronomer', x:3580, y:1580, hue:'#b49ae0', home:[3650,1500], line:'The ember comet returns at festival. Light the beacons and we shall see it twice — once in the sky, once in the lake.' },
  { id:'bram', name:'Bram the Miller', x:1820, y:1120, hue:'#d8c27a', home:[1750,1050], line:'Saffron flour, best in the vale. Mind the cart on the hill road — she rolls!' },
];

export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// Scatter trees, rocks, flowers, houses and feathers deterministically.
export function buildProps() {
  const rnd = seededRandom(20261224);
  const trees = [], rocks = [], flowers = [], houses = [], feathers = [], lamps = [];
  const nearRoad = (x, y, d) => ROAD.concat(ROAD_BRANCH).some(([rx, ry]) => (x-rx)**2 + (y-ry)**2 < d*d);
  const nearMark = (x, y, d) => LANDMARKS.some(l => (x-l.x)**2 + (y-l.y)**2 < d*d);
  for (let i = 0; i < 900 && trees.length < 420; i++) {
    const x = 80 + rnd() * (WORLD.w - 160), y = 120 + rnd() * (WORLD.h - 240);
    const forestBias = (x > 2100 && y > 1800) || x < 900 || y < 700;
    if (!forestBias && rnd() < 0.72) continue;
    if (nearRoad(x, y, 95) || nearMark(x, y, 170)) continue;
    trees.push({ x, y, s: 0.75 + rnd() * 0.9, pine: rnd() < 0.55, tint: rnd() });
  }
  for (let i = 0; i < 130; i++) {
    const x = 60 + rnd() * (WORLD.w - 120), y = 100 + rnd() * (WORLD.h - 200);
    if (nearRoad(x, y, 70)) continue;
    rocks.push({ x, y, s: 0.5 + rnd() * 1.1, r: rnd() * 6.28 });
  }
  for (let i = 0; i < 700; i++) flowers.push({ x: rnd()*WORLD.w, y: rnd()*WORLD.h, c: ['#ffd166','#ff8fab','#c3a6ff','#ffffff','#ffb703'][i % 5], s: 2 + rnd()*3 });
  const village = [[830,1560],[1300,1560],[800,1960],[1360,1980],[1050,1420],[1420,1760],[680,1700]];
  const harborH = [[620,2400],[900,2380],[560,2680],[980,2660]];
  for (const [x,y] of village.concat(harborH)) houses.push({ x, y, w: 110 + rnd()*50, hue: ['#b5523c','#8a5a44','#c97b4a','#7a6a9a'][houses.length % 4], flip: rnd() < 0.5 });
  for (let i = 0; i < 20; i++) {
    let x, y, guard = 0;
    do { x = 200 + rnd() * (WORLD.w - 400); y = 200 + rnd() * (WORLD.h - 400); } while ((nearRoad(x,y,60) || nearMark(x,y,120)) && guard++ < 40);
    feathers.push({ x, y, got: false, bob: rnd() * 6.28 });
  }
  for (let i = 0; i < ROAD.length - 1; i++) {
    const [ax, ay] = ROAD[i], [bx, by] = ROAD[i+1];
    for (let t = 0.25; t < 1; t += 0.5) lamps.push({ x: ax + (bx-ax)*t + 46, y: ay + (by-ay)*t + 30 });
  }
  return { trees, rocks, flowers, houses, feathers, lamps };
}
