# LONG DRIFT: Chart the Veil

[![make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Syafriip/makefun-space-game-entry/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Syafriip/makefun-space-game-entry/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

**LONG DRIFT: Chart the Veil — 24 named systems, 3 sectors, 1 survey ship, 0 second chances on fuel.**

You are the survey ship **ISV Serai**, charting the Veil Nebula for the
Cartographers' Guild. A complete 2D space exploration game in vanilla
JavaScript (canvas, no library, no network): thrust-and-drift flight, a star
map of 24 systems in 3 sectors, scanning that answers, and a Captain's Log of
everything you find.

## The game

- **Fly**: WASD / arrow keys thrust, with real inertia — an engine trail and a
  drift vector show where you are actually going. Every burn spends fuel.
- **Jump**: from the star map (M), click a system and press J. Jumps cost fuel
  by distance and one sol of ship time — a route is a decision.
- **Scan**: get close to a planet and hold S. The scan ring answers with planet
  type, resource and Data. Scanning every body in a system charts it.
- **Survive**: skim gas giants for free fuel, or dock at the 3 Guild stations
  (E) and spend Data on refuel, a storm shield, or bigger tanks. Storm systems
  bleed hull without a shield.
- **Discover**: fuel caches, a wormhole pair that crosses the Veil for free, a
  derelict with a salvage-or-leave choice, and two Lost Gates that open when a
  sector is fully charted. Chart all 24 systems to win.

HUD at all times: **FUEL / DATA / HULL / SOL**, plus the Captain's Log.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` from any static server. No build step, no network.

## Screenshots

Real renders of the game's own code (`?shot=chart|drift|discovery|gate`):

1. `1-chart.jpg` — star map mid-survey: route plotted, log full of finds.
2. `2-drift.jpg` — in-system flight: scanning a ringed gas giant at 55%.
3. `3-discovery.jpg` — the derelict ISV Halcyon: salvage her logs, or leave her.
4. `4-gate.jpg` — sector charted: The Long Gate stands open to The Veil Deep.

## Structure

One job per file, named for what it does (15 source files, 64 KiB):

| File | Job |
|---|---|
| `game/src/main.js` | boot, loop, screens |
| `game/src/state.js` | game state + the one rules step |
| `game/src/world.js` | the seeded galaxy: sectors, systems, planets |
| `game/src/random.js` | seeded RNG (one seed, one Veil) |
| `game/src/ship.js` | thrust, drift, fuel burn, jump cost |
| `game/src/navigation.js` | star map routes, jumps, gates |
| `game/src/scan.js` | scanning, charting, gas-giant skimming |
| `game/src/discoveries.js` | caches, wormhole, derelict, storms |
| `game/src/trade.js` | station offers: refuel, shield, tank |
| `game/src/render.js` | canvas: nebula, planets, ship, trails |
| `game/src/hud.js` | resource bar + Captain's Log |
| `game/src/audio.js` | WebAudio synth blips, no files |
| `game/src/input.js` | keyboard + mouse |
| `game/src/shots.js` | screenshot scenes (scripted autopilot) |

`main.ts` (Node 22, stdlib only) hands the game in: it copies `game/` and
`screenshots/` to `/output` and writes `dossier.json` with the vendored
make.fun library. It runs twice and writes identical bytes.

## Entry

Built for the make.fun bounty
[Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
(`best-space-exploration-game-20261204-1200`, $175, 50 paid places).
Original idea, art, sounds and names throughout.

## License

MIT — see [LICENSE](LICENSE).
