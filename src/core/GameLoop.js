/**
 * GameLoop.js
 * The master 60fps loop. Each tick it:
 *   1. Updates dt (delta time)
 *   2. Calls the flight model to update physics
 *   3. Calls every renderer to redraw its canvas
 */

import { SimState } from '../state/SimState.js';
import { updateFlightModel } from './FlightModel.js';
import { renderPFD } from '../renderers/PFD.js';
import { renderMap } from '../renderers/MapView.js';
import { renderAltStrip } from '../renderers/AltStrip.js';

let lastTime = 0;
let frameCount = 0;
let fpsAccum = 0;
let animFrameId = null;

/**
 * Start the simulation loop.
 * Called once from main.js after canvases are set up.
 */
export function startLoop() {
  SimState.sim.running = true;
  lastTime = performance.now();
  animFrameId = requestAnimationFrame(tick);
}

export function stopLoop() {
  SimState.sim.running = false;
  if (animFrameId) cancelAnimationFrame(animFrameId);
}

export function togglePause() {
  SimState.sim.paused = !SimState.sim.paused;
}

function tick(now) {
  if (!SimState.sim.running) return;
  animFrameId = requestAnimationFrame(tick);

  // ── Delta time ──────────────────────────────────────────────
  const dtMs = now - lastTime;
  lastTime = now;

  // Cap dt at 100ms to prevent spiral-of-death on tab blur
  const dt = Math.min(dtMs / 1000, 0.1);
  SimState.sim.dt = dt;
  SimState.sim.time += dt;

  // ── FPS counter (updated every 30 frames) ───────────────────
  frameCount++;
  fpsAccum += dtMs;
  if (frameCount >= 30) {
    SimState.sim.fps = Math.round(1000 / (fpsAccum / frameCount));
    frameCount = 0;
    fpsAccum = 0;
  }

  if (SimState.sim.paused) {
    // Still render, just freeze physics
    renderAll();
    return;
  }

  // ── Physics update ──────────────────────────────────────────
  updateFlightModel(dt);

  // ── Render all canvases ─────────────────────────────────────
  renderAll();

  // ── Update DOM displays ─────────────────────────────────────
  updateDOM();
}

function renderAll() {
  renderPFD();
  renderMap();
  renderAltStrip();
}

function updateDOM() {
  // Phase badge
  const phaseEl = document.getElementById('phase-display');
  if (phaseEl) phaseEl.textContent = SimState.phase;

  // ATC log (show last message)
  const atcEl = document.getElementById('atc-log');
  if (atcEl && SimState.atc.log.length > 0) {
    atcEl.textContent = 'ATC: ' + SimState.atc.log[SimState.atc.log.length - 1].msg;
  }

  // Throttle quadrant
  const thr = Math.round(SimState.thrust);
  const fill   = document.getElementById('throttle-fill');
  const handle = document.getElementById('throttle-handle');
  const pct    = document.getElementById('throttle-pct');
  if (fill)   fill.style.height   = thr + '%';
  if (handle) handle.style.bottom = `calc(${thr}% - 3px)`;
  if (pct)    pct.innerHTML       = thr + '<span class="pct-unit">%</span>';

  // Colour: green → amber → red as thrust increases
  if (fill) {
    if (thr > 90)       fill.style.background = 'linear-gradient(to top, #cc2200, #ff5500)';
    else if (thr > 75)  fill.style.background = 'linear-gradient(to top, #cc8800, #ffcc00)';
    else                fill.style.background = 'linear-gradient(to top, #00cc44, #aaff44)';
  }
}