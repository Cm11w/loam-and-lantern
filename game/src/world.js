// The garden itself: beds and soil, crop growth across days, weather,
// pests, the market with its orders, upgrades, and the year. Pure logic —
// no canvas, no DOM — so the screenshot scenes and the headless tests can
// play the real game forward with the same functions the player uses.

import {
  BASE_ENERGY, CROPS, GRID, SEASONS, START_COINS, TOOLS, UPGRADES, YEAR_DAYS,
  cropById, plotRect, seasonOfDay,
} from './config.js';
import { makeRandom, pick, range } from './random.js';

export const STAGE_NAMES = ['Seed', 'Sprout', 'Young', 'Budding', 'Ripe'];

export function createWorld(seed) {
  const rng = makeRandom(seed);
  const plots = [];
  for (let row = 0; row < GRID.rows; row++) {
    for (let col = 0; col < GRID.cols; col++) {
      plots.push({
        col, row, crop: null, growth: 0, moisture: 55, fertility: 0.5,
        pests: false, wilt: 0, harvestsLeft: 0, plantedDay: 0, sway: rng() * 6.28,
      });
    }
  }
  const world = {
    rng, seed, time: 0, dayTime: 0, day: 1, year: 1,
    coins: START_COINS, energy: BASE_ENERGY, maxEnergy: BASE_ENERGY,
    score: 0, totalEarned: 0, totalHarvested: 0, contractsDone: 0,
    plots,
    seeds: { sunbean: 6, carrot: 4, tomato: 2, pepper: 0, melon: 0, wheat: 0, pumpkin: 0, frostberry: 0 },
    harvest: {},
    selectedSeed: 'sunbean', tool: 1,
    upgrades: {},
    orders: [],
    weather: 'sunny', forecast: 'sunny',
    player: { x: 430, y: 560, vx: 0, vy: 0, facing: 1, walkPhase: 0, actionT: 0, actionKind: '' },
    moveTarget: null, queuedPlot: null,
    particles: [], floaters: [], events: [],
    message: 'Spring, Day 1 — plant Sunbeans, then water them!',
    messageT: 6,
    dayReport: null, yearReport: null,
    stats: { planted: 0, watered: 0, sprayed: 0, bestCrop: '', bestCropCount: 0, byCrop: {} },
    shopOpen: false, helpOpen: false,
    prices: {},
  };
  for (const crop of CROPS) world.harvest[crop.id] = 0;
  rollWeather(world, true);
  rollPrices(world);
  refillOrders(world);
  return world;
}

export function seasonIndex(world) { return seasonOfDay(world.day); }
export function season(world) { return SEASONS[seasonIndex(world)]; }
export function plotAt(world, col, row) { return world.plots[row * GRID.cols + col]; }
export function stageOf(plot) {
  if (!plot.crop) return -1;
  if (plot.growth >= 1) return 4;
  return Math.min(3, Math.floor(plot.growth * 4));
}
export function isRipe(plot) { return !!plot.crop && plot.growth >= 1; }

function emit(world, kind, data) { world.events.push({ kind, ...data }); }
function say(world, text) { world.message = text; world.messageT = 5; }

function rollWeather(world, first) {
  const s = seasonIndex(world);
  const table = [
    ['sunny', 'sunny', 'rain', 'rain', 'windy'],
    ['sunny', 'sunny', 'heat', 'heat', 'rain'],
    ['sunny', 'rain', 'windy', 'windy', 'sunny'],
    ['frost', 'frost', 'sunny', 'windy', 'rain'],
  ][s];
  world.weather = first ? 'sunny' : world.forecast;
  world.forecast = pick(world.rng, table);
  if (world.weather === 'rain') {
    for (const plot of world.plots) plot.moisture = Math.min(100, plot.moisture + 45);
  }
}

export function priceOf(world, cropId) {
  const crop = cropById(cropId);
  const s = seasonIndex(world);
  const seasonMul = crop.season === s ? 1.6 : Math.abs(crop.season - s) === 2 ? 0.7 : 1.0;
  const stallMul = world.upgrades.stall ? 1.2 : 1.0;
  return Math.max(1, Math.round(crop.sell * seasonMul * stallMul * (world.prices[cropId] || 1)));
}
function rollPrices(world) {
  for (const crop of CROPS) world.prices[crop.id] = range(world.rng, 0.85, 1.2);
}
export function seedCost(world, cropId) {
  const crop = cropById(cropId);
  return Math.max(1, Math.round(crop.seed * (world.upgrades.satchel ? 0.75 : 1)));
}

function refillOrders(world) {
  const s = seasonIndex(world);
  while (world.orders.length < 2) {
    const inSeason = CROPS.filter((c) => (c.season === s || c.season === (s + 1) % 4)
      && !world.orders.some((o) => o.crop === c.id));
    const crop = pick(world.rng, inSeason.length ? inSeason : CROPS);
    const qty = 2 + Math.floor(world.rng() * 3);
    const reward = Math.round(priceOf(world, crop.id) * qty * 1.5) + 10;
    world.orders.push({ crop: crop.id, qty, reward, daysLeft: 4 + Math.floor(world.rng() * 3) });
  }
}

export function deliverOrder(world, index) {
  const order = world.orders[index];
  if (!order) return false;
  if ((world.harvest[order.crop] || 0) < order.qty) {
    say(world, `Need ${order.qty} ${cropById(order.crop).name} in the basket first.`);
    emit(world, 'denied');
    return false;
  }
  world.harvest[order.crop] -= order.qty;
  world.coins += order.reward;
  world.totalEarned += order.reward;
  world.contractsDone += 1;
  world.score += 50 + order.reward;
  say(world, `Order delivered! +${order.reward} coins.`);
  emit(world, 'order', { coins: order.reward });
  world.orders.splice(index, 1);
  refillOrders(world);
  return true;
}

export function sellAll(world) {
  let earned = 0;
  let count = 0;
  for (const crop of CROPS) {
    const n = world.harvest[crop.id] || 0;
    if (n > 0) { earned += n * priceOf(world, crop.id); count += n; world.harvest[crop.id] = 0; }
  }
  if (count === 0) { say(world, 'The basket is empty — harvest something ripe first.'); emit(world, 'denied'); return 0; }
  world.coins += earned;
  world.totalEarned += earned;
  world.score += earned;
  say(world, `Sold ${count} harvest for ${earned} coins.`);
  emit(world, 'coin', { coins: earned });
  return earned;
}

export function buySeed(world, cropId) {
  const cost = seedCost(world, cropId);
  if (world.coins < cost) { say(world, `Not enough coins for ${cropById(cropId).name} seeds.`); emit(world, 'denied'); return false; }
  world.coins -= cost;
  world.seeds[cropId] = (world.seeds[cropId] || 0) + 1;
  emit(world, 'coin', { coins: -cost });
  return true;
}

export function buyUpgrade(world, upgradeId) {
  const up = UPGRADES.find((u) => u.id === upgradeId);
  if (!up || world.upgrades[upgradeId]) return false;
  if (world.coins < up.cost) { say(world, `The ${up.name} costs ${up.cost} coins.`); emit(world, 'denied'); return false; }
  world.coins -= up.cost;
  world.upgrades[upgradeId] = true;
  if (upgradeId === 'lantern') { world.maxEnergy = BASE_ENERGY + 30; world.energy += 30; }
  if (upgradeId === 'compost') for (const plot of world.plots) plot.fertility = Math.min(1, plot.fertility + 0.4);
  say(world, `${up.name} installed! ${up.blurb}`);
  emit(world, 'order', { coins: -up.cost });
  return true;
}

function spendEnergy(world, amount) {
  if (world.energy < amount) {
    say(world, 'Out of energy — press N to sleep and start a new day.');
    emit(world, 'denied');
    return false;
  }
  world.energy -= amount;
  return true;
}

export function applyTool(world, plot) {
  if (!plot) return false;
  const tool = TOOLS[world.tool];
  const rect = plotRect(plot.col, plot.row);
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  world.player.actionT = 0.45;
  world.player.actionKind = tool.id;
  world.player.facing = cx >= world.player.x ? 1 : -1;

  if (tool.id === 'seed') {
    if (plot.crop) { say(world, 'That plot is already growing something.'); emit(world, 'denied'); return false; }
    if ((world.seeds[world.selectedSeed] || 0) <= 0) {
      say(world, `No ${cropById(world.selectedSeed).name} seeds left — buy more in the shop (B).`);
      emit(world, 'denied');
      return false;
    }
    if (!spendEnergy(world, tool.energy)) return false;
    const crop = cropById(world.selectedSeed);
    world.seeds[crop.id] -= 1;
    plot.crop = crop.id;
    plot.growth = 0.02;
    plot.wilt = 0;
    plot.pests = false;
    plot.harvestsLeft = crop.regrow;
    plot.plantedDay = world.day;
    world.stats.planted += 1;
    burst(world, cx, cy, '#8a5a33', 8);
    floatText(world, cx, cy - 30, `${crop.name} planted`, '#fff8e8');
    emit(world, 'plant', { x: cx, y: cy });
    return true;
  }
  if (tool.id === 'water') {
    if (!spendEnergy(world, tool.energy)) return false;
    const targets = world.upgrades.bigcan
      ? world.plots.filter((p) => Math.abs(p.col - plot.col) <= 1 && Math.abs(p.row - plot.row) <= 1)
      : [plot];
    for (const target of targets) {
      target.moisture = Math.min(100, target.moisture + 55);
      const r = plotRect(target.col, target.row);
      droplets(world, r.x + r.w / 2, r.y + 18);
    }
    world.stats.watered += 1;
    floatText(world, cx, cy - 34, world.upgrades.bigcan ? 'Watered 3x3!' : 'Watered', '#bfe8ff');
    emit(world, 'water', { x: cx, y: cy });
    return true;
  }
  if (tool.id === 'harvest') {
    if (!isRipe(plot)) {
      say(world, plot.crop ? `${cropById(plot.crop).name} is still growing (${STAGE_NAMES[stageOf(plot)]}).` : 'Nothing to harvest here yet.');
      emit(world, 'denied');
      return false;
    }
    if (!spendEnergy(world, tool.energy)) return false;
    const crop = cropById(plot.crop);
    const got = crop.yield;
    world.harvest[crop.id] += got;
    world.totalHarvested += got;
    world.score += got * 5;
    world.stats.byCrop[crop.id] = (world.stats.byCrop[crop.id] || 0) + got;
    if (world.stats.byCrop[crop.id] > world.stats.bestCropCount) {
      world.stats.bestCropCount = world.stats.byCrop[crop.id];
      world.stats.bestCrop = crop.name;
    }
    burst(world, cx, cy, crop.fruit, 14);
    floatText(world, cx, cy - 36, `+${got} ${crop.name}`, '#ffe9a8');
    emit(world, 'harvest', { x: cx, y: cy });
    if (plot.harvestsLeft > 0) {
      plot.harvestsLeft -= 1;
      plot.growth = 0.35;
      say(world, `${crop.name} picked — it will regrow ${plot.harvestsLeft} more time(s).`);
    } else {
      plot.crop = null;
      plot.growth = 0;
      plot.pests = false;
      plot.fertility = Math.max(0.15, plot.fertility - 0.12);
    }
    return true;
  }
  if (tool.id === 'spray') {
    if (!plot.pests) { say(world, 'No pests on that plot.'); emit(world, 'denied'); return false; }
    if (world.coins < 2) { say(world, 'Pest spray costs 2 coins.'); emit(world, 'denied'); return false; }
    if (!spendEnergy(world, tool.energy)) return false;
    world.coins -= 2;
    plot.pests = false;
    world.stats.sprayed += 1;
    burst(world, cx, cy, '#c8ffb0', 10);
    floatText(world, cx, cy - 34, 'Pests cleared!', '#c8ffb0');
    emit(world, 'spray', { x: cx, y: cy });
    return true;
  }
  // hoe
  if (!spendEnergy(world, tool.energy)) return false;
  if (plot.crop && plot.wilt >= 2) {
    say(world, `Cleared the wilted ${cropById(plot.crop).name}. Soil tilled.`);
    plot.crop = null;
    plot.growth = 0;
    plot.wilt = 0;
    plot.pests = false;
  } else if (plot.crop) {
    say(world, 'That crop is healthy — the hoe would hurt it.');
    world.energy += tool.energy;
    emit(world, 'denied');
    return false;
  }
  plot.fertility = Math.min(1, plot.fertility + 0.25);
  burst(world, cx, cy, '#a87c4a', 8);
  floatText(world, cx, cy - 34, 'Soil tilled', '#ffe0b0');
  emit(world, 'hoe', { x: cx, y: cy });
  return true;
}

export function nearestPlot(world, x, y, maxDist) {
  let best = null;
  let bestDist = maxDist || 170;
  for (const plot of world.plots) {
    const r = plotRect(plot.col, plot.row);
    const d = Math.hypot(r.x + r.w / 2 - x, r.y + r.h / 2 - y);
    if (d < bestDist) { bestDist = d; best = plot; }
  }
  return best;
}

export function plotAtPoint(world, x, y) {
  for (const plot of world.plots) {
    const r = plotRect(plot.col, plot.row);
    if (x >= r.x - 4 && x <= r.x + r.w + 4 && y >= r.y - 6 && y <= r.y + r.h + 6) return plot;
  }
  return null;
}

function seasonGrowthFactor(world, crop) {
  const s = seasonIndex(world);
  if (world.weather === 'frost' && crop.id !== 'frostberry' && !world.upgrades.greenhouse) return 0;
  if (s === 3 && crop.id !== 'frostberry' && !world.upgrades.greenhouse) return 0.15;
  if (crop.season === s) return 1.25;
  if (Math.abs(crop.season - s) === 2) return 0.45;
  return 1.0;
}

export function growthRate(world, plot) {
  if (!plot.crop) return 0;
  const crop = cropById(plot.crop);
  const moistureFactor = plot.moisture >= 50 ? 1.15 : plot.moisture >= 25 ? 0.8 : plot.moisture > 0 ? 0.35 : 0;
  const pestFactor = plot.pests ? 0.45 : 1.0;
  const heatBonus = world.weather === 'heat' && crop.season === 1 ? 1.3 : 1.0;
  return (1 / crop.growthDays) * moistureFactor * seasonGrowthFactor(world, crop)
    * (0.7 + plot.fertility * 0.6) * pestFactor * heatBonus;
}

export function endDay(world) {
  const report = { day: world.day, season: season(world).name, ripened: [], wilted: [], pests: 0, earned: 0, weatherTomorrow: '' };
  const seasonBefore = seasonIndex(world);
  // Overnight: one full day of growth at today's soil and weather.
  for (const plot of world.plots) {
    if (!plot.crop) continue;
    const wasRipe = isRipe(plot);
    if (plot.moisture <= 0) {
      plot.wilt += 1;
      if (plot.wilt === 1) report.wilted.push(cropById(plot.crop).name);
    } else {
      plot.wilt = 0;
      plot.growth = Math.min(1, plot.growth + growthRate(world, plot));
    }
    if (!wasRipe && isRipe(plot)) report.ripened.push(cropById(plot.crop).name);
    // Soil carries between days: moisture decays, fertility slowly recovers.
    const decay = world.weather === 'heat' ? 34 : world.weather === 'rain' ? 4 : 16;
    plot.moisture = Math.max(0, plot.moisture - decay);
    plot.fertility = Math.min(1, plot.fertility + 0.03);
    // Pests arrive on growing crops.
    if (plot.crop && stageOf(plot) >= 2 && !plot.pests) {
      let chance = world.weather === 'windy' ? 0.12 : 0.05;
      if (world.upgrades.scarecrow) chance *= 0.3;
      if (world.rng() < chance) { plot.pests = true; report.pests += 1; }
    }
  }
  for (const plot of world.plots) {
    if (!plot.crop) plot.moisture = Math.max(0, plot.moisture - 10);
    if (world.upgrades.barrel) plot.moisture = Math.min(100, plot.moisture + 25);
  }
  // Orders age.
  world.orders = world.orders.filter((order) => { order.daysLeft -= 1; return order.daysLeft > 0; });
  refillOrders(world);

  const finishedYear = world.day >= YEAR_DAYS;
  world.day = finishedYear ? 1 : world.day + 1;
  if (finishedYear) world.year += 1;
  world.dayTime = 0;
  world.maxEnergy = BASE_ENERGY + (world.upgrades.lantern ? 30 : 0);
  world.energy = world.maxEnergy;
  rollWeather(world, false);
  rollPrices(world);
  report.weatherTomorrow = world.weather;
  world.dayReport = report;

  if (finishedYear) {
    world.yearReport = buildYearReport(world);
    emit(world, 'yearEnd');
    return 'year';
  }
  const seasonAfter = seasonIndex(world);
  if (seasonAfter !== seasonBefore) {
    say(world, `${SEASONS[seasonAfter].name} has arrived! ${SEASONS[seasonAfter].name} crops now sell for 1.6x.`);
    emit(world, 'season');
  } else {
    const ripeNow = world.plots.filter((p) => isRipe(p)).length;
    say(world, `Day ${world.day} — ${season(world).name}. Weather: ${world.weather}.${ripeNow ? ` ${ripeNow} crop(s) ripe and sparkling!` : ''}`);
    emit(world, 'dawn');
  }
  if (report.pests > 0) emit(world, 'pest');
  return 'day';
}

function buildYearReport(world) {
  const grade = world.score >= 6000 ? 'S' : world.score >= 4000 ? 'A' : world.score >= 2400 ? 'B' : world.score >= 1200 ? 'C' : 'D';
  return {
    year: world.year - 1, score: world.score, grade,
    coins: world.coins, earned: world.totalEarned, harvested: world.totalHarvested,
    contracts: world.contractsDone, planted: world.stats.planted,
    bestCrop: world.stats.bestCrop || '—', bestCropCount: world.stats.bestCropCount,
    upgradesOwned: Object.keys(world.upgrades).length,
  };
}

export function startNextYear(world) {
  world.yearReport = null;
  world.dayReport = null;
  world.dayTime = 0;
  say(world, `Year ${world.year} begins — the lantern is lit again.`);
  emit(world, 'season');
}

function burst(world, x, y, colour, n) {
  for (let i = 0; i < n; i++) {
    world.particles.push({
      x, y, vx: range(world.rng, -70, 70), vy: range(world.rng, -130, -30),
      t: 0, life: range(world.rng, 0.4, 0.9), colour, size: range(world.rng, 3, 7), kind: 'dot',
    });
  }
}
function droplets(world, x, y) {
  for (let i = 0; i < 16; i++) {
    world.particles.push({
      x: x + range(world.rng, -44, 44), y: y + range(world.rng, -8, 8),
      vx: range(world.rng, -16, 16), vy: range(world.rng, 60, 150),
      t: 0, life: range(world.rng, 0.3, 0.6), colour: '#7fd0ff', size: range(world.rng, 3, 5), kind: 'drop',
    });
  }
}
function floatText(world, x, y, text, colour) {
  world.floaters.push({ x, y, text, colour, t: 0, life: 1.5 });
}

export function updateWorld(world, controls, dt) {
  world.time += dt;
  world.dayTime += dt;
  if (world.messageT > 0) world.messageT -= dt;
  const player = world.player;
  if (player.actionT > 0) player.actionT -= dt;

  // Movement: keys steer directly; a click sets a walk target beside a plot.
  let mx = controls.moveX;
  let my = controls.moveY;
  if ((mx !== 0 || my !== 0)) world.moveTarget = null;
  if (world.moveTarget) {
    const dx = world.moveTarget.x - player.x;
    const dy = world.moveTarget.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 10) {
      world.moveTarget = null;
      if (world.queuedPlot) { applyTool(world, world.queuedPlot); world.queuedPlot = null; }
    } else { mx = dx / dist; my = dy / dist; }
  }
  const speed = 265;
  player.vx = mx * speed;
  player.vy = my * speed;
  player.x = Math.max(52, Math.min(820, player.x + player.vx * dt));
  player.y = Math.max(118, Math.min(606, player.y + player.vy * dt));
  if (mx !== 0) player.facing = mx > 0 ? 1 : -1;
  if (mx !== 0 || my !== 0) player.walkPhase += dt * 11;

  // Crops grow a little during the day too, so growth is visible live.
  for (const plot of world.plots) {
    if (plot.crop && plot.growth < 1 && plot.moisture > 0) {
      plot.growth = Math.min(1, plot.growth + growthRate(world, plot) * (dt / 110));
    }
    if (world.weather === 'rain') plot.moisture = Math.min(100, plot.moisture + dt * 2.2);
  }

  // Ambient seasonal particles.
  if (world.rng() < dt * 7) {
    const s = seasonIndex(world);
    world.particles.push({
      x: range(world.rng, 30, 1250), y: -8, vx: range(world.rng, -22, 22), vy: range(world.rng, 24, 60),
      t: 0, life: range(world.rng, 3, 6), size: range(world.rng, 3, 6), kind: 'ambient',
      colour: world.weather === 'rain' ? '#7fd0ff' : ['#ffb7d5', '#ffe9a8', '#f0a04a', '#ffffff'][s],
    });
  }
  world.particles = world.particles.filter((p) => {
    p.t += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'dot') p.vy += 260 * dt;
    return p.t < p.life;
  });
  world.floaters = world.floaters.filter((f) => { f.t += dt; f.y -= dt * 26; return f.t < f.life; });

  // The sun sets on its own: a day that runs out ends cleanly.
  if (world.dayTime >= 110) return endDay(world);
  return null;
}

export function gardenSummary(world) {
  let growing = 0;
  let ripe = 0;
  let thirsty = 0;
  let pesty = 0;
  for (const plot of world.plots) {
    if (plot.crop) growing += 1;
    if (isRipe(plot)) ripe += 1;
    if (plot.crop && plot.moisture < 25) thirsty += 1;
    if (plot.pests) pesty += 1;
  }
  return { growing, ripe, thirsty, pesty };
}
