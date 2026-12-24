# Emberfall Vale — an open world in one valley

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/zeromix555/emberfall-vale/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/zeromix555/emberfall-vale/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An original open-world game in a desktop browser, from static files with no network requests. One whole valley — 4200×3000 of meadows, wheat fields, pine forest, a river with a waterfall and a lake, snow-capped mountains and a lantern-lit harbor — threaded by the Ember Road through eight named landmarks: Bramble Market, Saffron Windmill, Castle Emberfall, the Star Observatory, Lantern Harbor, Gullspire Light, Whisper Falls and Firefly Grove.

Entry for the make.fun bounty: https://make.fun/bounty/best-open-world-game-20261224-0000

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

`WASD`/arrows walk, `Shift` sprints, `E` talks to people and drives the ember cart, clicking anywhere sets a flag and travels there, `M` opens the full map, `H` is help, `N` mutes.

## The world

- **A route, not a corridor:** the Ember Road loops the whole vale; the golden quest diamond, dashed route, compass and minimap always show where the story pulls you, but every field, forest and shoreline is walkable (and drivable) off-road.
- **A quest chain across the map:** Mira's fading lamp sends you crystal-hunting in the meadows, north up the long road to Keeper Wren at the lighthouse, out to light the three road beacons, and home to the festival at Castle Emberfall — then free roam.
- **On foot or by vehicle:** walk with stamina sprint, or hop in the steam ember cart (throttle, steering, dust and lamp) and cross the valley in a minute.
- **Alive:** six named locals wander their home grounds with their own lines, a full day cycle turns dawn to dusk to a firefly night, the windmill sails turn, the lighthouse beam sweeps, market lanterns and road lamps glow after dark.
- **Discovery systems:** 8 landmarks to discover, 20 hidden sky-feathers, coins, a full parchment map that matches the world, and procedural WebAudio plucks and chimes. No image or audio files at all — everything is painted and sounded in code, seeded so the vale is the same every run.

## Layout

- `game/index.html` — the page shell.
- `game/src/world-data.js` — the valley: landmarks, the Ember Road, beacons, people, seeded props.
- `game/src/render.js` — terrain sheet, landmarks, trees, people and the ember cart, all painted in canvas.
- `game/src/quests.js` — the festival quest chain and its targets.
- `game/src/audio.js` — procedural WebAudio ambience and effects.
- `game/src/main.js` — loop, input, camera, HUD, minimap, full map, dialogue and screenshot staging.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` via `vendor/makefun-game.ts`.
- `screenshots/` — four real renders (Bramble Market at dusk, the full map, driving to Castle Emberfall, Gullspire Light at night).

## License

MIT — see `LICENSE`.
