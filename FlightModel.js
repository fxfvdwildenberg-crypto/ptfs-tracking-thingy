/**
 * FlightModel.js
 * Simplified but realistic A320 flight dynamics.
 * Updates SimState each frame based on dt (delta time in seconds).
 *
 * Design philosophy: we simulate the *outputs* of the FBW system,
 * not individual control surfaces. The autopilot commands pitch/bank
 * targets; the flight model smoothly drives the aircraft toward them.
 */

import { SimState } from '../state/SimState.js';
import { normalizeHeading, clamp } from '../utils/MathUtils.js';
import { MAP_PX_PER_KT_SECOND } from './MapScale.js';

// How quickly the aircraft responds to AP commands (higher = snappier)
const PITCH_RATE   = 2.5;   // degrees/sec
const BANK_RATE    = 3.0;   // degrees/sec
const HDG_BANK_K   = 1.8;   // bank per heading error degree
const THRUST_RATE  = 8;     // % per second (spool rate)
const IAS_ACCEL    = 0.4;   // knots per second per % thrust above idle

export function updateFlightModel(dt) {
  const s = SimState;
  const p = s.perf;

  // ── Phase transitions ────────────────────────────────────────
  updatePhase();
  applyPhaseGuidance();

  // ── Autopilot commands ───────────────────────────────────────
  if (s.ap1 || s.ap2) {
    runAutopilot(dt);
  } else if (s.ias > 60 && !s._manualTurnActive) {
    s._targetBank = 0;
  }

  // ── Thrust spool ────────────────────────────────────────────
  s.thrust = approachValue(s.thrust, s.targetThrust, THRUST_RATE * dt);

  // ── Speed (IAS) ──────────────────────────────────────────────
  const thrustAboveIdle = Math.max(0, s.thrust - p.idleThrust);
  const dragFactor = getDragFactor();

  // Net acceleration: thrust contribution minus aerodynamic drag
  const netAccel = (thrustAboveIdle * IAS_ACCEL) - (s.ias * dragFactor * 0.015);
  s.ias = clamp(s.ias + netAccel * dt, 0, p.Vmo);
  s.mach = s.ias / 660;   // simplified: true mach at sea level approx

  // TAS = IAS corrected for altitude (simplified ISA model)
  const altFactor = 1 + (s.altitude / 100000);
  s.tas = s.ias * altFactor;

  // ── Pitch response ───────────────────────────────────────────
  let targetPitch = 0;
  if (s.vs > 200)  targetPitch =  clamp(s.vs / 500, 0, 15);
  if (s.vs < -200) targetPitch = -clamp(Math.abs(s.vs) / 500, 0, 10);
  s.pitch = approachValue(s.pitch, targetPitch, PITCH_RATE * dt);

  // ── Bank response ────────────────────────────────────────────
  s.bank = approachValue(s.bank, s._targetBank || 0, BANK_RATE * dt);
  s.bank = clamp(s.bank, -p.maxBank, p.maxBank);

  // ── Heading from bank ────────────────────────────────────────
  if (s.ias > 60) {
    const turnRate = (9.81 * Math.tan(s.bank * Math.PI / 180)) / (s.tas * 0.5144) * (180 / Math.PI);
    s.heading = normalizeHeading(s.heading + turnRate * dt);
    s.track = s.heading; // simplified: ignore wind for now
  }

  // ── Vertical speed from VS target ───────────────────────────
  s.vs = approachValue(s.vs, s.targetVS, 200 * dt);

  // ── Altitude ─────────────────────────────────────────────────
  if (s.ias > 60 || s.altitude > 0) {
    s.altitude = clamp(s.altitude + (s.vs / 60) * dt, 0, p.maxAlt);
  }

  // ── Map position — aircraft moves freely across fixed world ────
  // Speed scale: 1 kt ≈ 0.012 px/frame at 60fps (tunable)
  if (s.ias > 1 && s.phase !== 'LANDED') {
    const pxPerSec = s.ias * MAP_PX_PER_KT_SECOND;
    const headRad  = (s.heading - 90) * Math.PI / 180;
    s.position.x  += Math.cos(headRad) * pxPerSec * dt;
    s.position.y  += Math.sin(headRad) * pxPerSec * dt;
  }

  // ── Stall warning ────────────────────────────────────────────
  const vls = getVls();
  s.warnings.stallWarning = s.ias < vls && s.altitude > 50;

  // ── Overspeed ────────────────────────────────────────────────
  s.warnings.overSpeed = s.ias > p.Vmo || s.mach > p.Mmo;

  // ── Gear transit ─────────────────────────────────────────────
  if (s.gear === 'TRANSIT') {
    s.gearTransitTimer -= dt;
    if (s.gearTransitTimer <= 0) {
      s.gear = s._gearTarget;
    }
  }

  // ── GPWS (basic) ─────────────────────────────────────────────
  s.warnings.gpws = s.altitude < 500 && s.vs < -1000 && s.phase !== 'LANDING';
}

// ── Autopilot logic ───────────────────────────────────────────────

function runAutopilot(dt) {
  const s = SimState;
  const p = s.perf;

  // ── Lateral: HDG SEL ─────────────────────────────────────────
  if (s.latMode === 'HDG') {
    let hdgError = s.targetHdg - s.heading;
    // Normalize to -180..+180
    if (hdgError > 180)  hdgError -= 360;
    if (hdgError < -180) hdgError += 360;

    // Compute bank demand (proportional, capped at normal bank limit)
    const bankDemand = clamp(hdgError * HDG_BANK_K, -p.normalBank, p.normalBank);
    s._targetBank = bankDemand;
  }

  // ── Vertical: ALT / V/S / OP CLB / OP DES ───────────────────
  const altError = s.targetAlt - s.altitude;

  if (s.vertMode === 'ALT') {
    // Hold current altitude
    s.targetVS = clamp(altError * 2, -500, 500);
    s.targetThrust = getHoldThrust();

  } else if (s.vertMode === 'V/S') {
    s.targetVS = s.targetVSCmd || 0;
    s.targetThrust = getHoldThrust();

  } else if (s.vertMode === 'OP CLB') {
    // Open climb: use climb thrust, pitch for target IAS
    s.targetThrust = p.climbThrust;
    s.targetVS = clamp(altError * 0.5, 0, 3000);
    // Capture ALT when within 200ft
    if (Math.abs(altError) < 200) s.vertMode = 'ALT';

  } else if (s.vertMode === 'OP DES') {
    // Open descent: idle thrust
    s.targetThrust = p.idleThrust;
    s.targetVS = clamp(altError * 0.5, -3000, 0);
    if (Math.abs(altError) < 200) s.vertMode = 'ALT';
  }

  // ── Auto-thrust ──────────────────────────────────────────────
  if (s.athr) {
    // In ALT hold, target a speed
    if (s.vertMode === 'ALT') {
      const targetIAS = 280;
      const spdError = targetIAS - s.ias;
      s.targetThrust = clamp(s.targetThrust + spdError * 0.5, p.idleThrust, p.climbThrust);
    }
  }
}

// ── Helpers ───────────────────────────────────────────────────────

function updatePhase() {
  const s = SimState;

  if (s.phase === 'TAKEOFF' && s.altitude >= 1000) {
    s.phase = 'CLIMB';
  }

  if (s.phase === 'CLIMB' && s.altitude >= 15000) {
    s.phase = 'CRUISE';
    s.targetAlt = Math.round(s.altitude / 100) * 100;
    s.targetVS = 0;
    s.targetVSCmd = 0;
    s.vertMode = 'ALT';
  }

  const descentRequested = s.targetAlt < s.altitude - 500 || s.targetVSCmd < -100 || s.targetVS < -100;
  if (s.phase === 'CRUISE' && descentRequested) {
    s.phase = 'DESCENT';
  }

  if (s.phase === 'DESCENT' && s.altitude < 3000) {
    s.phase = 'APPROACH';
  }

  if (s.phase === 'APPROACH' && s.altitude < 100) {
    s.phase = 'LANDING';
  }

  if (s.phase === 'LANDING' && s.altitude <= 0) {
    s.phase = 'LANDED';
    s.vs = 0;
    s.targetVS = 0;
    s.targetThrust = 0;
  }
}

function applyPhaseGuidance() {
  const s = SimState;

  if (s.phase === 'TAKEOFF') {
    if (s.ias > 145) {
      s.targetVS = Math.max(s.targetVS, 1800);
    }
    return;
  }

  if (s.phase === 'CLIMB' && !(s.ap1 || s.ap2)) {
    s.targetVS = Math.max(s.targetVS, 1800);
    return;
  }

  if (s.phase === 'CRUISE' && !(s.ap1 || s.ap2)) {
    s.targetVS = 0;
  }
}

function getDragFactor() {
  const s = SimState;
  let drag = 1.0;
  if (s.gear === 'DOWN') drag += 0.3;
  if (s.flaps === 1) drag += 0.1;
  if (s.flaps === 2) drag += 0.2;
  if (s.flaps === 3) drag += 0.35;
  if (s.flaps === 4) drag += 0.55; // FULL
  return drag;
}

function getVls() {
  const s = SimState;
  const flapsVls = [s.perf.VlsClean, s.perf.Vls1F, s.perf.Vls1F,
                    s.perf.VlsConf3, s.perf.VlsFull];
  return flapsVls[Math.min(s.flaps, 4)];
}

function getHoldThrust() {
  const s = SimState;
  return clamp(s.thrust + (s.vs < -50 ? -2 : s.vs > 50 ? 2 : 0), 20, 85);
}

// Smoothly move value toward target at given rate
function approachValue(current, target, maxDelta) {
  const diff = target - current;
  if (Math.abs(diff) <= maxDelta) return target;
  return current + Math.sign(diff) * maxDelta;
}
