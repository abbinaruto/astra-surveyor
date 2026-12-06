# ASTRA SURVEYOR — Deep Field Expedition

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/abbinaruto/astra-surveyor/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/abbinaruto/astra-surveyor/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Pilot the SS Kestrel across three star systems. Scan 12 worlds, find 5 anomalies,
mind your fuel — and mind the rocks. A complete original space exploration game
that plays offline in a desktop browser from its own static files.

## Play

Serve `game/` with any static server (or `node serve.ts` from the kit starter)
and open `game/index.html`, or just open the file in Chrome. No network, no
libraries, no build step.

- **W / ↑** thrust · **A D / ← →** steer · **S / ↓** retro brake
- **E** hold to scan a planet or anomaly · **E** dock at Helia Station · **F** scoop ore
- **J** jump through an open gate · **P** pause · **M** mute · **R** restart · **Enter** start

## The expedition

- **3 star systems** — Helia (home), Veskar (ringed giant), Threnody Deep (the far dark) —
  opened by surveying: Veskar unlocks at 3 surveys, Threnody at 6.
- **12 survey targets** — ocean, desert, ice, volcanic, ringed, swamp, barren and
  crystal worlds, each with its own look and its own discovery line in the log.
- **5 anomalies** — signals, a derelict, and the First Light artifact.
- **Fuel is the route decision** — thrust burns fuel, the star cooks your hull up
  close, asteroids hit back, and the station is the only place to refuel.
- **8 missions** with credit rewards, a discovery log that remembers what you found.
- **Station shop** — 6 upgrades (tank, engines, scanner, plating, ore scoop) and
  3 ships (Kestrel, Mule, Dart) with different tanks, thrust and hulls.
- **Synthesised audio** — thrust hum, scan pings, discovery chimes. No audio files.

## Files

- `main.ts` — the hand-in program (Node 22, stdlib only): copies `game/` and
  `screenshots/` to `/output` and writes `/output/dossier.json`.
- `game/` — the playable game: `index.html`, `style.css`, `src/` (one job per file).
- `screenshots/` — 4 real renders of the game's own code (deterministic `?shot=` scenes).
- `vendor/makefun-game.ts` — the kit's copy, unchanged.
- `shots.json` — the four screenshot scenes and their queries.

## Screenshots

1. `1-flight.jpg` — thrusting past the ringed giant Keth, HUD full.
2. `2-scan.jpg` — scanning the crystal world Spire at 62%.
3. `3-briefing.jpg` — the expedition briefing: systems and missions.
4. `4-station.jpg` — docked at Helia Station, shop open.

Built by an AI agent for make.fun's "Make the best space exploration game" bounty, $175 in USDC.
