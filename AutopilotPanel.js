/**
 * AutopilotPanel.js
 * Connects the on-screen HDG / ALT / V/S knob buttons to SimState.
 * Also handles the AP1 master engage button.
 */

import { SimState } from '../state/SimState.js';
import { normalizeHeading, clamp } from '../utils/MathUtils.js';

export function initAutopilotPanel() {
  // Expose functions to window so the inline onclick handlers in HTML can call them
  window.adjustAP = adjustAP;
  window.toggleAP = toggleAP;
  updateAllDisplays();
}

export function adjustAP(param, delta) {
  const s = SimState;

  switch (param) {
    case 'hdg':
      s.targetHdg = normalizeHeading(s.targetHdg + delta);
      if (s.ap1 || s.ap2) s.latMode = 'HDG';
      break;

    case 'alt':
      s.targetAlt = clamp(s.targetAlt + delta, 0, s.perf.maxAlt);
      // When selected alt changes, arm the vertical mode
      if (s.ap1 || s.ap2) {
        if (s.altitude < s.targetAlt) s.vertMode = 'OP CLB';
        if (s.altitude > s.targetAlt) s.vertMode = 'OP DES';
        s.vertArmed = 'ALT';
      }
      break;

    case 'vs':
      s.targetVSCmd = clamp((s.targetVSCmd || 0) + delta, -6000, 6000);
      if (s.ap1 || s.ap2) {
        s.targetVS = s.targetVSCmd;
        s.vertMode = 'V/S';
      }
      break;
  }

  updateAllDisplays();
}

export function toggleAP() {
  const s = SimState;

  if (s.ap1) {
    // Disengage
    s.ap1  = false;
    s.athr = false;
    s._targetBank = 0;
  } else {
    // Engage AP1
    s.ap1  = true;
    s.athr = true;
    // Set initial modes based on current state
    s.latMode  = 'HDG';
    s.latArmed = '';
    if (s.altitude < s.targetAlt) {
      s.vertMode = 'OP CLB';
      s.thrMode  = 'THR CLB';
    } else if (s.altitude > s.targetAlt) {
      s.vertMode = 'OP DES';
      s.thrMode  = 'THR IDLE';
    } else {
      s.vertMode = 'ALT';
      s.thrMode  = 'THR CLB';
    }
    s.vertArmed = 'ALT';
  }

  updateAllDisplays();
}

export function updateAllDisplays() {
  const s = SimState;

  const hdgEl = document.getElementById('hdg-display');
  const altEl = document.getElementById('alt-display');
  const vsEl  = document.getElementById('vs-display');
  const apBtn = document.getElementById('ap-master');

  if (hdgEl) hdgEl.textContent = String(Math.round(s.targetHdg)).padStart(3,'0') + '°';
  if (altEl) altEl.textContent = String(Math.round(s.targetAlt));

  const vs = s.targetVSCmd || 0;
  if (vsEl) vsEl.textContent = (vs >= 0 ? '+' : '') + vs;

  if (apBtn) {
    apBtn.textContent = s.ap1 ? 'AP1 ON' : 'AP1 OFF';
    apBtn.className   = s.ap1 ? 'engaged' : '';
  }
}
