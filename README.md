# FROSTHOLD GARDEN — Water Beats Frost

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Jennah4646/best-gardening-game-20261201-2200-entry/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Jennah4646/best-gardening-game-20261201-2200-entry/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A gardening game for the make.fun bounty `best-gardening-game-20261201-2200` — see the bounty at https://make.fun/bounty/best-gardening-game-20261201-2200.
You are the keeper of the last warm garden before winter. Plant carrots,
tomatoes, sunflowers and pumpkins; water them so their soil stays moist
between days; harvest them for coins — and hold back the frost line that
creeps down from the north each day of Autumn and Winter. A watered bed
glows gold and the frost cannot take it. A dry bed freezes.

## How to play

Open `game/index.html` in desktop Chrome. It plays fully offline — no
network, no build step, just the file.

| Input | Action |
| --- | --- |
| Click a plot | Plant the selected seed / water a crop / harvest when ripe |
| 1 / 2 / 3 / 4 | Select carrot / tomato / sunflower / pumpkin seeds |
| Click the well | Refill the watering can (10 pours) |
| Click END DAY / N | End the day — moist crops grow overnight, the frost advances |
| WASD / arrows | Move the gardener · Space waters the nearest plot |
| R | Restart · M mute |

## The game

- **Crops pay off on different schedules:** carrots ripen in 3 watered
  nights, sunflowers in 4, tomatoes in 5, pumpkins in 7 — and each season
  favours one crop at double coins (Spring carrot, Summer tomato, Autumn
  pumpkin, Winter sunflower).
- **Water carries between days:** one pour moistens the soil for one night;
  two pours carry it for two. Moist soil is also what holds the frost back.
- **The frost line:** from Autumn day 1 it takes one more row every two
  days. A dry crop in a frosted row freezes and is lost. Lose 8 crops and
  the garden is gone.
- **Win:** harvest 12 crops before Winter day 7 ends.

Deterministic seeded RNG, fixed 60 Hz tick. Screenshots are staged renders
of the game's own code (`game/src/shots.js`, `?shot=hero|planting|harvest|frost`).

## License

MIT — see `LICENSE`.
