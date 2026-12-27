/**
 * KeyboardInput.js
 * Handles all keyboard input for the simulator.
 *
 * Key bindings:
 *   W / S        — Thrust increase / decrease
 *   A / D        — Heading left / right (manual, disengages AP lat)
 *   Q / E        — V/S up / down (manual)
 *   G            — Toggle gear
 *   F            — Flaps down
 *   Shift+F      — Flaps up
 *   P            — Pause / unpause
 *   Space        — Master warning/caution acknowledge
 */

import { SimState } from '../state/SimState.js';
import { normalizeHeading, clamp } from '../utils/MathUtils.js';
import { togglePause } from '../core/GameLoop.js';
import { adjustMapZoom, resetMapZoom } from '../renderers/MapView.js';

const THRUST_STEP = 5;
const HDG_STEP    = 5;
const VS_STEP     = 100;

const keys = new Set();

export function initKeyboard() {
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup',   e => keys.delete(e.key.toLowerCase()));

  // Held-key repeat via interval
  setInterval(processHeldKeys, 100);
}

function onKeyDown(e) {
  const key = e.key.toLowerCase();
  const wasHeld = keys.has(key);
  keys.add(key);

  if (wasHeld && ['g', 'f', 'p', ' ', '+', '=', '-', '_', '0'].includes(key)) return;

  switch (key) {
    case 'g':
      toggleGear();
      break;
    case 'f':
      if (e.shiftKey) flapsUp(); else flapsDown();
      break;
    case 'p':
      togglePause();
      break;
    case '+':
    case '=':
      adjustMapZoom(0.1);
      e.preventDefault();
      break;
    case '-':
    case '_':
      adjustMapZoom(-0.1);
      e.preventDefault();
      break;
    case '0':
      resetMapZoom();
      e.preventDefault();
      break;
    case ' ':
      SimState.warnings.masterWarning = false;
      SimState.warnings.masterCaution = false;
      e.preventDefault();
      break;
  }
}

function processHeldKeys() {
  const s = SimState;
  s._manualTurnActive = false;

  if (keys.has('w')) {
    s.targetThrust = clamp(s.targetThrust + THRUST_STEP, 0, 100);
  }
  if (keys.has('s')) {
    s.targetThrust = clamp(s.targetThrust - THRUST_STEP, 0, 100);
  }
  if (keys.has('a')) {
    s.targetHdg = normalizeHeading(s.targetHdg - HDG_STEP);
    if (s.ap1 || s.ap2) {
      s.latMode = 'HDG'; // switch to HDG SEL
    } else {
      s._targetBank = -20;
      s._manualTurnActive = true;
    }
    updateHdgDisplay();
  }
  if (keys.has('d')) {
    s.targetHdg = normalizeHeading(s.targetHdg + HDG_STEP);
    if (s.ap1 || s.ap2) {
      s.latMode = 'HDG';
    } else {
      s._targetBank = 20;
      s._manualTurnActive = true;
    }
    updateHdgDisplay();
  }
  if (keys.has('q')) {
    s.targetVS     = clamp((s.targetVSCmd || 0) + VS_STEP, -6000, 6000);
    s.targetVSCmd  = s.targetVS;
    if (s.ap1 || s.ap2) s.vertMode = 'V/S';
    updateVSDisplay();
  }
  if (keys.has('e')) {
    s.targetVS     = clamp((s.targetVSCmd || 0) - VS_STEP, -6000, 6000);
    s.targetVSCmd  = s.targetVS;
    if (s.ap1 || s.ap2) s.vertMode = 'V/S';
    updateVSDisplay();
  }
}

function toggleGear() {
  const s = SimState;
  if (s.gear === 'TRANSIT') return;
  s._gearTarget = s.gear === 'DOWN' ? 'UP' : 'DOWN';
  s.gear = 'TRANSIT';
  s.gearTransitTimer = 8; // 8 seconds transit time
}

function flapsDown() {
  const s = SimState;
  if (s.flaps < 4) {
    s.flaps++;
  }
}

function flapsUp() {
  const s = SimState;
  if (s.flaps > 0) {
    s.flaps--;
  }
}

// Keep autopilot panel DOM in sync when keyboard changes values
function updateHdgDisplay() {
  const el = document.getElementById('hdg-display');
  if (el) el.textContent = String(Math.round(SimState.targetHdg)).padStart(3,'0') + '°';
}

function updateVSDisplay() {
  const el = document.getElementById('vs-display');
  if (el) {
    const vs = SimState.targetVSCmd || 0;
    el.textContent = (vs >= 0 ? '+' : '') + vs;
  }
}
