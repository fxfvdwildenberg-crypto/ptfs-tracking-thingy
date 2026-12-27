/**
 * AltTape.js
 * Vertical altitude tape — right side of PFD ADI.
 *
 * Features:
 *   - Scrolling altitude tape (100ft minor, 500ft major marks)
 *   - Current altitude readout box (5-digit)
 *   - Selected altitude bug
 *   - Metric alt display (optional, below readout)
 */

import { SimState } from './SimState.js';
import { clamp } from './MathUtils.js';

const PX_PER_FT = 0.045;  // pixels per foot

export function renderAltTape(ctx, l) {
  const s = SimState;
  const { altLeft: x, altTop: y, altW: w, altH: h } = l;

  ctx.save();

  // ── Tape background ──────────────────────────────────────────
  ctx.fillStyle = '#111827';
  ctx.fillRect(x, y, w, h);

  // ── Clip ─────────────────────────────────────────────────────
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const cy = y + h / 2;
  const alt = s.altitude;
  const visFt = h / PX_PER_FT;

  ctx.strokeStyle = '#fff';
  ctx.fillStyle = '#fff';
  ctx.lineWidth = 1.5;
  ctx.font = '11px "Courier New"';
  ctx.textAlign = 'left';

  const minAlt = Math.max(0,     Math.floor((alt - visFt / 2) / 100) * 100);
  const maxAlt = Math.min(50000, Math.ceil((alt  + visFt / 2) / 100) * 100);

  for (let a = minAlt; a <= maxAlt; a += 100) {
    const yPos = cy + (alt - a) * PX_PER_FT;
    if (yPos < y || yPos > y + h) continue;

    if (a % 500 === 0) {
      // Major tick + label
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, yPos);
      ctx.lineTo(x + 14, yPos);
      ctx.stroke();
      ctx.fillText(formatAltLabel(a), x + 16, yPos + 4);
    } else {
      // Minor tick
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, yPos);
      ctx.lineTo(x + 8, yPos);
      ctx.stroke();
    }
  }

  // ── Selected altitude bug ─────────────────────────────────────
  if (Number.isFinite(s.targetAlt)) {
    const selAltY = cy + (alt - s.targetAlt) * PX_PER_FT;
    if (selAltY >= y && selAltY <= y + h) {
      ctx.strokeStyle = '#00ffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, selAltY);
      ctx.lineTo(x + w, selAltY);
      ctx.stroke();

      ctx.fillStyle = '#00ffff';
      ctx.beginPath();
      ctx.moveTo(x, selAltY - 6);
      ctx.lineTo(x + 10, selAltY);
      ctx.lineTo(x, selAltY + 6);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();
  ctx.save();

  // ── Current altitude readout box ──────────────────────────────
  const boxH = 28;
  const boxY = y + h / 2 - boxH / 2;

  ctx.fillStyle = '#000';
  ctx.fillRect(x, boxY, w, boxH);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, boxY, w, boxH);

  // 5-digit altitude: last two digits scroll rapidly
  const altRounded = Math.round(alt / 20) * 20;
  const altStr = String(Math.abs(altRounded)).padStart(5, '0');

  ctx.font = 'bold 15px "Courier New"';
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(altStr, x + w / 2, boxY + boxH - 6);

  // ── Selected altitude digital readout (above tape) ────────────
  if (Number.isFinite(s.targetAlt)) {
    ctx.font = 'bold 13px "Courier New"';
    ctx.fillStyle = '#00ffff';
    ctx.textAlign = 'center';
    ctx.fillText(String(s.targetAlt), x + w / 2, y - 8);
  }

  ctx.restore();
}

// Format altitude label: e.g. 10000 → "100", 500 → "5"
function formatAltLabel(alt) {
  if (alt === 0) return '0';
  if (alt >= 1000) return (alt / 100).toFixed(0);
  return String(alt / 100);
}