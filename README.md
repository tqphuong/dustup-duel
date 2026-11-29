# Dustup Duel — a two-player rooftop rumble

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/tqphuong/dustup-duel/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/tqphuong/dustup-duel/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

![cover](screenshots/1-title.jpg)

Two fighters, one keyboard, one rooftop at sunset. **Ember, the Rooftop
Brawler** (red and orange) takes on **Frost, the Icebox Kid** (blue) above a
city skyline, under a string of swaying bulbs, with a water tower and an
antenna blinking behind them. Best of three rounds, 60 seconds a round —
first to two round wins takes the match.

## Controls

| | Ember (left) | Frost (right) |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Punch | F | , (comma) |
| Kick | G | . (period) |
| Projectile | H — fireball | / — ice shard |

Press **Enter** or click to start the match, and again for a rematch.

## The fighting system

- **Frame-timed moves.** Every punch and kick has startup, active and
  recovery frames — a punch is quick (6 damage), a kick is slower and heavier
  (10 damage, bigger push). A strike only connects while it is live.
- **Blocking and chip damage.** Hold block to guard, but a blocked hit still
  deals 1 point of chip damage and shoves you back, so turtling forever loses.
- **Projectiles.** Ember throws a fireball, Frost an ice shard (9 damage, with
  a short cooldown). Opposing projectiles cancel each other mid-air.
- **Best of three.** 60 seconds a round; a K.O. or the healthier fighter when
  time runs out takes the round. A tied timer is a draw — nobody takes it.
  Round-win pips sit under each health bar, and the health bars show a white
  "ghost" that drains after damage so you can see the hit land.

## Entry layout

- `game/` — the game itself: `index.html` plus ES modules in `game/src/`
  (config, fighter state machine, input, synthesized WebAudio sound, canvas
  renderer, staged screenshot scenes, match flow). No libraries, no audio
  files, no network requests.
- `screenshots/` — title, mid-fight, projectile clash and K.O. shots.
- `main.ts` — the hand-in program (copies `game/` and `screenshots/` to the
  output dir and writes `dossier.json`); `serve.ts` serves the game locally.
- `vendor/makefun-game.ts` — the make.fun dossier library.

Play it locally: `node serve.ts`, then open http://localhost:8080.

## Referral

Play more games and bounties on make.fun: https://make.fun/r/3ccwy03x

## License

MIT — see [LICENSE](LICENSE).
