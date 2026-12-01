// Drawing every crop at every growth stage. Each of the eight crops has its
// own silhouette — bean trellis, carrot tops, tomato bush, pepper cones,
// melon vine, wheat stalks, pumpkin, frostberry cluster — so a plant is
// recognisable from sprout to ripe, and ripe fruit sparkles.

import { cropById } from './config.js';
import { stageOf } from './world.js';

function leaf(ctx, x, y, size, angle, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(size * 0.5, 0, size * 0.55, size * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function sprout(ctx, x, y, s, colour, sway) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + sway, y - s * 0.5, x + sway * 1.6, y - s);
  ctx.stroke();
  // Two leaves reaching up and out, like a seedling opening.
  leaf(ctx, x + sway * 1.6, y - s, s * 0.5, -0.85 + sway * 0.05, colour);
  leaf(ctx, x + sway * 1.6, y - s, s * 0.5, -2.3 + sway * 0.05, colour);
}

function bush(ctx, x, y, r, colour, sway) {
  ctx.fillStyle = colour;
  for (const [dx, dy, rr] of [[-r * 0.5, -r * 0.3, r * 0.62], [r * 0.5, -r * 0.3, r * 0.62], [0, -r * 0.75, r * 0.72], [0, -r * 0.15, r * 0.66]]) {
    ctx.beginPath();
    ctx.arc(x + dx + sway, y + dy, rr, 0, Math.PI * 2);
    ctx.fill();
  }
  // A lighter crown so the bush reads as foliage, not a flat disc.
  ctx.fillStyle = 'rgba(255,255,240,0.16)';
  ctx.beginPath();
  ctx.arc(x - r * 0.18 + sway, y - r * 0.62, r * 0.4, 0, Math.PI * 2);
  ctx.fill();
}

function fruitDots(ctx, x, y, r, colour, n, sway, big) {
  ctx.fillStyle = colour;
  const spots = [[-0.45, -0.55], [0.4, -0.7], [0.05, -0.3], [-0.2, -0.95], [0.55, -0.25], [-0.6, -0.2]];
  for (let i = 0; i < n; i++) {
    const [dx, dy] = spots[i % spots.length];
    ctx.beginPath();
    ctx.arc(x + dx * r + sway, y + dy * r, big ? r * 0.3 : r * 0.17, 0, Math.PI * 2);
    ctx.fill();
  }
}

function flowers(ctx, x, y, r, colour, sway) {
  ctx.fillStyle = colour;
  for (const [dx, dy] of [[-0.4, -0.6], [0.35, -0.8], [0.1, -0.35]]) {
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + dx * r + sway + Math.cos(a) * 4, y + dy * r + Math.sin(a) * 4, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath();
    ctx.arc(x + dx * r + sway, y + dy * r, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colour;
  }
}

export function drawPlant(ctx, plot, cx, groundY, time) {
  if (!plot.crop) return;
  const crop = cropById(plot.crop);
  const stage = stageOf(plot);
  const sway = Math.sin(time * 1.6 + plot.sway) * 2.2;
  const wiltDrop = plot.wilt > 0 ? 5 : 0;

  if (stage === 0) {
    // Seed: three mounds with pale seeds.
    ctx.fillStyle = '#5d3d20';
    for (const dx of [-22, 0, 22]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, groundY, 13, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2e2b0';
      ctx.beginPath();
      ctx.ellipse(cx + dx, groundY - 3, 3.4, 2.2, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5d3d20';
    }
    return;
  }
  if (stage === 1) {
    // Every sprout starts green; the crop's own colours arrive as it grows.
    sprout(ctx, cx - 20, groundY, 20, '#4a9e3f', sway);
    sprout(ctx, cx + 4, groundY, 26, '#57b24a', sway * 1.3);
    sprout(ctx, cx + 24, groundY, 18, '#4a9e3f', sway * 0.7);
    return;
  }

  const big = stage === 4;
  const r = stage === 2 ? 22 : stage === 3 ? 28 : 33;

  if (crop.id === 'sunbean') {
    // Trellis poles with climbing vine and bean pods.
    ctx.strokeStyle = '#8a5a33';
    ctx.lineWidth = 4;
    for (const dx of [-26, 0, 26]) {
      ctx.beginPath(); ctx.moveTo(cx + dx, groundY); ctx.lineTo(cx + dx * 0.4, groundY - 62); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(cx - 28, groundY - 34); ctx.lineTo(cx + 28, groundY - 40); ctx.stroke();
    bush(ctx, cx, groundY + 6, r * 0.8, crop.leaf, sway);
    if (stage === 3) flowers(ctx, cx, groundY + 2, r, '#ffffff', sway);
    if (big) {
      ctx.fillStyle = crop.fruit;
      for (const dx of [-24, -6, 14, 28]) {
        ctx.save(); ctx.translate(cx + dx + sway, groundY - 30); ctx.rotate(0.25);
        ctx.fillRect(-3, 0, 6, 22); ctx.restore();
      }
    }
  } else if (crop.id === 'carrot') {
    // Feathery tops: three slim blades per carrot, orange shoulders when ripe.
    for (const dx of [-26, -9, 9, 26]) {
      const h = stage === 2 ? 20 : 30;
      ctx.fillStyle = crop.leaf;
      for (const lean of [-7, 0, 7]) {
        ctx.beginPath();
        ctx.moveTo(cx + dx - 2.4, groundY - 2 - wiltDrop);
        ctx.lineTo(cx + dx + lean + sway, groundY - h - wiltDrop);
        ctx.lineTo(cx + dx + 2.4, groundY - 2 - wiltDrop);
        ctx.closePath(); ctx.fill();
      }
      if (big) {
        ctx.fillStyle = crop.fruit;
        ctx.beginPath();
        ctx.moveTo(cx + dx - 7, groundY - 4);
        ctx.lineTo(cx + dx + 7, groundY - 4);
        ctx.lineTo(cx + dx, groundY + 10);
        ctx.closePath(); ctx.fill();
      }
    }
  } else if (crop.id === 'wheat') {
    ctx.strokeStyle = '#b8922e';
    ctx.lineWidth = 3;
    for (const dx of [-28, -14, 0, 14, 28]) {
      const topY = groundY - (stage === 2 ? 34 : 54);
      ctx.beginPath(); ctx.moveTo(cx + dx, groundY); ctx.quadraticCurveTo(cx + dx + sway, groundY - 24, cx + dx + sway * 2, topY); ctx.stroke();
      // Leaf blades along the stalk so young wheat reads as a plant.
      leaf(ctx, cx + dx + sway, groundY - 14, 16, -0.7, '#a8b83a');
      leaf(ctx, cx + dx + sway, groundY - 22, 14, 2.4, '#a8b83a');
      if (stage >= 3) {
        ctx.fillStyle = crop.fruit;
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.ellipse(cx + dx + sway * 2 + (i % 2 ? 4 : -4), topY + i * 6, 3.4, 6, i % 2 ? 0.5 : -0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  } else if (crop.id === 'pumpkin') {
    // Sprawling vine leaves, then the great orange pumpkin.
    for (const [dx, dy] of [[-30, -8], [0, -14], [30, -8], [-14, -22], [16, -24]]) {
      leaf(ctx, cx + dx, groundY + dy, stage === 2 ? 18 : 26, dx * 0.04, crop.leaf);
    }
    if (stage === 3) flowers(ctx, cx, groundY - 8, 22, '#f2a03a', sway);
    if (big) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.ellipse(cx + sway, groundY - 20, 36, 26, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c65f12'; ctx.lineWidth = 2.6;
      for (const dx of [-19, 0, 19]) { ctx.beginPath(); ctx.ellipse(cx + dx + sway, groundY - 20, 10, 25, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = '#3f7a2e'; ctx.fillRect(cx - 3 + sway, groundY - 52, 7, 10);
    }
  } else if (crop.id === 'melon') {
    for (const [dx, dy] of [[-30, -6], [-4, -12], [24, -6], [4, -20]]) leaf(ctx, cx + dx, groundY + dy, 22, dx * 0.05, crop.leaf);
    if (stage === 3) flowers(ctx, cx, groundY - 6, 20, '#fff2b0', sway);
    if (big) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.ellipse(cx + sway, groundY - 15, 27, 19, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#5ab894'; ctx.lineWidth = 2.2;
      for (const dx of [-13, 0, 13]) { ctx.beginPath(); ctx.ellipse(cx + dx + sway, groundY - 15, 7, 18, 0, 0, Math.PI * 2); ctx.stroke(); }
    }
  } else {
    // Bush crops: tomato, pepper, frostberry.
    bush(ctx, cx, groundY + 14 + wiltDrop, r, crop.leaf, sway);
    if (stage === 3) flowers(ctx, cx, groundY + 6, r, crop.id === 'frostberry' ? '#dff2ff' : '#fff6c8', sway);
    if (big) {
      if (crop.id === 'pepper') {
        ctx.fillStyle = crop.fruit;
        for (const [dx, dy] of [[-18, -30], [8, -40], [22, -22], [-4, -16]]) {
          ctx.beginPath();
          ctx.moveTo(cx + dx - 5 + sway, groundY + dy);
          ctx.lineTo(cx + dx + 5 + sway, groundY + dy);
          ctx.lineTo(cx + dx + sway, groundY + dy + 16);
          ctx.closePath(); ctx.fill();
        }
      } else {
        fruitDots(ctx, cx, groundY + 4, r, crop.fruit, crop.id === 'frostberry' ? 6 : 5, sway, crop.id === 'tomato');
      }
    }
  }

  if (big) {
    // Ripe sparkle.
    const tw = 0.6 + Math.sin(time * 4 + plot.sway) * 0.4;
    ctx.fillStyle = `rgba(255,240,170,${tw})`;
    for (const [dx, dy] of [[-26, -52], [24, -44], [2, -64]]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx + sway, groundY + dy - 6);
      ctx.lineTo(cx + dx + 2 + sway, groundY + dy);
      ctx.lineTo(cx + dx + sway, groundY + dy + 6);
      ctx.lineTo(cx + dx - 2 + sway, groundY + dy);
      ctx.closePath(); ctx.fill();
    }
  }
  if (plot.pests) {
    ctx.fillStyle = '#2e2e2e';
    for (const [dx, dy] of [[-18, -30], [6, -42], [20, -24]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, groundY + dy, 5, 3.6, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#2e2e2e'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(cx + dx - 5, groundY + dy + 3); ctx.lineTo(cx + dx - 8, groundY + dy + 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + dx + 5, groundY + dy + 3); ctx.lineTo(cx + dx + 8, groundY + dy + 7); ctx.stroke();
    }
  }
}

export function drawToolIcon(ctx, toolId, x, y, scale) {
  const s = scale || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (toolId === 'seed') {
    ctx.fillStyle = '#b08954';
    ctx.beginPath(); ctx.ellipse(0, 4, 11, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a5a33'; ctx.fillRect(-8, -8, 16, 5);
    ctx.fillStyle = '#f2e2b0';
    for (const dx of [-5, 0, 5]) { ctx.beginPath(); ctx.ellipse(dx, 3, 2.4, 1.6, 0.4, 0, Math.PI * 2); ctx.fill(); }
  } else if (toolId === 'water') {
    ctx.fillStyle = '#4ab0e8';
    ctx.beginPath(); ctx.ellipse(0, 3, 10, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2e7ab8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(17, -7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-9, -2); ctx.quadraticCurveTo(-14, -10, -6, -11); ctx.stroke();
    ctx.fillStyle = '#7fd0ff';
    for (const dx of [16, 20]) { ctx.beginPath(); ctx.arc(dx, -3, 1.8, 0, Math.PI * 2); ctx.fill(); }
  } else if (toolId === 'harvest') {
    ctx.fillStyle = '#b08954';
    ctx.beginPath(); ctx.moveTo(-11, -2); ctx.lineTo(11, -2); ctx.lineTo(8, 10); ctx.lineTo(-8, 10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, -2, 9, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#e53b2e'; ctx.beginPath(); ctx.arc(-4, -4, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f07f2e'; ctx.beginPath(); ctx.arc(4, -4, 4, 0, Math.PI * 2); ctx.fill();
  } else if (toolId === 'spray') {
    ctx.fillStyle = '#c8ffb0'; ctx.fillRect(-6, -4, 12, 15);
    ctx.fillStyle = '#4a9e3f'; ctx.fillRect(-3, -11, 6, 7);
    ctx.fillRect(3, -11, 8, 3);
    ctx.fillStyle = '#dfffd0';
    for (const [dx, dy] of [[14, -9], [17, -6], [14, -3]]) { ctx.beginPath(); ctx.arc(dx, dy, 1.7, 0, Math.PI * 2); ctx.fill(); }
  } else {
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-8, 10); ctx.lineTo(6, -10); ctx.stroke();
    ctx.fillStyle = '#9aa4ae';
    ctx.beginPath(); ctx.moveTo(6, -12); ctx.lineTo(16, -8); ctx.lineTo(8, -2); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawGardener(ctx, world, time) {
  const p = world.player;
  // Drawn 1.45x so the gardener — and the watering can in hand — reads
  // clearly at screenshot size.
  ctx.save();
  ctx.translate(p.x, p.y + 26);
  ctx.scale(1.45, 1.45);
  ctx.translate(-p.x, -(p.y + 26));
  const bob = (p.vx !== 0 || p.vy !== 0) ? Math.abs(Math.sin(p.walkPhase)) * 3 : Math.sin(time * 2) * 0.8;
  const x = p.x;
  const y = p.y - bob;
  const f = p.facing;
  // Shadow
  ctx.fillStyle = 'rgba(20,40,20,0.30)';
  ctx.beginPath(); ctx.ellipse(x, p.y + 26, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Legs
  const legSwing = (p.vx !== 0 || p.vy !== 0) ? Math.sin(p.walkPhase) * 7 : 0;
  ctx.fillStyle = '#4a5a7a';
  ctx.fillRect(x - 9 + legSwing * 0.4, y + 8, 7, 16);
  ctx.fillRect(x + 3 - legSwing * 0.4, y + 8, 7, 16);
  ctx.fillStyle = '#5d3d20';
  ctx.fillRect(x - 10 + legSwing * 0.4, y + 22, 9, 4);
  ctx.fillRect(x + 2 - legSwing * 0.4, y + 22, 9, 4);
  // Body: teal overalls + cream shirt
  ctx.fillStyle = '#2e8b8b';
  ctx.beginPath(); ctx.ellipse(x, y + 2, 14, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff2d8';
  ctx.beginPath(); ctx.ellipse(x, y - 8, 13, 8, 0, 0, Math.PI * 2); ctx.fill();
  // Head + straw hat
  ctx.fillStyle = '#f2c49a';
  ctx.beginPath(); ctx.arc(x, y - 22, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2d060';
  ctx.beginPath(); ctx.ellipse(x, y - 28, 17, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x, y - 31, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1d2b1a';
  ctx.beginPath(); ctx.arc(x + f * 4, y - 22, 1.6, 0, Math.PI * 2); ctx.fill();
  // Arm + tool in hand. While watering, the can tips and pours.
  const toolId = ['seed', 'water', 'harvest', 'spray', 'hoe'][world.tool];
  const pouring = p.actionT > 0 && p.actionKind === 'water';
  ctx.strokeStyle = '#f2c49a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + f * 10, y - 6);
  ctx.lineTo(x + f * 20, y + 4 + (pouring ? -3 : 0));
  ctx.stroke();
  ctx.save();
  ctx.translate(x + f * 24, y + 6 + (pouring ? -4 : 0));
  if (pouring) ctx.rotate(f * -0.55);
  if (f < 0) ctx.scale(-1, 1);
  drawToolIcon(ctx, toolId, 0, 0, 1.7);
  ctx.restore();
  if (pouring) {
    ctx.fillStyle = '#7fd0ff';
    for (let i = 0; i < 9; i++) {
      const t = (time * 2.4 + i * 0.13) % 1;
      ctx.beginPath();
      ctx.arc(x + f * (36 + t * 22), y + 0 + t * 38, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Lantern glow in the evening / when owned.
  if (world.upgrades.lantern) {
    const grad = ctx.createRadialGradient(x, y - 4, 6, x, y - 4, 70);
    grad.addColorStop(0, 'rgba(255,210,110,0.30)');
    grad.addColorStop(1, 'rgba(255,210,110,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(x, y - 4, 70, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
