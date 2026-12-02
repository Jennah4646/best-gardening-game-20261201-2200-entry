// input.js — FROSTHOLD GARDEN keyboard + mouse.
// One clear job: turn browser events into sim inputs. Click a plot does the
// context action (plant / water / harvest); click the well refills the can;
// click END DAY ends the day. Keys 1-4 pick seeds, N ends the day, R restarts.
import { CROP_KEYS, plotAt, wellContains } from './config.js';
import { endDayButtonRect } from './render.js';
import { ensureAudio, toggleMute, sfxPlant, sfxWater, sfxHarvest, sfxFrost, sfxClick } from './audio.js';
import { isRipe } from './sim.js';

export function attachInput(canvas, sim, step, onRestart) {
  const toGame = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  };

  canvas.addEventListener('mousedown', (e) => {
    ensureAudio();
    const { x, y } = toGame(e);
    // END DAY button.
    const b = endDayButtonRect();
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      step({ nextDay: true });
      if (sim.frostRow > 0) sfxFrost();
      return;
    }
    // Well: refill.
    if (wellContains(x, y)) { step({ refill: true }); sfxClick(); return; }
    // Seed packet row (inventory): pick a seed.
    if (y >= 626 && y <= 704 && x >= 20 && x <= 668) {
      const idx = Math.floor((x - 20) / 162);
      if (idx >= 0 && idx < 4) { step({ select: ['carrot', 'tomato', 'sunflower', 'pumpkin'][idx] }); sfxClick(); }
      return;
    }
    // A plot: context action.
    const plot = plotAt(x, y);
    if (plot >= 0) {
      const p = sim.plots[plot];
      if (p.frozen) return;
      if (!p.crop) { step({ plant: { plot, seed: sim.selected } }); sfxPlant(); }
      else if (isRipe(sim, plot)) { step({ harvest: { plot } }); sfxHarvest(); }
      else { step({ water: { plot } }); sfxWater(); }
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (CROP_KEYS[e.key]) { step({ select: CROP_KEYS[e.key] }); sfxClick(); return; }
    if (k === 'n') { step({ nextDay: true }); return; }
    if (k === 'r') { onRestart(); return; }
    if (k === 'm') { toggleMute(); return; }
    if (k === ' ') { e.preventDefault(); step({ water: { plot: nearestPlot(sim) } }); sfxWater(); return; }
    const mv = { arrowup: [0, -14], arrowdown: [0, 14], arrowleft: [-14, 0], arrowright: [14, 0], w: [0, -14], s: [0, 14], a: [-14, 0], d: [14, 0] }[k];
    if (mv) { step({ move: { dx: mv[0], dy: mv[1] } }); e.preventDefault(); }
  });
}

function nearestPlot(sim) {
  let best = 0, bd = Infinity;
  for (let i = 0; i < sim.plots.length; i++) {
    const dx = sim.gardener.x - (24 + (i % 6) * 165 + 77);
    const dy = sim.gardener.y - (84 + Math.floor(i / 6) * 116 + 52);
    const d = dx * dx + dy * dy;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}
