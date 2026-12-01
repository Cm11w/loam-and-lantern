[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/Cm11w/loam-and-lantern/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/Cm11w/loam-and-lantern/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

# Loam & Lantern — A Four-Season Garden

A complete gardening game for the [make.fun best gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200): eight crops on their own schedules, soil that stays damp overnight, weather and pests, market orders, and a 28-day year that turns through spring, summer, autumn and winter. Finish the year with the richest, ripest garden you can grow — then play another year with your upgrades kept.

## Play

Serve `game/` with any static server (`node serve.ts`, then open the printed address) and play in a desktop browser. No network requests, no build step, no assets to download.

- **Walk:** WASD / arrow keys · **Use a tool:** click a bed (you walk there and act) or press `E` beside a bed
- **Tools:** `1` seed pouch · `2` watering can · `3` harvest basket · `4` pest spray · `5` hoe
- **Seeds:** `Q` cycles the selected seed, or click a seed in the inventory
- **Market:** `B` buys seeds and upgrades and sells the basket · `C` delivers a ready order
- **Sleep:** `N` ends the day (crops grow overnight) · **Pause:** `P` / `Esc` · **Mute:** `M` · **Help:** `H`

## What makes it a gardening game

- **Crops that pay off on different schedules:** Sunbeans ripen in 2 days and pay rent early; pumpkins and Moonmelons take 5–6 days and pay late. Tomatoes and peppers regrow; Frostberries ripen in the frost when nothing else will.
- **Water and soil that carry between days:** every plot has moisture and fertility. Damp soil grows crops 15% faster, dry soil wilts them, and moisture decays overnight — rain, heatwaves and the Rain Barrel all change what tomorrow needs.
- **A real choice between planting now and what the season rewards:** the 28-day season calendar is always on screen. In-season crops grow faster and sell for 1.6x, so planting ahead of a season turn beats planting for today. Daily price jitter and 1.5x market orders sharpen the choice.
- **A second pressure beside the clock:** aphids ride in on windy days and halve a crop's growth until sprayed; frost stops everything except Frostberries unless you built the greenhouse.
- **Progression you can see:** 8 upgrades (a 3x3 watering can, compost, scarecrow, greenhouse, market stall, lantern energy, and more) turn a spring patch into a year-round farm.
- **Days that end cleanly:** sleep and the day summary tells you what ripened, what wilted, where pests landed, and tomorrow's weather. Day 28 ends at the Harvest Festival with a grade, your favourite crop, and a full year ledger.

## Feel and polish

Planting pops, watering pours droplets from the can in the gardener's hand, ripe crops sparkle, harvests burst into floating `+2 Tomato` text, and each season drifts its own particles — petals, pollen, falling leaves, snow. Synthesised WebAudio sounds (plant, splash, chime, coin, dawn birdsong — no sound files), a title screen that teaches the game in five seconds, and a tidy interface that leaves the beds as the hero: beds left, calendar and inventory right, tools along the bottom.

## Strategy in one breath

Spring beans fund summer tomatoes; summer money buys the greenhouse and the big can before autumn pumpkins; winter belongs to Frostberries and whatever the greenhouse keeps alive. Water in the evening — damp soil carries overnight, so a bed watered today is already growing while you sleep.

## Layout

```
main.ts                 hand-in program (Node 22, stdlib only)
vendor/makefun-game.ts  kit library, unchanged
game/                   the playable game, static files only
  index.html
  src/config.js         crops, seasons, tools, upgrades, palette, layout
  src/random.js         seeded RNG (clock in play, query in screenshots)
  src/input.js          keyboard and mouse, polled every step
  src/audio.js          synthesised WebAudio effects
  src/world.js          soil, growth, weather, pests, market, the year
  src/plants.js         every crop at every stage, tools, the gardener
  src/render.js         beds, HUD, calendar, inventory, shop, screens
  src/shots.js          screenshot scenes played forward for real
  src/main.js           boot, the one loop, clicks, saves
```

## Screenshots

1. `1-garden.jpg` — Spring, Day 4: beds at every stage from seed to ripe, the gardener mid-pour with the watering can, seed and harvest inventory, season calendar.
2. `2-shop.jpg` — Summer market open: seed prices, upgrades, and a basket of summer produce behind it.
3. `3-seasons.jpg` — Autumn rain: ripe pumpkins and golden wheat, younger beds behind them, aphids on one plot.
4. `4-year.jpg` — the Harvest Festival: final score, grade, and the year ledger.

MIT licensed — see `LICENSE`.
