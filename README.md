[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/boom0936521977-cmyk/lantern-cup-pocket-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/boom0936521977-cmyk/lantern-cup-pocket-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Lantern Cup — Pocket Soccer

An original five-a-side soccer game that plays offline in a desktop browser.
The **Ember Foxes** (you) face the **Tide Otters** (AI) in a 3-minute match
under the lanterns: dribble, pass, shoot, tackle — most goals by the final
whistle wins the Lantern Cup.

Everything is hand-drawn on a canvas with code (striped pitch, two goals with
nets, painted boxes, a dotted crowd), and every sound is synthesized live with
WebAudio. No assets, no network requests: `game/` is plain static files.

## Play it

```sh
node serve.ts          # then open http://localhost:8080
```

(or serve `game/` with any static file server and open `index.html`.)

| Control | Action |
| --- | --- |
| WASD / Arrow keys | Move (you control the Fox with the gold ring; it switches to whoever is nearest the ball) |
| Mouse | Aim |
| Left click / Space | Shoot toward the aim point |
| Right click / E | Pass to the teammate best aligned with your aim |
| Shift | Sprint |
| R | Restart the match |
| M | Mute |

Features: player and AI teammates with formation movement, pressing and
tackling, goalkeepers that track the ball and clear it, goal detection with a
celebration and kickoff reset, a scoreboard and match clock in the HUD, and a
full-time screen with the result and instant restart.

## Hand it in (make.fun)

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with `vendor/makefun-game.ts` (the competition kit's library,
byte-for-byte unchanged).

## Layout

- `main.ts` — the hand-in program (Node 22+, standard library only)
- `vendor/makefun-game.ts` — kit library, unchanged
- `game/index.html` — the page; `game/src/` — the game itself:
  `config.js` (tuning), `world.js` (match simulation & AI), `render.js`
  (canvas art & screens), `input.js` (keyboard + mouse), `audio.js`
  (synthesized sounds), `shots.js` (the deterministic screenshot scenes
  behind `?shot=start|play|goal|end`), `main.js` (boot & loop)
- `screenshots/` — real renders of the game taken in a browser via the
  `?shot=` scenes listed in `shots.json`
- `serve.ts` — a tiny local static server for play-testing

Licensed under the MIT License (see `LICENSE`).
