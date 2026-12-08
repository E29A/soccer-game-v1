# Gullwick Harbour Cup

[![make.fun bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/E29A/soccer-game-v1/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/E29A/soccer-game-v1/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

Six-a-side soccer under harbour floodlights: Gullwick in coral stripes against
the Night Ferry in navy and mint. A complete match on a marked pitch with two
goals, two teams, a scoreboard and a 90-minute clock that ends at full time.

## Play

Open `game/index.html` in a desktop browser. No build step, no network.

- WASD / arrows: move
- Mouse: aim, click to pass, right-click to shoot
- Shift: sprint (drains stamina), Space: send a second presser, Tab: switch player
- E pass, Q shoot, P pause, R rematch

Passes lead the receiver into space, shots rise and dip, pressing and sprinting
drain per-player stamina, and the crowd, confetti and scoreboard react to goals.
Throw-ins, corners, goal kicks, posts, goalkeepers, kick-offs after goals and a
full-time stats panel (shots, passes, possession) complete the match.

## Layout

- `game/src/config.js` pitch, kits, tuning
- `game/src/world.js` match state, clock, resets
- `game/src/ai.js` formation zones, pressing, goalkeeping
- `game/src/actions.js` passing, shooting, tackling, out-of-bounds
- `game/src/render.js` quayside pitch, crowd, kits, HUD
- `game/src/input.js`, `game/src/audio.js`, `game/src/shots.js`, `game/src/main.js`
- `main.ts` hands `game/` and `screenshots/` in and writes `dossier.json`

MIT licensed.
