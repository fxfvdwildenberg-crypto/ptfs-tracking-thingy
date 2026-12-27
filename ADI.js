/**
 * ADI.js
 * Attitude Director Indicator — the most complex component on the PFD.
 *
 * Draws:
 *   - Clipped circular viewport
 *   - Sky (blue) / ground (brown) split that rotates with bank & pitch
 *   - Pitch ladder with degree markings
 *   - Bank arc and bank pointer
 *   - Fixed aircraft symbol (centre)
 *   - Flight Director bars (when FD engaged)
 *   - Sideslip indicator (beta ball)
 */

import { SimState } from '../state/SimState.js';
import { clamp, deg2rad } from '../utils/MathUtils.js';

// Pixels per degree of pitch (how far the horizon moves vertically)
const PX_PER_DEG = 8.5;

export function renderADI(ctx, l) {
  const { adiCX: cx, adiCY: cy, adiR: R } = l;
  const s = SimState;

  ctx.save();

  // ── 1. Clip everything to the circular ADI viewport ──────────
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.clip();

  // ── 2. Rotate canvas for bank angle ─────────────────────────
  ctx.translate(cx, cy);
  ctx.rotate(deg2rad(-s.bank));
  ctx.translate(-cx, -cy);

  // ── 3. Shift canvas for pitch angle ─────────────────────────
  const pitchOffsetY = s.pitch * PX_PER_DEG;

  // ── 4. Draw sky ──────────────────────────────────────────────
  ctx.fillStyle = '#1a4fa0';
  ctx.fillRect(cx - R - 10, cy - R * 2 - 10 + pitchOffsetY, (R + 10) * 2, R * 2);

  // ── 5. Draw ground ───────────────────────────────────────────
  ctx.fillStyle = '#7a4010';
  ctx.fillRect(cx - R - 10, cy + pitchOffsetY, (R + 10) * 2, R * 2 + 10);

  // ── 6. Sky/ground dividing line ──────────────────────────────
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - R - 10, cy + pitchOffsetY);
  ctx.lineTo(cx + R + 10, cy + pitchOffsetY);
  ctx.stroke();

  // ── 7. Pitch ladder ──────────────────────────────────────────
  drawPitchLadder(ctx, cx, cy, R, pitchOffsetY);

  // ── Reset transforms before drawing bank arc (fixed to circle) ──
  ctx.restore();
  ctx.save();

  // Clip again for bank arc
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.clip();

  // ── 8. Bank arc and tick marks (fixed, not rotating) ────────
  drawBankArc(ctx, cx, cy, R, s.bank);

  // ── 9. Aircraft symbol (always fixed centre) ─────────────────
  drawAircraftSymbol(ctx, cx, cy);

  // ── 10. Flight Director bars ─────────────────────────────────
  if (s.fd1 || s.fd2) {
    drawFlightDirector(ctx, cx, cy, s.fdPitch, s.fdBank);
  }

  ctx.restore();
  ctx.save();

  // ── 11. ADI border ring ──────────────────────────────────────
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 2;
  ctx.stroke();

  // ── 12. Sideslip indicator (beta ball) below the ADI ─────────
  drawSideslip(ctx, cx, cy, R);

  ctx.restore();
}

// ── Pitch ladder ─────────────────────────────────────────────────
function drawPitchLadder(ctx, cx, cy, R, pitchOffsetY) {
  const s = SimState;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(deg2rad(-s.bank));
  ctx.translate(-cx, -cy);

  ctx.strokeStyle = '#fff';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px "Courier New"';
  ctx.textAlign = 'center';

  const degrees = [2.5, 5, 10, 15, 20, 25, 30];

  for (const deg of degrees) {
    for (const sign of [1, -1]) {
      const yPos = cy + pitchOffsetY - (deg * sign * PX_PER_DEG);
      const isMainLine = deg % 10 === 0;
      const halfW = isMainLine ? 52 : deg === 5 ? 36 : 24;

      ctx.lineWidth = isMainLine ? 1.5 : 1;

      // Main horizontal line
      ctx.beginPath();
      ctx.moveTo(cx - halfW, yPos);
      ctx.lineTo(cx + halfW, yPos);
      ctx.stroke();

      // Vertical end ticks (pointing toward horizon)
      const tickH = 8;
      const tickDir = sign > 0 ? 1 : -1; // tick points toward horizon
      ctx.beginPath();
      ctx.moveTo(cx - halfW, yPos);
      ctx.lineTo(cx - halfW, yPos + tickH * tickDir);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + halfW, yPos);
      ctx.lineTo(cx + halfW, yPos + tickH * tickDir);
      ctx.stroke();

      // Degree labels on main lines
      if (isMainLine) {
        ctx.fillText(String(deg), cx - halfW - 18, yPos + 4);
        ctx.fillText(String(deg), cx + halfW + 18, yPos + 4);
      }
    }
  }

  // Zero line extension (thin, through the centre)
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.beginPath();
  ctx.moveTo(cx - R, cy + pitchOffsetY);
  ctx.lineTo(cx + R, cy + pitchOffsetY);
  ctx.stroke();

  ctx.restore();
}

// ── Bank arc ──────────────────────────────────────────────────────
function drawBankArc(ctx, cx, cy, R, bankAngle) {
  const arcR = R - 12;

  // Bank scale tick marks
  const bankMarks = [10, 20, 30, 45, 60];
  ctx.strokeStyle = '#fff';
  ctx.fillStyle = '#fff';
  ctx.lineWidth = 1.5;
  ctx.font = '10px "Courier New"';
  ctx.textAlign = 'center';

  for (const mark of bankMarks) {
    for (const side of [1, -1]) {
      const angle = deg2rad(-90 + mark * side);
      const inner = arcR - (bankMarks.indexOf(mark) < 3 ? 8 : 12);
      ctx.beginPath();
      ctx.moveTo(cx + arcR * Math.cos(angle), cy + arcR * Math.sin(angle));
      ctx.lineTo(cx + inner * Math.cos(angle), cy + inner * Math.sin(angle));
      ctx.stroke();
    }
  }

  // Draw bank arc (thin, top portion of circle)
  ctx.beginPath();
  ctx.arc(cx, cy, arcR, deg2rad(210), deg2rad(330));
  ctx.strokeStyle = '#aaa';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Bank pointer triangle (rotates with bank)
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(deg2rad(-bankAngle));
  ctx.translate(-cx, -cy);

  const tipY = cy - arcR + 4;
  ctx.beginPath();
  ctx.moveTo(cx, tipY - 12);       // tip
  ctx.lineTo(cx - 7, tipY + 2);
  ctx.lineTo(cx + 7, tipY + 2);
  ctx.closePath();
  ctx.fillStyle = '#fff';
  ctx.fill();

  ctx.restore();
}

// ── Aircraft symbol ───────────────────────────────────────────────
function drawAircraftSymbol(ctx, cx, cy) {
  ctx.strokeStyle = '#ffff00';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';

  // Fuselage centre dot
  ctx.fillStyle = '#ffff00';
  ctx.beginPath();
  ctx.arc(cx, cy, 3, 0, Math.PI * 2);
  ctx.fill();

  // Left wing
  ctx.beginPath();
  ctx.moveTo(cx - 8, cy);
  ctx.lineTo(cx - 52, cy);
  ctx.stroke();

  // Left wing bend
  ctx.beginPath();
  ctx.moveTo(cx - 32, cy);
  ctx.lineTo(cx - 32, cy + 10);
  ctx.stroke();

  // Right wing
  ctx.beginPath();
  ctx.moveTo(cx + 8, cy);
  ctx.lineTo(cx + 52, cy);
  ctx.stroke();

  // Right wing bend
  ctx.beginPath();
  ctx.moveTo(cx + 32, cy);
  ctx.lineTo(cx + 32, cy + 10);
  ctx.stroke();
}

// ── Flight Director bars ──────────────────────────────────────────
function drawFlightDirector(ctx, cx, cy, fdPitch, fdBank) {
  const pitchOffset = clamp(fdPitch * PX_PER_DEG, -60, 60);
  const bankOffset  = clamp(fdBank * 2, -60, 60);

  ctx.save();
  ctx.lineWidth = 4;
  ctx.lineCap = 'butt';

  // Horizontal bar (pitch command)
  ctx.strokeStyle = '#00cc00';
  ctx.beginPath();
  ctx.moveTo(cx - 60, cy - pitchOffset);
  ctx.lineTo(cx + 60, cy - pitchOffset);
  ctx.stroke();

  // Vertical bar (bank command)
  ctx.beginPath();
  ctx.moveTo(cx + bankOffset, cy - 40);
  ctx.lineTo(cx + bankOffset, cy + 40);
  ctx.stroke();

  ctx.restore();
}

// ── Sideslip indicator (beta ball) ───────────────────────────────
function drawSideslip(ctx, cx, cy, R) {
  const bY = cy + R + 14;
  const halfW = 30;

  // Outer box
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1;
  ctx.strokeRect(cx - halfW - 5, bY - 8, (halfW + 5) * 2, 16);

  // Reference ticks (centre + ±half width)
  ctx.beginPath();
  ctx.moveTo(cx, bY - 8);
  ctx.lineTo(cx, bY + 8);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Beta ball (simplified: uses bank as proxy for now)
  const beta = SimState.bank * 0.3; // placeholder
  const ballX = clamp(cx + beta, cx - halfW, cx + halfW);
  ctx.beginPath();
  ctx.arc(ballX, bY, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#ffff00';
  ctx.fill();
}