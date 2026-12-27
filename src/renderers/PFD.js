/**
 * PFD.js
 * Master PFD renderer. Called every frame by the game loop.
 * Orchestrates all PFD sub-renderers in the correct draw order.
 *
 * Canvas coordinate origin: top-left (0,0)
 * PFD canvas size: 420 x 520 px
 */

import { SimState } from '../state/SimState.js';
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