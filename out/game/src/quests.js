// quests.js — the festival quest chain that pulls the player across the vale.
import { LANDMARKS, BEACONS } from './world-data.js';
const at = (id) => LANDMARKS.find(l => l.id === id);

export const QUESTS = [
  { title:'A Fading Lamp', text:'Talk to Mira at Bramble Market', target:() => ({ x:1120, y:1680, label:'Mira' }) },
  { title:'Sun-Crystals', text:'Gather 3 sun-crystals from the meadows', target:(g) => nearestCrystal(g) },
  { title:'Back to Mira', text:'Return the crystals to Mira', target:() => ({ x:1120, y:1680, label:'Mira' }) },
  { title:'The Long Road North', text:'Carry the lamp-oil to Keeper Wren at Gullspire Light', target:() => ({ x:400, y:700, label:'Keeper Wren' }) },
  { title:'Light the Beacons', text:'Light the 3 road beacons (press E beside each)', target:(g) => nearestBeacon(g) },
  { title:'Festival at Emberfall', text:'Return to Castle Emberfall for the festival', target:() => ({ x:3150, y:860, label:'Castle Emberfall' }) },
  { title:'The Vale is Yours', text:'Free roam — find feathers, meet everyone, chase the sunset', target:() => ({ x:at('grove').x, y:at('grove').y, label:'Firefly Grove' }) },
];

function nearestCrystal(g) {
  let best = null, bd = 1e18;
  for (const c of g.crystals) if (!c.got) { const d = (c.x-g.p.x)**2 + (c.y-g.p.y)**2; if (d < bd) { bd = d; best = c; } }
  return best ? { x:best.x, y:best.y, label:'Sun-crystal' } : { x:1120, y:1680, label:'Mira' };
}
function nearestBeacon(g) {
  let best = null, bd = 1e18;
  for (const b of BEACONS) if (!g.beaconsLit.includes(b.id)) { const d = (b.x-g.p.x)**2 + (b.y-g.p.y)**2; if (d < bd) { bd = d; best = b; } }
  return best ? { x:best.x, y:best.y, label:best.name } : { x:3150, y:860, label:'Castle Emberfall' };
}
export function questTarget(g) { return QUESTS[Math.min(g.quest, QUESTS.length - 1)].target(g); }
export function questLine(g) {
  const q = QUESTS[Math.min(g.quest, QUESTS.length - 1)];
  let extra = '';
  if (g.quest === 1) extra = `  (${g.crystalsGot}/3)`;
  if (g.quest === 4) extra = `  (${g.beaconsLit.length}/3 lit)`;
  return { title:q.title, text:q.text + extra };
}
