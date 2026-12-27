/**
 * PFD.js
 * Master PFD renderer. Called every frame by the game loop.
 * Orchestrates all PFD sub-renderers in the correct draw order.
 *
 * Canvas coordinate origin: top-left (0,0)
 * PFD canvas size: 420 x 520 px
 */

import { SimState } from './SimState.js';
import { renderADI }          from './ADI.js';
import { renderSpeedTape }    from './SpeedTape.js';
import { renderAltTape }      from './AltTape.js';
import { renderHeadingTape }  from './HeadingTape.js';
import { renderFMA }          from './FMA.js';
import { renderVSI }          from './VSI.js';

let canvas, ctx;

export function initPFD() {
  canvas = document.getElementById('pfd-canvas');
  ctx = canvas.getContext('2d');
}

export function renderPFD() {
  if (!ctx) return;

  const W = canvas.width;   // 420
  const H = canvas.height;  // 520

  // ── Clear ────────────────────────────────────────────────────
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  // ── Layout constants (all measurements match real A320 PFD proportions) ──
  const layout = {
    // FMA strip at top
    fmaTop:    0,
    fmaH:      52,

    // Speed tape: left strip
    spdLeft:   8,
    spdTop:    60,
    spdW:      72,
    spdH:      340,

    // ADI circle (centre of PFD)
    adiCX:     210,
    adiCY:     240,
    adiR:      140,

    // Altitude tape: right of ADI
    altLeft:   348,
    altTop:    60,
    altW:      64,
    altH:      340,

    // VSI: far right thin strip
    vsiLeft:   400,
    vsiTop:    60,
    vsiW:      20,
    vsiH:      340,

    // Heading tape: bottom strip
    hdgLeft:   80,
    hdgTop:    414,
    hdgW:      280,
    hdgH:      44,

    // Mach / speed mode readout (bottom left)
    machLeft:  8,
    machTop:   414,

    // Baro / QNH readout (bottom right under alt tape)
    baroLeft:  340,
    baroTop:   414,
  };

  // ── Draw sub-components ──────────────────────────────────────
  renderFMA(ctx, layout);
  renderSpeedTape(ctx, layout);
  renderAltTape(ctx, layout);
  renderVSI(ctx, layout);
  renderADI(ctx, layout);       // ADI drawn after tapes so it overlaps cleanly
  renderHeadingTape(ctx, layout);
  renderBaroQNH(ctx, layout);
  renderMachReadout(ctx, layout);
  renderFPSDebug(ctx, W, H);
}

// ── Baro / QNH readout ───────────────────────────────────────────
function renderBaroQNH(ctx, l) {
  ctx.save();
  ctx.font = 'bold 13px "Courier New"';
  ctx.fillStyle = '#aaddff';
  ctx.textAlign = 'left';
  ctx.fillText(`QNH ${SimState.qnh}`, l.baroLeft, l.baroTop + 16);
  ctx.font = '11px "Courier New"';
  ctx.fillStyle = '#7799aa';
  ctx.fillText('STD', l.baroLeft, l.baroTop + 32);
  ctx.restore();
}

// ── Mach readout ─────────────────────────────────────────────────
function renderMachReadout(ctx, l) {
  const s = SimState;
  ctx.save();
  ctx.font = '13px "Courier New"';
  ctx.fillStyle = '#aaddff';
  ctx.textAlign = 'left';
  if (s.ias > 200) {
    ctx.fillText(`.${String(Math.round(s.mach * 1000)).padStart(3,'0')}`, l.machLeft, l.baroTop + 16);
  }
  ctx.restore();
}

// ── FPS debug counter ─────────────────────────────────────────────
function renderFPSDebug(ctx, W, H) {
  ctx.save();
  ctx.font = '10px "Courier New"';
  ctx.fillStyle = '#334';
  ctx.textAlign = 'right';
  ctx.fillText(`${SimState.sim.fps} fps`, W - 4, H - 4);
  ctx.restore();
}

/**
 * Draw the original A320 PFD renderer into a caller-owned canvas context.
 * PTFS OCR telemetry is mapped into the simulator state; unavailable values
 * remain explicitly neutral instead of being invented.
 */
export function renderPFDToContext(targetCtx, data = {}) {
  const numberOr = (value, fallback) =>
    Number.isFinite(Number(value)) && value !== null && value !== '' ? Number(value) : fallback;

  const heading = numberOr(data.heading, 0);
  SimState.ias = numberOr(data.speed, 0);
  SimState.altitude = numberOr(data.altitude, 0);
  SimState.heading = ((heading % 360) + 360) % 360;
  SimState.track = Number.isFinite(Number(data.track)) ? Number(data.track) : Number.NaN;
  SimState.vs = numberOr(data.verticalSpeed, 0);
  SimState.pitch = numberOr(data.pitch, 0);
  SimState.bank = numberOr(data.bank, 0);
  SimState.targetAlt = Number.isFinite(Number(data.selectedAltitude)) && data.selectedAltitude !== null
    ? Number(data.selectedAltitude) : null;
  SimState.targetHdg = Number.isFinite(Number(data.selectedHeading))
    ? Number(data.selectedHeading) : Number.NaN;
  SimState.qnh = numberOr(data.qnh, 1013);
  SimState.mach = SimState.ias / 660;
  SimState.fd1 = false;
  SimState.fd2 = false;
  SimState.ap1 = false;
  SimState.ap2 = false;
  SimState.athr = false;
  SimState.thrMode = '---';
  SimState.latMode = '---';
  SimState.vertMode = '---';
  SimState.latArmed = '';
  SimState.vertArmed = '';

  targetCtx.setTransform(2, 0, 0, 2, 0, 0);
  targetCtx.fillStyle = '#000';
  targetCtx.fillRect(0, 0, 420, 520);

  const W = 420, H = 520;
  const layout = {
    fmaTop: 0, fmaH: 52,
    spdLeft: 8, spdTop: 60, spdW: 72, spdH: 340,
    adiCX: 210, adiCY: 240, adiR: 140,
    altLeft: 348, altTop: 60, altW: 64, altH: 340,
    vsiLeft: 400, vsiTop: 60, vsiW: 20, vsiH: 340,
    hdgLeft: 80, hdgTop: 414, hdgW: 280, hdgH: 44,
    machLeft: 8, machTop: 414,
    baroLeft: 340, baroTop: 414,
  };

  renderFMA(targetCtx, layout);
  renderSpeedTape(targetCtx, layout);
  renderAltTape(targetCtx, layout);
  renderVSI(targetCtx, layout);
  renderADI(targetCtx, layout);
  renderHeadingTape(targetCtx, layout);
  renderBaroQNH(targetCtx, layout);
  renderMachReadout(targetCtx, layout);
  renderFPSDebug(targetCtx, W, H);
}
