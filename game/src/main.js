// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. Screens:
// title, play, day summary, year summary, pause — plus the market and help
// overlays. ?seed=N fixes the weather and prices; ?shot=garden|shop|
// seasons|year|title stages that scene and sets window.__shotReady.

import { BEST_KEY, CROPS, FIELD, GRID, SAVE_KEY, STEP, UPGRADES, plotRect } from './config.js';
import { ACT, createInput } from './input.js';
import { createAudio } from './audio.js';
import {
  applyTool, buySeed, buyUpgrade, createWorld, deliverOrder, endDay,
  nearestPlot, plotAtPoint, sellAll, startNextYear, updateWorld,
} from './world.js';
import {
  BUTTONS, SCREEN_DAY, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_YEAR,
  SHOP, render,
} from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function drawFrame(world, screen, time, hoverPlot, best) {
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#14281a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate((canvas.width - FIELD.width * scale) / 2, (canvas.height - FIELD.height * scale) / 2);
  ctx.scale(scale, scale);
  render(ctx, world, screen, time, hoverPlot, best);
}

function loadBest() {
  try {
    const raw = window.localStorage.getItem(BEST_KEY);
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch { return 0; }
}
function saveBest(score) {
  try { window.localStorage.setItem(BEST_KEY, String(score)); } catch { /* private mode */ }
}
function saveGame(world) {
  try {
    const data = {
      day: world.day, year: world.year, coins: world.coins, score: world.score,
      seeds: world.seeds, harvest: world.harvest, upgrades: world.upgrades,
      plots: world.plots.map((p) => ({ crop: p.crop, growth: p.growth, moisture: p.moisture, fertility: p.fertility, pests: p.pests, harvestsLeft: p.harvestsLeft })),
      totalEarned: world.totalEarned, totalHarvested: world.totalHarvested, contractsDone: world.contractsDone,
    };
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch { /* private mode */ }
}

function playEvents(world, audio) {
  for (const event of world.events) {
    if (event.kind === 'plant') audio.plant();
    else if (event.kind === 'water') audio.water();
    else if (event.kind === 'harvest') audio.harvest();
    else if (event.kind === 'coin') audio.coin();
    else if (event.kind === 'spray') audio.spray();
    else if (event.kind === 'hoe') audio.hoe();
    else if (event.kind === 'denied') audio.denied();
    else if (event.kind === 'dawn') audio.dawn();
    else if (event.kind === 'season' || event.kind === 'yearEnd') audio.season();
    else if (event.kind === 'order') audio.order();
    else if (event.kind === 'pest') audio.pest();
  }
  world.events.length = 0;
}

function inside(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function handleShopClick(world, click) {
  if (inside(click.x, click.y, BUTTONS.sellAll)) { sellAll(world); return; }
  if (inside(click.x, click.y, BUTTONS.closeShop)) { world.shopOpen = false; return; }
  CROPS.forEach((crop, i) => {
    const col = i % 2; const row = Math.floor(i / 2);
    const rect = { x: SHOP.x + 24 + col * 330, y: SHOP.y + 98 + row * 44, w: 318, h: 38 };
    if (inside(click.x, click.y, rect)) buySeed(world, crop.id);
  });
  const uy = SHOP.y + 98 + 4 * 44 + 16;
  UPGRADES.forEach((up, i) => {
    const col = i % 2; const row = Math.floor(i / 2);
    const rect = { x: SHOP.x + 24 + col * 330, y: uy + 14 + row * 40, w: 318, h: 34 };
    if (inside(click.x, click.y, rect)) buyUpgrade(world, up.id);
  });
}

function handlePlayClick(world, click) {
  if (inside(click.x, click.y, BUTTONS.endDay)) return 'endDay';
  if (inside(click.x, click.y, BUTTONS.shop)) { world.shopOpen = !world.shopOpen; return null; }
  // Toolbar tool slots.
  for (let i = 0; i < 5; i++) {
    const rect = { x: 26 + i * 116, y: 630, w: 104, h: 64 };
    if (inside(click.x, click.y, rect)) { world.tool = i; return null; }
  }
  // Seed inventory slots (right panel): click to select a seed.
  CROPS.forEach((crop, i) => {
    const col = i % 2; const row = Math.floor(i / 2);
    const rect = { x: 862 + col * 196, y: 272 + row * 30, w: 188, h: 26 };
    if (inside(click.x, click.y, rect)) { world.selectedSeed = crop.id; world.tool = 0; }
  });
  // Order rows: click a ready order to deliver it.
  world.orders.forEach((order, i) => {
    const rect = { x: 862, y: 516 + i * 34, w: 384, h: 28 };
    if (inside(click.x, click.y, rect)) deliverOrder(world, i);
  });
  const plot = plotAtPoint(world, click.x, click.y);
  if (plot) {
    const rect = plotRect(plot.col, plot.row);
    const standX = Math.max(52, Math.min(820, rect.x + rect.w / 2 - 46));
    const standY = Math.max(118, Math.min(606, rect.y + rect.h + 16));
    const dist = Math.hypot(standX - world.player.x, standY - world.player.y);
    if (dist < 26) applyTool(world, plot);
    else { world.moveTarget = { x: standX, y: standY }; world.queuedPlot = plot; }
  }
  return null;
}

function boot() {
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed')) || (Date.now() % 2147483647);
  const shot = params.get('shot');
  const audio = createAudio();
  let best = loadBest();

  if (shot) {
    const staged = stageShot(shot, seed);
    drawFrame(staged.world, staged.screen, 2.4, null, best);
    drawFrame(staged.world, staged.screen, 2.4, null, best);
    window.__gameState = staged.world;
    window.__shotReady = true;
    window.__gameReady = true;
    return;
  }

  const input = createInput(canvas);
  let world = createWorld(seed);
  // A welcoming starter garden on the title screen.
  world = stageShot('garden', seed).world;
  let screen = SCREEN_TITLE;
  let time = 0;
  let accumulator = 0;
  let last = performance.now();
  window.__gameState = world;
  window.__gameReady = true;

  function announce() {
    if (statusEl) statusEl.textContent = world.message;
  }

  function startYear() {
    world = createWorld(seed + Math.floor(Math.random() * 100000));
    window.__gameState = world;
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.dawn();
    announce();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    time += dt;
    const actions = input.takeActions();
    const toolPick = input.takeToolPick();
    const click = input.takeClick();
    const mouse = input.mouse();
    if (toolPick >= 0 && screen === SCREEN_PLAY) world.tool = toolPick;
    if (actions & ACT.mute) audio.toggleMute();

    if (screen === SCREEN_TITLE) {
      if ((actions & ACT.confirm) || click) startYear();
      drawFrame(world, screen, time, null, best);
      return;
    }
    if (screen === SCREEN_DAY) {
      if ((actions & ACT.confirm) || click) { world.dayReport = null; screen = SCREEN_PLAY; }
      drawFrame(world, screen, time, null, best);
      return;
    }
    if (screen === SCREEN_YEAR) {
      if ((actions & ACT.confirm) || click) {
        if (world.score > best) { best = world.score; saveBest(best); }
        startNextYear(world);
        screen = SCREEN_PLAY;
      }
      drawFrame(world, screen, time, null, best);
      return;
    }
    if (actions & ACT.pause) {
      screen = screen === SCREEN_PAUSE ? SCREEN_PLAY : SCREEN_PAUSE;
    }
    if (screen === SCREEN_PAUSE) {
      drawFrame(world, screen, time, null, best);
      return;
    }

    // Play screen.
    if (actions & ACT.shop) world.shopOpen = !world.shopOpen;
    if (actions & ACT.help) world.helpOpen = !world.helpOpen;
    if (actions & ACT.nextSeed) {
      const idx = CROPS.findIndex((c) => c.id === world.selectedSeed);
      world.selectedSeed = CROPS[(idx + 1) % CROPS.length].id;
      world.tool = 0;
    }
    if (actions & ACT.deliver) {
      const idx = world.orders.findIndex((o) => (world.harvest[o.crop] || 0) >= o.qty);
      if (idx >= 0) deliverOrder(world, idx);
      else { world.message = 'No order is ready yet — check the basket.'; world.messageT = 4; }
    }
    if (actions & ACT.interact) {
      audio.unlock();
      const plot = nearestPlot(world, world.player.x + world.player.facing * 30, world.player.y, 190);
      if (plot && !world.shopOpen) applyTool(world, plot);
    }
    let wantEndDay = !!(actions & ACT.endDay);
    if (click) {
      audio.unlock();
      if (world.helpOpen) world.helpOpen = false;
      else if (world.shopOpen) handleShopClick(world, click);
      else if (handlePlayClick(world, click) === 'endDay') wantEndDay = true;
    }
    if (wantEndDay) {
      const result = endDay(world);
      saveGame(world);
      screen = result === 'year' ? SCREEN_YEAR : SCREEN_DAY;
    }

    const move = input.move();
    accumulator += dt;
    let dayEnded = null;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const result = updateWorld(world, { moveX: move.x, moveY: move.y }, STEP);
      if (result) { dayEnded = result; break; }
    }
    if (dayEnded) {
      saveGame(world);
      screen = dayEnded === 'year' ? SCREEN_YEAR : SCREEN_DAY;
    }
    playEvents(world, audio);
    announce();
    const hover = plotAtPoint(world, mouse.x, mouse.y);
    drawFrame(world, screen, time, hover, best);
    window.__gameState = world;
  }
  requestAnimationFrame(frame);
}

try {
  boot();
} catch (err) {
  window.__gameError = String(err && err.message ? err.message : err);
  throw err;
}

export { GRID };
