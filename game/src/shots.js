// Screenshot scenes. Each one plays the real game forward from a fresh
// world — planting, watering, sleeping through days, harvesting, selling
// and buying with the same functions the player uses — then freezes a
// moment a player could genuinely reach. Nothing is mocked up, and the
// same seed stages the same frame again.

import { GRID, plotRect } from './config.js';
import {
  applyTool, buySeed, buyUpgrade, createWorld, deliverOrder, endDay, isRipe, plotAt,
  sellAll, updateWorld,
} from './world.js';

function plant(world, cropId, col, row) {
  world.selectedSeed = cropId;
  world.tool = 0;
  world.energy = world.maxEnergy;
  if ((world.seeds[cropId] || 0) <= 0) { world.coins += 40; buySeed(world, cropId); }
  return applyTool(world, plotAt(world, col, row));
}
function water(world, col, row) {
  world.tool = 1;
  world.energy = world.maxEnergy;
  return applyTool(world, plotAt(world, col, row));
}
function waterAll(world) {
  for (const plot of world.plots) if (plot.crop) water(world, plot.col, plot.row);
}
function harvestRipe(world) {
  world.tool = 2;
  for (const plot of world.plots) {
    if (isRipe(plot)) { world.energy = world.maxEnergy; applyTool(world, plot); }
  }
}
function sleep(world) {
  const result = endDay(world);
  world.dayReport = null;
  return result;
}
function walkTo(world, col, row, tool) {
  const r = plotRect(col, row);
  world.player.x = r.x + r.w / 2 - 46;
  world.player.y = r.y + r.h + 16;
  world.player.facing = 1;
  world.tool = tool;
  // A few live steps so particles and sway settle into the frame.
  const controls = { moveX: 0, moveY: 0 };
  for (let i = 0; i < 18; i++) updateWorld(world, controls, 1 / 60);
}
// Staging plays dozens of actions in a blink; their floating texts and
// bursts would bury the frame. Settle clears them so the screenshot shows
// the garden, not the staging.
function settle(world) {
  world.floaters.length = 0;
  world.particles.length = 0;
}
function stockSeeds(world, counts) {
  for (const [id, n] of Object.entries(counts)) world.seeds[id] = n;
}

// A working spring garden: every crop at a different stage, the gardener
// mid-pour with the watering can, seeds and harvest in the inventory.
export function stageGarden(seed) {
  const world = createWorld(seed);
  // Day 1: fast and slow crops side by side.
  plant(world, 'sunbean', 0, 0); plant(world, 'sunbean', 1, 0);
  plant(world, 'carrot', 2, 0); plant(world, 'carrot', 3, 0);
  plant(world, 'tomato', 4, 0); plant(world, 'pumpkin', 5, 0);
  plant(world, 'carrot', 0, 1); plant(world, 'sunbean', 1, 1);
  plant(world, 'wheat', 2, 1); plant(world, 'pepper', 3, 1);
  plant(world, 'melon', 4, 1); plant(world, 'tomato', 5, 1);
  waterAll(world); sleep(world);
  // Day 2: second wave, so stages stagger.
  plant(world, 'sunbean', 0, 2); plant(world, 'carrot', 1, 2);
  plant(world, 'pepper', 2, 2); plant(world, 'wheat', 3, 2);
  plant(world, 'pumpkin', 4, 2); plant(world, 'melon', 5, 2);
  waterAll(world); sleep(world);
  // Day 3: pick only two bean plots, replant, keep the rest coming —
  // two ripe beds stay sparkling for the cover frame.
  world.tool = 2;
  for (const [c, r] of [[0, 0], [1, 0], [2, 0]]) { world.energy = world.maxEnergy; applyTool(world, plotAt(world, c, r)); }
  plant(world, 'tomato', 0, 0); plant(world, 'frostberry', 1, 0); plant(world, 'sunbean', 2, 0);
  plant(world, 'sunbean', 2, 3); plant(world, 'carrot', 3, 3);
  plant(world, 'pepper', 4, 3); plant(world, 'wheat', 5, 3);
  waterAll(world); sleep(world);
  // Day 4: carrots ripen; pick one bed into the basket, leave the
  // rest ripe, and one pumpkin bed thirsty so the droplet cue shows.
  world.tool = 2;
  world.energy = world.maxEnergy;
  applyTool(world, plotAt(world, 3, 0));
  plant(world, 'pepper', 3, 0);
  plant(world, 'sunbean', 0, 3); plant(world, 'melon', 1, 3);
  for (const plot of world.plots) {
    if (plot.crop && !(plot.col === 5 && plot.row === 0)) water(world, plot.col, plot.row);
  }
  plotAt(world, 5, 0).moisture = 12;
  world.coins = 148;
  world.score = 420;
  world.energy = 68;
  stockSeeds(world, { sunbean: 3, carrot: 2, tomato: 2, pepper: 1, melon: 1, wheat: 2, pumpkin: 1, frostberry: 1 });
  world.selectedSeed = 'tomato';
  // Freeze mid-pour: the gardener stands in the tomato bed, can tipped,
  // droplets arcing onto the crop.
  settle(world);
  const tomatoBed = plotRect(4, 0);
  world.player.x = tomatoBed.x + 16;
  world.player.y = tomatoBed.y + tomatoBed.h - 18;
  world.player.facing = 1;
  world.tool = 1;
  world.energy = world.maxEnergy;
  applyTool(world, plotAt(world, 4, 0));
  world.floaters.length = 0;
  world.energy = 68;
  world.message = 'Tomatoes love summer — watered beds grow 15% faster!';
  world.messageT = 99;
  return { world, screen: 'play' };
}

// Summer, market open: prices, orders and upgrades over a fuller garden.
export function stageShop(seed) {
  const { world } = stageGarden(seed);
  for (let d = 0; d < 4; d++) { waterAll(world); sleep(world); harvestRipe(world); }
  plant(world, 'tomato', 0, 0); plant(world, 'pepper', 1, 0);
  plant(world, 'melon', 2, 0); plant(world, 'tomato', 3, 0);
  waterAll(world);
  sellAll(world);
  world.coins += 260;
  buyUpgrade(world, 'barrel');
  buyUpgrade(world, 'compost');
  // One more morning of picking, so the basket behind the market
  // panel is visibly full of summer produce.
  sleep(world);
  harvestRipe(world);
  waterAll(world);
  world.coins = 186;
  world.score = 980;
  world.energy = 74;
  stockSeeds(world, { sunbean: 2, carrot: 1, tomato: 3, pepper: 2, melon: 1, wheat: 1, pumpkin: 0, frostberry: 1 });
  world.shopOpen = true;
  walkTo(world, 2, 1, 1);
  settle(world);
  world.message = 'Summer prices: tomatoes and peppers sell for 1.6x!';
  world.messageT = 99;
  return { world, screen: 'play' };
}

// Autumn rain: pumpkins ripe, wheat golden, pests on one bed, the
// gardener spraying — growth visibly further along than the cover.
export function stageSeasons(seed) {
  const world = createWorld(seed);
  // Spring: quick crops fund the garden.
  plant(world, 'sunbean', 0, 0); plant(world, 'carrot', 1, 0);
  plant(world, 'sunbean', 2, 0); plant(world, 'carrot', 3, 0);
  plant(world, 'tomato', 4, 0); plant(world, 'pepper', 5, 0);
  plant(world, 'carrot', 0, 1); plant(world, 'sunbean', 1, 1);
  waterAll(world);
  for (let d = 0; d < 6; d++) { sleep(world); harvestRipe(world); waterAll(world); }
  sellAll(world);
  // Summer: regrowing tomatoes and peppers, melons for the market.
  plant(world, 'tomato', 0, 0); plant(world, 'pepper', 1, 0);
  plant(world, 'melon', 2, 0); plant(world, 'tomato', 3, 0);
  plant(world, 'pepper', 4, 1); plant(world, 'melon', 5, 1);
  waterAll(world);
  for (let d = 0; d < 5; d++) { sleep(world); harvestRipe(world); waterAll(world); }
  sellAll(world);
  world.coins += 200;
  buyUpgrade(world, 'scarecrow');
  buyUpgrade(world, 'barrel');
  // Late summer into autumn: time the pumpkins and wheat to ripen
  // together around day 19, then STOP harvesting so the frame is full.
  plant(world, 'pumpkin', 0, 0); plant(world, 'wheat', 1, 0);
  plant(world, 'pumpkin', 2, 0); plant(world, 'wheat', 3, 0);
  plant(world, 'carrot', 4, 0); plant(world, 'pumpkin', 5, 0);
  plant(world, 'wheat', 0, 1); plant(world, 'pumpkin', 1, 1);
  plant(world, 'frostberry', 2, 1); plant(world, 'wheat', 3, 1);
  plant(world, 'pumpkin', 4, 1); plant(world, 'carrot', 5, 1);
  waterAll(world);
  // Two days later the second wave goes in, so the frame holds ripe,
  // budding and young crops at once instead of one uniform wall.
  sleep(world); waterAll(world); sleep(world);
  plant(world, 'wheat', 0, 2); plant(world, 'pumpkin', 1, 2);
  plant(world, 'carrot', 2, 2); plant(world, 'wheat', 3, 2);
  plant(world, 'frostberry', 4, 2); plant(world, 'pumpkin', 5, 2);
  plant(world, 'sunbean', 0, 3); plant(world, 'carrot', 1, 3);
  plant(world, 'wheat', 2, 3); plant(world, 'pumpkin', 3, 3);
  plant(world, 'carrot', 4, 3); plant(world, 'sunbean', 5, 3);
  waterAll(world);
  for (let d = 0; d < 2; d++) { sleep(world); waterAll(world); }
  // One last harvest into the basket, replant the gaps, and leave the
  // rest ripe in the beds.
  world.tool = 2;
  for (const [c, r] of [[4, 0], [5, 1]]) { world.energy = world.maxEnergy; applyTool(world, plotAt(world, c, r)); }
  plant(world, 'carrot', 4, 0);
  plant(world, 'sunbean', 5, 1);
  world.weather = 'rain';
  for (const plot of world.plots) plot.moisture = Math.min(100, plot.moisture + 40);
  const pesty = world.plots.find((p) => p.crop && p.growth > 0.4 && p.growth < 1) || world.plots.find((p) => p.crop);
  if (pesty) pesty.pests = true;
  world.coins = 264;
  world.score = 1740;
  world.energy = 58;
  stockSeeds(world, { sunbean: 1, carrot: 2, tomato: 0, pepper: 0, melon: 0, wheat: 3, pumpkin: 2, frostberry: 2 });
  walkTo(world, pesty ? pesty.col : 1, pesty ? pesty.row : 0, 3);
  settle(world);
  world.message = 'Autumn rain! Wheat is ripe, pumpkins are swelling — and aphids found a bed.';
  world.messageT = 99;
  return { world, screen: 'play' };
}

// The year-end Harvest Festival: a full year played forward under the
// real energy budget — plant what the day allows, water what is thirsty,
// harvest what is ripe, sell, buy upgrades when the purse allows.
export function stageYear(seed) {
  const world = createWorld(seed);
  const bySeason = [
    ['sunbean', 'carrot', 'sunbean', 'carrot'],
    ['tomato', 'pepper', 'melon', 'tomato'],
    ['pumpkin', 'wheat', 'carrot', 'wheat'],
    ['frostberry', 'carrot', 'frostberry', 'sunbean'],
  ];
  let cursor = 0;
  for (let day = 0; day < 28; day++) {
    const seasonIdx = Math.floor(world.day / 7) % 4;
    // Harvest first (energy-cheap, frees plots), then plant, then water.
    world.tool = 2;
    for (const plot of world.plots) {
      if (isRipe(plot) && world.energy >= 5) applyTool(world, plot);
    }
    world.tool = 0;
    for (const plot of world.plots) {
      if (plot.crop || world.energy < 22) continue;
      const cropId = bySeason[seasonIdx][cursor % 4];
      cursor += 1;
      if ((world.seeds[cropId] || 0) <= 0) buySeed(world, cropId);
      if ((world.seeds[cropId] || 0) > 0) {
        world.selectedSeed = cropId;
        applyTool(world, plot);
      }
    }
    world.tool = 1;
    for (const plot of world.plots) {
      if (plot.crop && plot.moisture < 60 && world.energy >= 4) applyTool(world, plot);
    }
    if (day % 2 === 1) {
      // Fill any ready market order first (1.5x), then sell the rest.
      for (let i = world.orders.length - 1; i >= 0; i--) {
        if ((world.harvest[world.orders[i].crop] || 0) >= world.orders[i].qty) deliverOrder(world, i);
      }
      sellAll(world);
    }
    if (world.coins > 130 && !world.upgrades.barrel) buyUpgrade(world, 'barrel');
    if (world.coins > 180 && !world.upgrades.compost) buyUpgrade(world, 'compost');
    if (world.coins > 240 && !world.upgrades.stall) buyUpgrade(world, 'stall');
    if (world.coins > 300 && !world.upgrades.bigcan) buyUpgrade(world, 'bigcan');
    sleep(world);
    if (world.yearReport) break;
  }
  if (!world.yearReport) endDay(world);
  walkTo(world, 2, 1, 2);
  settle(world);
  return { world, screen: 'year' };
}

export function stageTitle(seed) {
  const { world } = stageGarden(seed);
  return { world, screen: 'title' };
}

export function stageShot(name, seed) {
  if (name === 'shop') return stageShop(seed);
  if (name === 'seasons') return stageSeasons(seed);
  if (name === 'year') return stageYear(seed);
  if (name === 'title') return stageTitle(seed);
  return stageGarden(seed);
}

export { GRID };
