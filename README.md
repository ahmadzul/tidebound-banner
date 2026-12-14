# Tidebound Banner — hold the drowning shrine

[![make.fun · best-turn-based-tactics-game-20261214-1600](https://make.fun/badge/best-turn-based-tactics-game-20261214-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261214-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261214-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261214-1600/ahmadzul/tidebound-banner/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261214-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261214-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261214-1600/ahmadzul/tidebound-banner/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261214-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261214-1600)

A complete turn-based tactics game for the make.fun bounty
[Make the best turn-based tactics game](https://make.fun/bounty/best-turn-based-tactics-game-20261214-1600).
Five banner-bearers — Bulwark, Lancer, Skirmisher, Archer and Tidecaller —
hold a tide shrine on a mangrove island against seven raiders led by two
brutes. Win by holding the shrine for two full rounds, or by breaking the
whole raider force. Lose the squad and the tide takes the banner.

## Play it

```sh
node serve.ts
# then open http://localhost:8080 in a desktop browser
```

Plain static files under `game/` — no build step, no network requests,
every scene painted and every sound synthesized by its own code.

| Input | On the island |
| --- | --- |
| Click blue tile | Move the active unit (terrain costs movement) |
| Click red-ringed foe | Strike — hit chance and damage previewed first |
| A / Ability button | Class ability: pierce, volley, heal, banner guard, dash-strike |
| Space / Wait | End this unit's turn |
| Right-click / Esc | Step back to the move choice |
| R / M | Restart battle / mute |

## The tactics

- **Initiative turns** — units act in speed order, shown in the turn strip.
- **Terrain matters** — mangrove cover is -25 hit and blocks shots, high
  ground grants +1 range, reefs and hills cost extra movement, water is
  impassable, and the shrine is the objective.
- **Flanks** — an ally behind your target grants +15 hit and +2 damage.
- **Counterattacks** — melee defenders answer at half damage.
- **Abilities combine** — the Bulwark's Banner Guard shields adjacent
  allies, the Tidecaller heals and cleanses salt hexes, the Archer's
  Shell Volley splashes a 3x3, the Lancer skewers through a line.
- **Honest odds** — every attack previews hit %, damage and the reasons
  (cover, flank, hex, guard) before you commit; misses explain their roll.
- **Raider AI** — scores every reachable tile and target: secures kills,
  focuses the wounded, hunts the healer, uses cover and contests the shrine.

## Layout

- `game/` — the playable game (`index.html` + `src/` ES modules, one job each:
  config, state, rules, ai, paint, ui, input, audio, shots, main)
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library
- `screenshots/` — four renders of the game's own code
- `serve.ts` — tiny static server for local play
