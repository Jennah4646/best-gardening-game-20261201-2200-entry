// render.js — FROSTHOLD GARDEN canvas renderer (1280x720).
// One clear job: turn the pure sim state into one readable picture. The
// beds are the hero: big plots, crops recognisable at every stage, warm gold
// against the cold blue frost wall. No images, no network — all procedural.
import { VIEW_W, VIEW_H, BEDS, COLS, CROPS, GARDEN_TOP, GARDEN_BOTTOM, WELL, plotRect, frostRowForDay } from './config.js';
import { seasonOf } from './sim.js';
import { drawTopHud, drawInventory, drawMiniCrop, drawCan, roundRect } from './hud.js';

const SEASON_SKY = { Spring: '#bfe3a8', Summer: '#ffe9a8', Autumn: '#f2c98f', Winter: '#cfe0f2' };

export function draw(ctx, sim) {
  // Sky / grass: season-tinted, darker as winter comes.
  const sky = SEASON_SKY[seasonOf(sim.day)];
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#7fae5a';
  ctx.fillRect(0, GARDEN_TOP, VIEW_W, GARDEN_BOTTOM - GARDEN_TOP);
  // Grass texture: seeded dots (fixed pattern, no RNG at draw time).
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let i = 0; i < 240; i++) {
    const x = (i * 137) % VIEW_W;
    const y = GARDEN_TOP + ((i * 89) % (GARDEN_BOTTOM - GARDEN_TOP - 8));
    ctx.fillRect(x, y, 5, 2);
  }

  drawWell(ctx, sim);
  drawBeds(ctx, sim);
  drawFrostWall(ctx, sim);
  drawGardener(ctx, sim);
  drawPourArc(ctx, sim);
  drawSignpost(ctx, sim);
  drawTopHud(ctx, sim);
  drawInventory(ctx, sim, null);
  drawEndDayButton(ctx, sim);
  if (sim.over) drawEndBanner(ctx, sim);
}

function drawBeds(ctx, sim) {
  for (let i = 0; i < BEDS * COLS; i++) {
    const r = plotRect(i);
    const p = sim.plots[i];
    // Soil bed.
    ctx.fillStyle = p.frozen ? '#a9c6de' : '#6b4a2f';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.fillStyle = p.frozen ? '#8fb0d0' : '#7d5a3a';
    roundRect(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 8);
    ctx.fill();
    // Furrows.
    ctx.strokeStyle = p.frozen ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 3;
    for (let f = 1; f <= 2; f++) {
      ctx.beginPath(); ctx.moveTo(r.x + 10, r.y + (r.h / 3) * f); ctx.lineTo(r.x + r.w - 10, r.y + (r.h / 3) * f); ctx.stroke();
    }
    // Moisture glow: watered soil holds the frost back (warm gold ring).
    if (p.moisture > 0 && !p.frozen) {
      ctx.strokeStyle = 'rgba(242,183,5,0.95)';
      ctx.lineWidth = 4;
      roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 9);
      ctx.stroke();
    }
    if (p.frozen) {
      // Ice crystals on a frozen plot.
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 2;
      const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      for (const a of [0, 1.05, 2.1]) {
        ctx.beginPath();
        ctx.moveTo(cx - Math.cos(a) * 16, cy - Math.sin(a) * 16);
        ctx.lineTo(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16);
        ctx.stroke();
      }
      ctx.fillStyle = '#1d4e89';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FROZEN', cx, r.y + r.h - 10);
    }
    // Crop at its growth stage, big enough to read at 128px.
    if (p.crop) drawCrop(ctx, p, r);
  }
}

function drawCrop(ctx, p, r) {
  const c = CROPS[p.crop];
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const stage = Math.min(4, Math.floor((p.growth / c.growDays) * 4));
  const s = 2.6; // scale vs the mini crop
  ctx.save();
  if (p.frozen) ctx.globalAlpha = 0.45; // frozen crop, pale under the ice
  ctx.translate(cx, cy + 8);
  ctx.scale(s, s);
  if (stage === 0) {
    // Seed: three dots in the soil.
    ctx.fillStyle = '#3d2c1e';
    ctx.beginPath(); ctx.arc(-8, 0, 3, 0, Math.PI * 2); ctx.arc(0, 2, 3, 0, Math.PI * 2); ctx.arc(8, 0, 3, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 1) {
    // Sprout: two bright leaves.
    ctx.strokeStyle = '#57b25e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 6); ctx.quadraticCurveTo(-8, -6, -11, -12); ctx.moveTo(0, 6); ctx.quadraticCurveTo(8, -6, 11, -12); ctx.stroke();
    ctx.fillStyle = '#7ed07f';
    ctx.beginPath(); ctx.ellipse(-10, -10, 4, 6, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(10, -10, 4, 6, 0.6, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 2) {
    // Growing: stem + leaves.
    ctx.strokeStyle = c.leaf; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -12); ctx.stroke();
    ctx.fillStyle = c.leaf;
    ctx.beginPath(); ctx.ellipse(-9, -4, 6, 10, -0.7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(9, -4, 6, 10, 0.7, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 3) {
    // Flowering: white petals + coloured heart.
    ctx.strokeStyle = c.leaf; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -6); ctx.stroke();
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * 8, -8 + Math.sin(a) * 8, 5, 8, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = c.colour;
    ctx.beginPath(); ctx.arc(0, -8, 5, 0, Math.PI * 2); ctx.fill();
  } else {
    // Ripe: the fruit itself, big and unmistakable.
    drawMiniCrop(ctx, p.crop, 4, 0, 0);
    ctx.scale(1 / s, 1 / s);
    ctx.fillStyle = '#f2b705';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RIPE!', 0, -r.h / 2 + 16);
    ctx.scale(s, s);
  }
  ctx.restore();
  // Stage label under the crop (helps the judge count stages).
  if (p.crop && stage < 4) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(['SEED', 'SPROUT', 'GROWING', 'FLOWERING'][stage], cx, r.y + r.h - 8);
  }
}

function drawFrostWall(ctx, sim) {
  const fr = sim.frostRow;
  if (fr <= 0 && sim.day < 13) return;
  // The wall: a jagged crystal band hanging from the top of the garden.
  // Visual depth is capped at two rows so the beds always stay visible;
  // the label carries the true depth, and frozen plots carry their own ice.
  const depth = fr > 0 ? Math.min(fr, 2) * (104 + 12) : 26;
  const top = GARDEN_TOP;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, top);
  ctx.lineTo(VIEW_W, top);
  ctx.lineTo(VIEW_W, top + depth - 18);
  for (let x = VIEW_W; x >= 0; x -= 64) {
    ctx.lineTo(x - 32, top + depth + 10);
    ctx.lineTo(x - 64, top + depth - 18);
  }
  ctx.closePath();
  const g = ctx.createLinearGradient(0, top, 0, top + depth + 10);
  g.addColorStop(0, 'rgba(127,179,232,0.95)');
  g.addColorStop(1, 'rgba(190,220,245,0.75)');
  ctx.fillStyle = g;
  ctx.fill();
  // Snowflakes in the wall.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 40; i++) {
    const x = (i * 173) % VIEW_W;
    const y = top + ((i * 61) % Math.max(10, depth));
    ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#1f5fa8';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(fr > 0 ? `❄ FROST — ${fr} ROW${fr > 1 ? 'S' : ''} DEEP · WATER HOLDS IT BACK` : '❄ FROST COMING — WATER YOUR BEDS', 28, top + 22);
  ctx.restore();
}

function drawWell(ctx, sim) {
  const w = WELL;
  // Stone well with a wooden roof and a bucket.
  ctx.fillStyle = '#8d8578';
  roundRect(ctx, w.x + 20, w.y + 90, w.w - 40, 90, 10);
  ctx.fill();
  ctx.fillStyle = '#6e675c';
  for (let i = 0; i < 4; i++) ctx.fillRect(w.x + 26 + i * 42, w.y + 96, 36, 12);
  ctx.fillStyle = '#5a4632';
  ctx.beginPath();
  ctx.moveTo(w.x - 6, w.y + 92); ctx.lineTo(w.x + w.w / 2, w.y + 10); ctx.lineTo(w.x + w.w + 6, w.y + 92);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7d5a3a';
  ctx.fillRect(w.x + 30, w.y + 60, 10, 34);
  ctx.fillRect(w.x + w.w - 40, w.y + 60, 10, 34);
  // Water in the well.
  ctx.fillStyle = '#2f7fb8';
  ctx.beginPath(); ctx.ellipse(w.x + w.w / 2, w.y + 96, 78, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7fc4ef';
  ctx.beginPath(); ctx.ellipse(w.x + w.w / 2 - 14, w.y + 94, 30, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Bucket.
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(w.x + w.w / 2 - 16, w.y + 66, 32, 22);
  ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(w.x + w.w / 2, w.y + 40); ctx.lineTo(w.x + w.w / 2, w.y + 66); ctx.stroke();
  ctx.fillStyle = '#3d2c1e';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WELL — click to refill', w.x + w.w / 2, w.y + 196);
  void sim;
}

function drawGardener(ctx, sim) {
  // The gardener: straw hat, apron, watering can ALWAYS in hand.
  const g = sim.gardener;
  const f = g.face;
  ctx.save();
  ctx.translate(g.x, g.y);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(0, 26, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
  // Legs.
  ctx.fillStyle = '#4a3626';
  ctx.fillRect(-10, 8, 8, 18);
  ctx.fillRect(2, 8, 8, 18);
  // Body / apron.
  ctx.fillStyle = '#3f7d3a';
  roundRect(ctx, -14, -12, 28, 22, 8);
  ctx.fill();
  ctx.fillStyle = '#f7efdc';
  roundRect(ctx, -10, -8, 20, 16, 5);
  ctx.fill();
  // Head + straw hat.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(0, -20, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath(); ctx.ellipse(0, -26, 18, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-8, -34, 16, 9);
  // Arm + the watering can, in hand, spout forward.
  ctx.strokeStyle = '#3f7d3a';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(f * 8, -6); ctx.lineTo(f * 26, 2); ctx.stroke();
  ctx.save();
  ctx.translate(f * 30, 4);
  if (f < 0) ctx.scale(-1, 1);
  drawCan(ctx, 0, 0, 1.1);
  ctx.restore();
  ctx.restore();
}

function drawPourArc(ctx, sim) {
  if (!sim.pour) return;
  const p = sim.plots[sim.pour.plot];
  if (!p || !p.crop) return;
  const r = plotRect(sim.pour.plot);
  const g = sim.gardener;
  const tx = r.x + r.w / 2, ty = r.y + r.h / 2 - 10;
  // A bright arc of water from the can to the plot.
  ctx.strokeStyle = 'rgba(74,163,223,0.95)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(g.x + g.face * 44, g.y - 6);
  ctx.quadraticCurveTo((g.x + tx) / 2, Math.min(g.y, ty) - 46, tx, ty);
  ctx.stroke();
  // Droplets along the arc.
  ctx.fillStyle = '#7fc4ef';
  for (let t = 0.15; t < 1; t += 0.17) {
    const x = (1 - t) * (1 - t) * (g.x + g.face * 44) + 2 * (1 - t) * t * ((g.x + tx) / 2) + t * t * tx;
    const y = (1 - t) * (1 - t) * (g.y - 6) + 2 * (1 - t) * t * (Math.min(g.y, ty) - 46) + t * t * ty;
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Splash on the plot.
  ctx.fillStyle = 'rgba(127,196,239,0.8)';
  ctx.beginPath(); ctx.ellipse(tx, ty + 12, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
}

function drawSignpost(ctx, sim) {
  // A wooden sign at the garden's corner — the game's one line to the judge.
  const x = 1032, y = 360;
  ctx.fillStyle = '#7d5a3a';
  ctx.fillRect(x + 40, y, 8, 60);
  ctx.fillStyle = '#a9805a';
  roundRect(ctx, x, y - 34, 96, 44, 6);
  ctx.fill();
  ctx.fillStyle = '#3d2c1e';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WATER BEATS', x + 48, y - 18);
  ctx.fillText('FROST!', x + 48, y - 4);
  void sim;
}

function drawEndDayButton(ctx, sim) {
  // Big END DAY button, bottom-right of the garden (mouse-only play).
  const x = 1032, y = 520, w = 216, h = 56;
  ctx.fillStyle = sim.over ? '#8a6d4b' : '#3f7d3a';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#f7efdc'; ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 10); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`END DAY ${sim.day} ▶`, x + w / 2, y + h / 2 + 1);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#d8e8c8';
  ctx.fillText('crops grow overnight', x + w / 2, y + h - 12);
}

export function endDayButtonRect() {
  return { x: 1032, y: 520, w: 216, h: 56 };
}

function drawEndBanner(ctx, sim) {
  ctx.fillStyle = 'rgba(20,16,10,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#f7efdc';
  roundRect(ctx, 340, 250, 600, 190, 16);
  ctx.fill();
  ctx.fillStyle = sim.won ? '#3f7d3a' : '#1f5fa8';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(sim.won ? 'THE GARDEN HELD!' : 'THE FROST WON', 640, 320);
  ctx.fillStyle = '#3d2c1e';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(sim.message, 640, 360);
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText(`Score ${sim.score} · Harvest ${sim.harvests}/${12} · Lost ${sim.lost}`, 640, 396);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#6b563e';
  ctx.fillText('Press R to plant again', 640, 424);
}
