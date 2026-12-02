// hud.js — FROSTHOLD GARDEN interface: season calendar (top) + seed and
// harvest inventory (bottom). One clear job: every number the player needs,
// drawn in the same garden palette as the world, so the beds stay the hero.
import { VIEW_W, CROPS, CROP_ORDER, SEASONS, SEASON_DAYS, SEASON_FAVOUR, CAN_MAX, HARVEST_TARGET } from './config.js';
import { seasonOf, seasonDay, seasonBoost } from './sim.js';

const SEASON_COLOURS = { Spring: '#7cb342', Summer: '#f2b705', Autumn: '#e8703a', Winter: '#7fb3e8' };

export function drawTopHud(ctx, sim) {
  // Top strip: cream paper, dark soil text.
  ctx.fillStyle = '#f7efdc';
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(0, 60, VIEW_W, 4);

  // Title (left).
  ctx.fillStyle = '#3d2c1e';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('FROSTHOLD GARDEN', 20, 32);

  // Season calendar (centre): 4 season tabs with 7 day dots each.
  const calX = 330, calY = 10, tabW = 118, tabH = 44;
  const cur = seasonOf(sim.day);
  SEASONS.forEach((sn, si) => {
    const x = calX + si * (tabW + 6);
    const active = sn === cur;
    ctx.fillStyle = active ? SEASON_COLOURS[sn] : '#e8dcc3';
    roundRect(ctx, x, calY, tabW, tabH, 8);
    ctx.fill();
    if (active) { ctx.strokeStyle = '#3d2c1e'; ctx.lineWidth = 3; roundRect(ctx, x, calY, tabW, tabH, 8); ctx.stroke(); }
    ctx.fillStyle = active ? '#fff' : '#6b563e';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(sn.toUpperCase(), x + tabW / 2, calY + 14);
    // Day dots.
    for (let d = 1; d <= SEASON_DAYS; d++) {
      const dx = x + 14 + (d - 1) * 14;
      const dy = calY + 32;
      const done = si < SEASONS.indexOf(cur) || (active && d < seasonDay(sim.day));
      const today = active && d === seasonDay(sim.day);
      ctx.beginPath();
      ctx.arc(dx, dy, today ? 6 : 4, 0, Math.PI * 2);
      ctx.fillStyle = today ? '#d92b2b' : (done ? '#3d2c1e' : '#fff');
      ctx.fill();
      if (today) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
    }
  });

  // Frost warning (right of calendar) when frost is coming or here.
  const fav = seasonBoost(cur);
  ctx.textAlign = 'left';
  ctx.font = 'bold 14px system-ui, sans-serif';
  if (sim.day >= 13) {
    ctx.fillStyle = sim.frostRow > 0 ? '#1f5fa8' : '#b3541e';
    const warn = sim.frostRow > 0 ? `FROST IS HERE — ${sim.frostRow} ROW${sim.frostRow > 1 ? 'S' : ''} DEEP` : `FROST IN ${15 - sim.day} DAY${15 - sim.day === 1 ? '' : 'S'}`;
    ctx.fillText(warn, 830, 22);
  }
  ctx.fillStyle = '#6b563e';
  ctx.fillText(`${cur} favours ${CROPS[fav].name.toUpperCase()} ×2`, 830, 44);

  // Coins + score + harvest target (far right).
  ctx.textAlign = 'right';
  ctx.fillStyle = '#3d2c1e';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`🪙 ${sim.coins}`, 1240, 24);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#6b563e';
  ctx.fillText(`SCORE ${sim.score} · HARVEST ${sim.harvests}/${HARVEST_TARGET}`, 1240, 46);
}

export function drawInventory(ctx, sim, hoverPlot) {
  // Bottom strip: dark soil bar.
  ctx.fillStyle = '#4a3626';
  ctx.fillRect(0, 596, VIEW_W, 124);
  ctx.fillStyle = '#6b4f33';
  ctx.fillRect(0, 596, VIEW_W, 3);

  // Seed packets (left): 4 packets with key, count, price.
  let x = 20;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f7efdc';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('SEEDS — click a packet, then a plot  (1–4)', x, 612);
  for (const key of CROP_ORDER) {
    const c = CROPS[key];
    const px = x, py = 626, pw = 150, ph = 78;
    const sel = sim.selected === key;
    ctx.fillStyle = sel ? '#fff8e1' : '#e8dcc3';
    roundRect(ctx, px, py, pw, ph, 8);
    ctx.fill();
    if (sel) { ctx.strokeStyle = '#f2b705'; ctx.lineWidth = 4; roundRect(ctx, px, py, pw, ph, 8); ctx.stroke(); }
    // Packet art: a mini crop.
    drawMiniCrop(ctx, key, 4, px + 26, py + 40);
    ctx.fillStyle = '#3d2c1e';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(c.label, px + 52, py + 24);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = '#6b563e';
    ctx.fillText(`×${sim.seeds[key]} · ${c.growDays}d · ${c.value}c`, px + 52, py + 46);
    ctx.fillStyle = '#8a6d4b';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(`[${CROP_ORDER.indexOf(key) + 1}]`, px + 52, py + 66);
    x += pw + 12;
  }

  // Watering can gauge (centre-left).
  const gx = 700, gy = 626;
  ctx.fillStyle = '#f7efdc';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('WATERING CAN', gx, 612);
  drawCan(ctx, gx + 8, gy + 40, 1);
  ctx.fillStyle = '#2b3a4a';
  roundRect(ctx, gx + 64, gy + 22, 150, 26, 6);
  ctx.fill();
  ctx.fillStyle = '#4aa3df';
  const fillW = Math.round(146 * (sim.can / CAN_MAX));
  if (fillW > 0) { roundRect(ctx, gx + 66, gy + 24, fillW, 22, 5); ctx.fill(); }
  ctx.fillStyle = '#f7efdc';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`${sim.can}/${CAN_MAX} pours`, gx + 66, gy + 35);
  ctx.fillStyle = '#c9b48f';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('click the WELL to refill', gx, gy + 66);

  // Harvest basket (right).
  const bx = 990;
  ctx.fillStyle = '#f7efdc';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('HARVEST BASKET', bx, 612);
  let hx = bx;
  for (const key of CROP_ORDER) {
    drawMiniCrop(ctx, key, 4, hx + 14, 662);
    ctx.fillStyle = '#f7efdc';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`×${sim.harvest[key]}`, hx + 26, 662);
    hx += 68;
  }
  ctx.fillStyle = '#c9b48f';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(sim.message || ' ', 20, 712);
  void hoverPlot;
}

export function drawMiniCrop(ctx, key, stage, cx, cy) {
  const c = CROPS[key];
  ctx.save();
  ctx.translate(cx, cy);
  if (stage <= 0) {
    ctx.fillStyle = '#8a6d4b';
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 1) {
    ctx.strokeStyle = c.leaf; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 6); ctx.quadraticCurveTo(-6, -4, -8, -8); ctx.moveTo(0, 6); ctx.quadraticCurveTo(6, -4, 8, -8); ctx.stroke();
  } else if (stage === 2) {
    ctx.fillStyle = c.leaf;
    ctx.beginPath(); ctx.ellipse(-5, -4, 4, 8, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(5, -4, 4, 8, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c.colour; ctx.beginPath(); ctx.arc(0, 4, 5, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 3) {
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * 6, Math.sin(a) * 6 - 2, 4, 6, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = c.colour; ctx.beginPath(); ctx.arc(0, -2, 4, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = c.colour;
    if (key === 'pumpkin') { ctx.beginPath(); ctx.ellipse(0, 2, 12, 9, 0, 0, Math.PI * 2); ctx.fill(); }
    else if (key === 'sunflower') {
      ctx.fillStyle = '#8a5a2b'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c.colour;
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 11, Math.sin(a) * 11, 3, 6, a, 0, Math.PI * 2); ctx.fill(); }
    } else if (key === 'tomato') { ctx.beginPath(); ctx.arc(-4, 2, 7, 0, Math.PI * 2); ctx.arc(5, 3, 6, 0, Math.PI * 2); ctx.fill(); }
    else { ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(7, 6); ctx.lineTo(-7, 6); ctx.closePath(); ctx.fill(); }
  }
  ctx.restore();
}

// The watering can, drawn in the gardener's hand and in the inventory.
export function drawCan(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Body.
  ctx.fillStyle = '#4aa3df';
  ctx.beginPath();
  ctx.moveTo(-14, -8); ctx.lineTo(10, -8); ctx.lineTo(14, 8); ctx.lineTo(-10, 10); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2f7fb8';
  ctx.fillRect(-14, 6, 28, 4);
  // Spout (points left when face=1? drawn pointing right here; render.js mirrors).
  ctx.strokeStyle = '#2f7fb8';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(10, -4); ctx.lineTo(26, -12); ctx.stroke();
  ctx.fillStyle = '#7fc4ef';
  ctx.beginPath(); ctx.arc(28, -13, 4, 0, Math.PI * 2); ctx.fill();
  // Handle.
  ctx.strokeStyle = '#2f7fb8';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(-16, 0, 8, Math.PI / 2, Math.PI * 1.5); ctx.stroke();
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
