/**
 * SpeedTape.js
 * Draws the vertical IAS tape on the left side of the PFD.
 *
 * Features:
 *   - Scrolling speed tape with 20kt major / 10kt minor marks
 *   - Current IAS readout box
 *   - Vmo barber pole (red/black)
 *   - VLS (lowest selectable) amber line
 *   - Speed trend arrow
 *   - Selected speed bug
 */

import { SimState } from '../state/SimState.js';
import { clamp } from '../utils/MathUtils.js';

const PX_PER_KT = 4.5;   // pixels per knot of tape travel

export function renderSpeedTape(ctx, l) {
  const s = SimState;
  const { spdLeft: x, spdTop: y, spdW: w, spdH: h } = l;

  ctx.save();

  // ── Tape background ──────────────────────────────────────────
  ctx.fillStyle = '#111827';
  ctx.fillRect(x, y, w, h);

  // ── Clip to tape area ────────────────────────────────────────
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const cy = y + h / 2;   // vertical centre = current speed line

  // ── Draw tick marks and labels ───────────────────────────────
  ctx.strokeStyle = '#fff';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px "Courier New"';
  ctx.textAlign = 'right';
  ctx.lineWidth = 1.5;

  // Range of speeds to draw
  const ias = s.ias;
  const visRange = h / PX_PER_KT;
  const minSpd = Math.max(0,   Math.floor(ias - visRange / 2));
  const maxSpd = Math.min(400, Math.ceil(ias + visRange / 2));

  for (let spd = minSpd; spd <= maxSpd; spd++) {
    const yPos = cy - (spd - ias) * PX_PER_KT;
    if (yPos < y || yPos > y + h) continue;

    if (spd % 20 === 0) {
      // Major tick + label
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + w - 1, yPos);
      ctx.lineTo(x + w - 14, yPos);
      ctx.stroke();
      ctx.fillText(String(spd), x + w - 16, yPos + 5);
    } else if (spd % 10 === 0) {
      // Minor tick
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + w - 1, yPos);
      ctx.lineTo(x + w - 9, yPos);
      ctx.stroke();
    }
  }

  // ── Vmo barber pole (red/black stripes above Vmo) ─────────────
  const vmoY = cy - (s.perf.Vmo - ias) * PX_PER_KT;
  if (vmoY < y + h) {
    const stripeH = 8;
    const top = Math.max(y, vmoY - 200);
    for (let sy = top; sy < vmoY; sy += stripeH * 2) {
      ctx.fillStyle = '#cc0000';
      ctx.fillRect(x, sy, w - 12, stripeH);
    }
  }

  // ── VLS (amber line) ──────────────────────────────────────────
  const vlsY = cy - (getVls() - ias) * PX_PER_KT;
  if (vlsY >= y && vlsY <= y + h) {
    ctx.strokeStyle = '#ffaa00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, vlsY);
    ctx.lineTo(x + w - 12, vlsY);
    ctx.stroke();
  }

  // ── Alpha floor (red line) ────────────────────────────────────
  const alphaY = cy - (s.perf.Valpha - ias) * PX_PER_KT;
  if (alphaY >= y && alphaY <= y + h) {
    ctx.strokeStyle = '#ff0000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, alphaY);
    ctx.lineTo(x + w - 12, alphaY);
    ctx.stroke();
  }

  // ── Speed trend arrow ─────────────────────────────────────────
  const trendKt = s.vs / 600; // simplified 10s trend
  if (Math.abs(trendKt) > 2) {
    const trendPx = -trendKt * PX_PER_KT;
    ctx.strokeStyle = '#00ffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + w - 4, cy);
    ctx.lineTo(x + w - 4, cy + trendPx);
    ctx.stroke();
    // Arrow head
    const dir = trendKt > 0 ? -1 : 1;
    ctx.beginPath();
    ctx.moveTo(x + w - 4, cy + trendPx);
    ctx.lineTo(x + w - 8, cy + trendPx + dir * 8);
    ctx.lineTo(x + w,     cy + trendPx + dir * 8);
    ctx.closePath();
    ctx.fillStyle = '#00ffff';
    ctx.fill();
  }

  ctx.restore();
  ctx.save();

  // ── Current IAS readout box (over the tape) ───────────────────
  const boxH = 28;
  const boxW = w;
  const boxY = y + h / 2 - boxH / 2;

  ctx.fillStyle = '#000';
  ctx.fillRect(x, boxY, boxW, boxH);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, boxY, boxW, boxH);

  ctx.font = 'bold 18px "Courier New"';
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(Math.round(s.ias), x + boxW / 2, boxY + boxH - 6);

  // ── Selected speed bug ────────────────────────────────────────
  // (placeholder — will be connected to MCDU target speed later)

  ctx.restore();
}

function getVls() {
  const s = SimState;
  const flapsVls = [s.perf.VlsClean, s.perf.Vls1F, s.perf.Vls1F,
                    s.perf.VlsConf3, s.perf.VlsFull];
  return flapsVls[Math.min(s.flaps, 4)];
}