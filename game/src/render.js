// All canvas drawing: the garden beds as the hero, the gardener with a
// watering can in hand, the seed and harvest inventory, the season calendar,
// the shop, and the title / day-summary / year-summary screens. A tidy
// interface: beds left, panels right, tools along the bottom.

import {
  CROPS, FIELD, FONT, GRID, PALETTE, PANEL, SEASONS, TOOLS, UPGRADES,
  WEATHERS, YEAR_DAYS, cropById, plotRect, seasonOfDay,
} from './config.js';
import { drawGardener, drawPlant, drawToolIcon } from './plants.js';
import {
  STAGE_NAMES, gardenSummary, isRipe, priceOf, season, seedCost, stageOf,
} from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_DAY = 'day';
export const SCREEN_YEAR = 'year';
export const SCREEN_PAUSE = 'pause';

export const SHOP = { x: 120, y: 84, w: 700, h: 540 };
export const BUTTONS = {
  endDay: { x: 1086, y: 610, w: 170, h: 44, label: 'Sleep (N)' },
  shop: { x: 896, y: 610, w: 176, h: 44, label: 'Market (B)' },
  sellAll: { x: SHOP.x + 24, y: SHOP.y + SHOP.h - 58, w: 200, h: 40 },
  closeShop: { x: SHOP.x + SHOP.w - 140, y: SHOP.y + SHOP.h - 58, w: 116, h: 40 },
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(ctx, str, x, y, size, colour, align, weight) {
  ctx.font = `${weight || 600} ${size}px ${FONT}`;
  ctx.fillStyle = colour;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = 'rgba(18,32,18,0.28)';
  rr(ctx, x + 3, y + 4, w, h, 12); ctx.fill();
  ctx.fillStyle = fill || PALETTE.panel;
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,248,232,0.22)';
  ctx.lineWidth = 1.6;
  rr(ctx, x, y, w, h, 12); ctx.stroke();
}

function soilColour(moisture) {
  const t = moisture / 100;
  const dry = [176, 137, 84];
  const wet = [110, 74, 42];
  const c = dry.map((v, i) => Math.round(v + (wet[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function drawSkyAndGround(ctx, world, time) {
  const s = season(world);
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, s.sky);
  grad.addColorStop(0.24, s.grass);
  grad.addColorStop(1, s.dark);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Sun travelling across the day.
  const dayFrac = Math.min(1, world.dayTime / 110);
  const sunX = 90 + dayFrac * 1080;
  const sunY = 44 - Math.sin(dayFrac * Math.PI) * 20;
  ctx.fillStyle = world.weather === 'rain' ? '#b8c8d8' : '#ffe98a';
  ctx.beginPath(); ctx.arc(sunX, sunY + 18, 20, 0, Math.PI * 2); ctx.fill();
  // Distant hills + fence line.
  ctx.fillStyle = 'rgba(40,90,50,0.35)';
  ctx.beginPath();
  ctx.ellipse(240, 96, 340, 42, 0, Math.PI, 0);
  ctx.ellipse(900, 100, 420, 48, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = PALETTE.woodDark;
  for (let x = 20; x < 840; x += 46) ctx.fillRect(x, 92, 7, 26);
  ctx.fillRect(14, 100, 830, 5);
  // Grass tufts (deterministic by position).
  ctx.strokeStyle = 'rgba(30,80,35,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const gx = (i * 173) % 830 + 16;
    const gy = 130 + ((i * 97) % 470);
    ctx.beginPath();
    ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 8);
    ctx.moveTo(gx + 3, gy); ctx.lineTo(gx + 5, gy - 9);
    ctx.stroke();
  }
  if (world.weather === 'rain') {
    ctx.strokeStyle = 'rgba(140,200,255,0.55)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 60; i++) {
      const rx = ((i * 211 + time * 420) % 1280);
      const ry = ((i * 137 + time * 560) % 720);
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 13); ctx.stroke();
    }
  }
  if (season(world).id === 'winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(0, 600, 1280, 120);
  }
}

function drawBeds(ctx, world, time, hoverPlot) {
  for (let row = 0; row < GRID.rows; row++) {
    const first = plotRect(0, row);
    const last = plotRect(GRID.cols - 1, row);
    // Wooden bed frame around each row of plots.
    ctx.fillStyle = PALETTE.woodDark;
    rr(ctx, first.x - 12, first.y - 12, (last.x + last.w) - first.x + 24, first.h + 24, 10); ctx.fill();
    ctx.fillStyle = PALETTE.wood;
    rr(ctx, first.x - 8, first.y - 8, (last.x + last.w) - first.x + 16, first.h + 16, 8); ctx.fill();
  }
  for (const plot of world.plots) {
    const r = plotRect(plot.col, plot.row);
    ctx.fillStyle = soilColour(plot.moisture);
    rr(ctx, r.x, r.y, r.w, r.h, 7); ctx.fill();
    // Furrows.
    ctx.strokeStyle = 'rgba(70,45,20,0.35)';
    ctx.lineWidth = 2;
    for (const fy of [0.3, 0.55, 0.8]) {
      ctx.beginPath(); ctx.moveTo(r.x + 8, r.y + r.h * fy); ctx.lineTo(r.x + r.w - 8, r.y + r.h * fy); ctx.stroke();
    }
    if (hoverPlot === plot) {
      ctx.strokeStyle = '#ffe98a'; ctx.lineWidth = 3;
      rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 8); ctx.stroke();
    }
    drawPlant(ctx, plot, r.x + r.w / 2, r.y + r.h - 14, time);
    // Plot label: crop + stage, or a planting prompt.
    if (plot.crop) {
      const crop = cropById(plot.crop);
      const label = isRipe(plot) ? `${crop.name} — RIPE!` : `${crop.name} · ${STAGE_NAMES[stageOf(plot)]}`;
      ctx.fillStyle = 'rgba(20,35,20,0.72)';
      rr(ctx, r.x + 5, r.y + 4, r.w - 10, 17, 5); ctx.fill();
      text(ctx, label, r.x + r.w / 2, r.y + 13, 10.5, isRipe(plot) ? '#ffe98a' : PALETTE.text, 'center', 700);
      // Growth bar.
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(r.x + 8, r.y + r.h - 8, r.w - 16, 4);
      ctx.fillStyle = isRipe(plot) ? '#ffe98a' : '#7ee787';
      ctx.fillRect(r.x + 8, r.y + r.h - 8, (r.w - 16) * Math.min(1, plot.growth), 4);
      if (plot.moisture < 25) {
        // Thirsty droplet.
        ctx.fillStyle = '#4ab0e8';
        ctx.beginPath();
        ctx.moveTo(r.x + r.w - 16, r.y + 24);
        ctx.quadraticCurveTo(r.x + r.w - 9, r.y + 36, r.x + r.w - 16, r.y + 38);
        ctx.quadraticCurveTo(r.x + r.w - 23, r.y + 36, r.x + r.w - 16, r.y + 24);
        ctx.fill();
      }
      if (plot.pests) text(ctx, 'PESTS!', r.x + r.w - 30, r.y + 48, 10, '#ffb0a8', 'center', 800);
      if (plot.wilt > 0) text(ctx, 'WILTING', r.x + 30, r.y + 48, 10, '#ffd0a8', 'center', 800);
    } else {
      text(ctx, 'empty bed', r.x + r.w / 2, r.y + r.h / 2, 11, 'rgba(255,248,232,0.55)', 'center', 600);
    }
  }
  // Scarecrow decoration once bought, standing on the path below the beds.
  if (world.upgrades.scarecrow) {
    const sx = 798; const sy = 578;
    ctx.strokeStyle = '#6e4525'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(sx, sy + 40); ctx.lineTo(sx, sy - 26); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx - 20, sy - 12); ctx.lineTo(sx + 20, sy - 12); ctx.stroke();
    ctx.fillStyle = '#f2d060'; ctx.beginPath(); ctx.arc(sx, sy - 32, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8763a'; ctx.fillRect(sx - 12, sy - 20, 24, 18);
  }
}

function drawTopBar(ctx, world) {
  panel(ctx, 12, 8, 1256, 62, 'rgba(30,52,30,0.92)');
  text(ctx, 'LOAM & LANTERN', 28, 28, 19, '#ffe98a', 'left', 800);
  text(ctx, `Year ${world.year}`, 28, 52, 11, PALETTE.muted, 'left', 600);
  const s = season(world);
  text(ctx, `${s.name} · Day ${world.day} of ${YEAR_DAYS}`, 330, 30, 17, PALETTE.text, 'center', 800);
  const w = WEATHERS[world.weather];
  text(ctx, `Weather: ${w.name}  ·  Tomorrow: ${WEATHERS[world.forecast].name}`, 330, 52, 11.5, PALETTE.muted, 'center', 600);
  // Coins, energy, score.
  ctx.fillStyle = PALETTE.coin;
  ctx.beginPath(); ctx.arc(560, 30, 9, 0, Math.PI * 2); ctx.fill();
  text(ctx, `${world.coins}`, 576, 30, 17, PALETTE.text, 'left', 800);
  text(ctx, 'coins', 576, 52, 10.5, PALETTE.muted, 'left', 600);
  text(ctx, 'Energy', 660, 52, 10.5, PALETTE.muted, 'left', 600);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  rr(ctx, 660, 20, 150, 14, 6); ctx.fill();
  ctx.fillStyle = world.energy > 25 ? '#7ee787' : '#e5534b';
  rr(ctx, 660, 20, 150 * (world.energy / world.maxEnergy), 14, 6); ctx.fill();
  text(ctx, `${Math.floor(world.energy)}/${world.maxEnergy}`, 735, 28, 11, PALETTE.text, 'center', 700);
  text(ctx, `Score ${world.score}`, 850, 30, 16, '#ffe98a', 'left', 800);
  const sum = gardenSummary(world);
  text(ctx, `${sum.growing} growing · ${sum.ripe} ripe${sum.thirsty ? ` · ${sum.thirsty} thirsty` : ''}${sum.pesty ? ` · ${sum.pesty} pests` : ''}`, 850, 52, 11, PALETTE.muted, 'left', 600);
  // Day progress sun bar.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  rr(ctx, 1050, 20, 190, 10, 5); ctx.fill();
  ctx.fillStyle = '#ffb03a';
  rr(ctx, 1050, 20, 190 * Math.min(1, world.dayTime / 110), 10, 5); ctx.fill();
  text(ctx, 'daylight', 1145, 46, 10.5, PALETTE.muted, 'center', 600);
}

function drawCalendar(ctx, world, x, y) {
  text(ctx, 'SEASON CALENDAR', x, y, 13, '#ffe98a', 'left', 800);
  const cellW = 50; const cellH = 24; const gap = 4;
  for (let i = 0; i < YEAR_DAYS; i++) {
    const sIdx = seasonOfDay(i + 1);
    const col = i % 7; const row = Math.floor(i / 7);
    const cx = x + col * (cellW + gap); const cy = y + 14 + row * (cellH + gap);
    const isToday = i + 1 === world.day;
    ctx.fillStyle = SEASONS[sIdx].accent;
    ctx.globalAlpha = i + 1 < world.day ? 0.35 : 0.85;
    rr(ctx, cx, cy, cellW, cellH, 5); ctx.fill();
    ctx.globalAlpha = 1;
    if (isToday) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6; rr(ctx, cx, cy, cellW, cellH, 5); ctx.stroke(); }
    text(ctx, `${i + 1}`, cx + cellW / 2, cy + cellH / 2, 11, isToday ? '#1d2b1a' : '#2b2118', 'center', 800);
  }
  const s = season(world);
  text(ctx, `${s.name} crops sell 1.6x · ${WEATHERS[world.weather].blurb}`, x, y + 14 + 4 * (cellH + gap) + 8, 10.5, PALETTE.muted, 'left', 600);
}

function drawInventory(ctx, world, x, y) {
  text(ctx, 'SEED INVENTORY  (Q = next seed)', x, y, 13, '#ffe98a', 'left', 800);
  CROPS.forEach((crop, i) => {
    const col = i % 2; const row = Math.floor(i / 2);
    const cx = x + col * 196; const cy = y + 14 + row * 30;
    const selected = world.selectedSeed === crop.id;
    ctx.fillStyle = selected ? '#f2c94c' : 'rgba(255,248,232,0.10)';
    rr(ctx, cx, cy, 188, 26, 6); ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(cx + 13, cy + 13, 6, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${crop.name} x${world.seeds[crop.id] || 0}`, cx + 26, cy + 13, 11.5, selected ? '#1d2b1a' : PALETTE.text, 'left', 700);
    text(ctx, `${crop.growthDays}d · ${priceOf(world, crop.id)}c`, cx + 182, cy + 13, 10, selected ? '#5d4a1a' : PALETTE.muted, 'right', 600);
  });
  const hy = y + 14 + 4 * 30 + 12;
  text(ctx, 'HARVEST BASKET', x, hy, 13, '#ffe98a', 'left', 800);
  const held = CROPS.filter((c) => (world.harvest[c.id] || 0) > 0);
  if (held.length === 0) {
    text(ctx, 'Empty — ripe crops sparkle. Pick them with the basket (3).', x, hy + 20, 11, PALETTE.muted, 'left', 600);
  } else {
    held.forEach((crop, i) => {
      const col = i % 2; const row = Math.floor(i / 2);
      const cx = x + col * 196; const cy = hy + 14 + row * 26;
      ctx.fillStyle = 'rgba(255,248,232,0.10)';
      rr(ctx, cx, cy, 188, 22, 6); ctx.fill();
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.arc(cx + 12, cy + 11, 5.4, 0, Math.PI * 2); ctx.fill();
      text(ctx, `${crop.name} x${world.harvest[crop.id]}`, cx + 24, cy + 11, 11.5, PALETTE.text, 'left', 700);
      text(ctx, `=${world.harvest[crop.id] * priceOf(world, crop.id)}c`, cx + 182, cy + 11, 10.5, '#ffe98a', 'right', 700);
    });
  }
}

function drawOrders(ctx, world, x, y) {
  text(ctx, 'MARKET ORDERS  (C = deliver first ready)', x, y, 13, '#ffe98a', 'left', 800);
  world.orders.forEach((order, i) => {
    const crop = cropById(order.crop);
    const cy = y + 14 + i * 34;
    const ready = (world.harvest[order.crop] || 0) >= order.qty;
    ctx.fillStyle = ready ? 'rgba(126,231,135,0.25)' : 'rgba(255,248,232,0.10)';
    rr(ctx, x, cy, 384, 28, 6); ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(x + 14, cy + 14, 6, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${order.qty}x ${crop.name}  (have ${world.harvest[order.crop] || 0})`, x + 28, cy + 14, 11.5, PALETTE.text, 'left', 700);
    text(ctx, `+${order.reward}c · ${order.daysLeft}d left${ready ? ' · READY' : ''}`, x + 378, cy + 14, 11, ready ? '#7ee787' : '#ffe98a', 'right', 700);
  });
}

function drawSidePanel(ctx, world) {
  panel(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 'rgba(36,60,36,0.95)');
  drawCalendar(ctx, world, PANEL.x + 14, PANEL.y + 18);
  drawInventory(ctx, world, PANEL.x + 14, PANEL.y + 176);
  drawOrders(ctx, world, PANEL.x + 14, PANEL.y + 420);
}

function drawToolbar(ctx, world) {
  panel(ctx, 12, TOOLBAR_Y(), 820, 84, 'rgba(30,52,30,0.94)');
  TOOLS.forEach((tool, i) => {
    const x = 26 + i * 116;
    const selected = world.tool === i;
    ctx.fillStyle = selected ? '#f2c94c' : 'rgba(255,248,232,0.10)';
    rr(ctx, x, TOOLBAR_Y() + 10, 104, 64, 9); ctx.fill();
    drawToolIcon(ctx, tool.id, x + 52, TOOLBAR_Y() + 32, 1.15);
    text(ctx, tool.name, x + 52, TOOLBAR_Y() + 58, 10, selected ? '#1d2b1a' : PALETTE.text, 'center', 700);
    text(ctx, tool.key, x + 12, TOOLBAR_Y() + 18, 10, selected ? '#1d2b1a' : PALETTE.muted, 'center', 800);
  });
  const crop = cropById(world.selectedSeed);
  text(ctx, `Seed: ${crop.name} (${crop.growthDays}d, sells ${priceOf(world, crop.id)}c)`, 620, TOOLBAR_Y() + 26, 12, '#ffe98a', 'left', 700);
  text(ctx, TOOLS[world.tool].hint, 620, TOOLBAR_Y() + 48, 11, PALETTE.muted, 'left', 600);
  text(ctx, 'WASD move · Click a bed · E use tool', 620, TOOLBAR_Y() + 66, 10.5, PALETTE.muted, 'left', 600);
  for (const key of ['shop', 'endDay']) {
    const b = BUTTONS[key];
    ctx.fillStyle = key === 'endDay' ? '#e8763a' : '#4a9e5f';
    rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2, 15, '#ffffff', 'center', 800);
  }
}
function TOOLBAR_Y() { return 620; }

function drawMessage(ctx, world) {
  if (world.messageT <= 0) return;
  ctx.fillStyle = 'rgba(20,35,20,0.88)';
  const w = Math.min(760, 30 + world.message.length * 7.2);
  rr(ctx, 430 - w / 2, 578, w, 32, 9); ctx.fill();
  text(ctx, world.message, 430, 594, 13, PALETTE.text, 'center', 700);
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.colour;
    if (p.kind === 'drop') {
      ctx.beginPath(); ctx.ellipse(p.x, p.y, p.size * 0.6, p.size, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / f.life);
    text(ctx, f.text, f.x, f.y, 14, f.colour, 'center', 800);
  }
  ctx.globalAlpha = 1;
}

export function drawShop(ctx, world) {
  ctx.fillStyle = 'rgba(10,20,12,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, SHOP.x, SHOP.y, SHOP.w, SHOP.h, '#2e4a2a');
  text(ctx, 'MARKET & WORKSHOP', SHOP.x + 24, SHOP.y + 30, 20, '#ffe98a', 'left', 800);
  text(ctx, `${world.coins} coins · ${season(world).name} prices (in-season 1.6x)`, SHOP.x + 24, SHOP.y + 56, 12, PALETTE.muted, 'left', 600);
  text(ctx, 'SEEDS — click to buy one', SHOP.x + 24, SHOP.y + 84, 13, PALETTE.text, 'left', 800);
  CROPS.forEach((crop, i) => {
    const col = i % 2; const row = Math.floor(i / 2);
    const x = SHOP.x + 24 + col * 330; const y = SHOP.y + 98 + row * 44;
    ctx.fillStyle = 'rgba(255,248,232,0.10)';
    rr(ctx, x, y, 318, 38, 8); ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(x + 18, y + 19, 8, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${crop.name} seed`, x + 34, y + 13, 12.5, PALETTE.text, 'left', 700);
    text(ctx, `${crop.blurb}`, x + 34, y + 28, 9.5, PALETTE.muted, 'left', 600);
    text(ctx, `buy ${seedCost(world, crop.id)}c · own ${world.seeds[crop.id] || 0}`, x + 310, y + 19, 11, '#ffe98a', 'right', 700);
  });
  const uy = SHOP.y + 98 + 4 * 44 + 16;
  text(ctx, 'UPGRADES — click to install', SHOP.x + 24, uy, 13, PALETTE.text, 'left', 800);
  UPGRADES.forEach((up, i) => {
    const col = i % 2; const row = Math.floor(i / 2);
    const x = SHOP.x + 24 + col * 330; const y = uy + 14 + row * 40;
    const owned = !!world.upgrades[up.id];
    ctx.fillStyle = owned ? 'rgba(126,231,135,0.22)' : 'rgba(255,248,232,0.10)';
    rr(ctx, x, y, 318, 34, 8); ctx.fill();
    text(ctx, up.name, x + 12, y + 11, 12, PALETTE.text, 'left', 700);
    text(ctx, up.blurb, x + 12, y + 25, 9, PALETTE.muted, 'left', 600);
    text(ctx, owned ? 'OWNED' : `${up.cost}c`, x + 310, y + 17, 11.5, owned ? '#7ee787' : '#ffe98a', 'right', 800);
  });
  ctx.fillStyle = '#4a9e5f';
  rr(ctx, BUTTONS.sellAll.x, BUTTONS.sellAll.y, BUTTONS.sellAll.w, BUTTONS.sellAll.h, 9); ctx.fill();
  text(ctx, 'Sell whole basket', BUTTONS.sellAll.x + 100, BUTTONS.sellAll.y + 20, 14, '#ffffff', 'center', 800);
  ctx.fillStyle = '#6e4525';
  rr(ctx, BUTTONS.closeShop.x, BUTTONS.closeShop.y, BUTTONS.closeShop.w, BUTTONS.closeShop.h, 9); ctx.fill();
  text(ctx, 'Close (B)', BUTTONS.closeShop.x + 58, BUTTONS.closeShop.y + 20, 14, '#ffffff', 'center', 800);
}

export function drawTitle(ctx, world, time) {
  ctx.fillStyle = 'rgba(12,26,16,0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 290, 96, 700, 500, 'rgba(30,52,30,0.96)');
  text(ctx, 'LOAM & LANTERN', 640, 158, 46, '#ffe98a', 'center', 800);
  text(ctx, 'A four-season garden of beds, weather and market days', 640, 194, 16, PALETTE.text, 'center', 600);
  drawToolIcon(ctx, 'water', 640, 238, 1.7);
  const lines = [
    'Plant 8 crops on their own schedules. Water the soil — it stays damp',
    'overnight. Watch the season calendar: in-season crops sell for 1.6x.',
    'Beat the pests, fill market orders, buy upgrades, and finish the',
    '28-day year with the richest, ripest garden you can grow.',
    '',
    'WASD / Arrows — walk        Click a bed — walk there and use your tool',
    '1-5 — tools (seed, can, basket, spray, hoe)     Q — next seed',
    'E — use tool    B — market    C — deliver order    N — sleep',
    'P — pause       M — mute      H — help',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 286 + i * 24, 13.5, i < 4 ? PALETTE.text : PALETTE.muted, 'center', 600));
  const pulse = 0.75 + Math.sin(time * 3) * 0.25;
  ctx.fillStyle = `rgba(242,201,76,${pulse})`;
  rr(ctx, 470, 522, 340, 48, 12); ctx.fill();
  text(ctx, 'PRESS ENTER — START YEAR 1', 640, 546, 17, '#1d2b1a', 'center', 800);
}

export function drawDaySummary(ctx, world) {
  const r = world.dayReport;
  if (!r) return;
  ctx.fillStyle = 'rgba(10,20,12,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 360, 150, 560, 400, '#2e4a2a');
  text(ctx, `Day ${r.day} complete`, 640, 196, 28, '#ffe98a', 'center', 800);
  text(ctx, `${r.season} · tomorrow: ${WEATHERS[r.weatherTomorrow].name}`, 640, 228, 14, PALETTE.muted, 'center', 600);
  const lines = [
    r.ripened.length ? `Ripened overnight: ${r.ripened.join(', ')}` : 'Nothing ripened overnight — keep watering.',
    r.wilted.length ? `Wilting (dry soil): ${r.wilted.join(', ')}` : 'No wilting. The soil held its moisture.',
    r.pests > 0 ? `Pests arrived on ${r.pests} plot(s) — spray them (4)!` : 'No new pests tonight.',
    `Coins: ${world.coins} · Score: ${world.score}`,
    `Basket: ${CROPS.reduce((n, c) => n + (world.harvest[c.id] || 0), 0)} harvest waiting to sell`,
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 272 + i * 30, 14, PALETTE.text, 'center', 600));
  ctx.fillStyle = '#f2c94c';
  rr(ctx, 490, 462, 300, 46, 11); ctx.fill();
  text(ctx, `START DAY ${world.day}  (ENTER)`, 640, 485, 15, '#1d2b1a', 'center', 800);
}

export function drawYearSummary(ctx, world, best) {
  const r = world.yearReport;
  if (!r) return;
  ctx.fillStyle = 'rgba(10,20,12,0.60)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 300, 90, 680, 530, '#2e4a2a');
  text(ctx, `YEAR ${r.year} HARVEST FESTIVAL`, 640, 140, 30, '#ffe98a', 'center', 800);
  ctx.fillStyle = '#f2c94c';
  ctx.beginPath(); ctx.arc(640, 216, 44, 0, Math.PI * 2); ctx.fill();
  text(ctx, r.grade, 640, 218, 46, '#1d2b1a', 'center', 800);
  text(ctx, `FINAL SCORE ${r.score}`, 640, 286, 24, PALETTE.text, 'center', 800);
  if (best) text(ctx, `Best year on this browser: ${best}`, 640, 312, 12, PALETTE.muted, 'center', 600);
  const rows = [
    ['Coins earned', `${r.earned}`],
    ['Crops harvested', `${r.harvested}`],
    ['Seeds planted', `${r.planted}`],
    ['Orders delivered', `${r.contracts}`],
    ['Favourite crop', `${r.bestCrop} (${r.bestCropCount})`],
    ['Upgrades installed', `${r.upgradesOwned} of ${UPGRADES.length}`],
    ['Coins in purse', `${r.coins}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 346 + i * 28;
    text(ctx, label, 430, y, 14, PALETTE.muted, 'left', 600);
    text(ctx, value, 850, y, 14, PALETTE.text, 'right', 800);
  });
  ctx.fillStyle = '#f2c94c';
  rr(ctx, 460, 552, 360, 46, 11); ctx.fill();
  text(ctx, `PLAY YEAR ${r.year + 1}  (ENTER)`, 640, 575, 15, '#1d2b1a', 'center', 800);
}

export function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(10,20,12,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 330, 120, 620, 470, '#2e4a2a');
  text(ctx, 'HOW TO GARDEN', 640, 158, 22, '#ffe98a', 'center', 800);
  const lines = [
    '1. Choose a seed (Q), plant it (tool 1) in an empty bed.',
    '2. Water (tool 2). Damp soil grows crops; dry soil wilts them.',
    '   Moisture carries overnight — rain and the barrel help.',
    '3. Crops grow Seed > Sprout > Young > Budding > Ripe.',
    '   Ripe crops sparkle. Pick them with the basket (tool 3).',
    '4. Sell the basket at the market (B) or fill orders (C) for 1.5x.',
    '5. Seasons turn every 7 days. In-season crops grow faster',
    '   and sell for 1.6x — plant ahead of the calendar!',
    '6. Aphids slow growth. Spray them (tool 4, 2 coins).',
    '7. Energy runs out: sleep (N). The year ends on Day 28.',
    '',
    'Fast Sunbeans pay early. Pumpkins and Moonmelons pay late.',
    'Tomatoes and peppers regrow. Frostberries love winter.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 196 + i * 25, 13, PALETTE.text, 'center', 600));
  text(ctx, 'Press H or Enter to close', 640, 556, 12, PALETTE.muted, 'center', 700);
}

export function render(ctx, world, screen, time, hoverPlot, best) {
  drawSkyAndGround(ctx, world, time);
  drawBeds(ctx, world, time, hoverPlot);
  drawGardener(ctx, world, time);
  drawParticles(ctx, world);
  drawTopBar(ctx, world);
  drawSidePanel(ctx, world);
  drawToolbar(ctx, world);
  drawMessage(ctx, world);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world, time);
  if (screen === SCREEN_DAY) drawDaySummary(ctx, world);
  if (screen === SCREEN_YEAR) drawYearSummary(ctx, world, best);
  if (screen === SCREEN_PAUSE) {
    ctx.fillStyle = 'rgba(10,20,12,0.5)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text(ctx, 'PAUSED — press P to keep gardening', 640, 360, 26, PALETTE.text, 'center', 800);
  }
  if (world.shopOpen && screen === SCREEN_PLAY) drawShop(ctx, world);
  if (world.helpOpen && screen === SCREEN_PLAY) drawHelp(ctx);
}
