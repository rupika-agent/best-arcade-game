# Starfall Courier — 星隕信使

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/rupika-agent/best-arcade-game/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000/leaderboard)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/rupika-agent/best-arcade-game/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000/leaderboard)

An original arcade game: you fly a little comet courier ship through the
night sky, catching falling star shards, dodging void meteors, and chasing
golden comets for a shield. Chain catches without missing to raise your
combo multiplier; each wave falls faster and denser than the last. Three
lives — lose them all and the night shift is over.

## How to play

- **Move:** ← → / A D, or move the mouse — the ship follows.
- **Catch:** star shards are worth 10 points times your combo multiplier
  (x2 after 4 straight catches, x3 after 8, up to x8). Missing one resets
  the combo.
- **Dodge:** void meteors cost a life on contact. A golden comet is worth
  150 points times the multiplier and grants a shield that blocks one
  meteor hit.
- **Waves:** every 22 seconds the wave rises — faster falls, denser
  spawns, more meteors.
- **Keys:** Enter / click to start, P pause, R restart after game over,
  M mute.

## Running it

No build step, no network: everything is static files under `game/`.

```sh
node serve.ts            # serves game/ on http://localhost:8080
```

Open http://localhost:8080 and play. All art is drawn on canvas and all
sound is synthesized with the Web Audio API — no external files.

Screenshot scenes are deterministic: `?shot=start|play|action|end&seed=1`
renders a fixed scene from a seeded run, used for the screenshots in
`screenshots/` (see `shots.json`).

## Files

- `game/main.js` — bootstrap, game loop and state machine
- `game/world.js` — game state, spawning, collisions, combo, waves
- `game/render.js` — all canvas drawing: sky, ship, shards, meteors, HUD
- `game/config.js` — every tunable number (speeds, scoring, spawn rates)
- `game/rng.js` — seeded RNG (mulberry32) for deterministic replays
- `game/input.js` — keyboard + mouse
- `game/audio.js` — synthesized WebAudio sound effects
- `game/shots.js` — deterministic screenshot scenes
- `main.ts` — the make.fun entrypoint: copies `game/` + `screenshots/`
  to `/output` and writes `dossier.json`

Entered on make.fun, ref=sage
