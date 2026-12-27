/**
 * VSI.js
 * Vertical Speed Indicator — thin strip to the right of the altitude tape.
 * Shows a needle and digital V/S readout.
 */

import { SimState } from '../state/SimState.js';
import { clamp } from '../utils/MathUtils.js';

export function renderVSI(ctx, l) {
  const s = SimState;
  const x = l.altLeft + l.altW + 2;
  const y = l.altTop;
  const w = 18;
  const h = l.altH;

  ctx.save();

  ctx.fillStyle = '#0a0a12';
  ctx.fillRect(x, y, w, h);

  // Scale marks: 0, 500, 1000, 2000, 4000, 6000 fpm
  const vsMarks = [0, 500, 1000, 2000, 4000, 6000];
  const cy = y + h / 2;
  const maxVS = 6000;

  ctx.strokeStyle = '#888';
  ctx.fillStyle = '#888';
  ctx.font = '8px "Courier New"';
  ctx.textAlign = 'left';
  ctx.lineWidth = 1;

  for (const vs of vsMarks) {
    const fraction = vs / maxVS;
    // Up and down
    for (const sign of [1, -1]) {
      const yPos = cy - sign * fraction * (h / 2 - 10);
      ctx.beginPath();
      ctx.moveTo(x, yPos);
      ctx.lineTo(x + 6, yPos);
      ctx.stroke();
      if (vs > 0 && vs <= 2000) {
        ctx.fillText(vs === 1000 ? '1' : vs === 2000 ? '2' : '', x + 8, yPos + 3);
      }
    }
  }

  // Needle
  const vs = clamp(s.vs, -maxVS, maxVS);
  const fraction = vs / maxVS;
  const needleY = cy - fraction * (h / 2 - 10);

  ctx.strokeStyle = '#00ff88';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, cy);
  ctx.lineTo(x + w / 2, needleY);
  ctx.stroke();

  // Needle tip
  ctx.fillStyle = '#00ff88';
  ctx.beginPath();
  ctx.arc(x + w / 2, needleY, 3, 0, Math.PI * 2);
  ctx.fill();

  // Digital V/S readout (shown only when V/S ≠ 0 significantly)
  if (Math.abs(s.vs) > 50) {
    ctx.font = 'bold 10px "Courier New"';
    ctx.fillStyle = '#00ff88';
    ctx.textAlign = 'center';
    const sign = s.vs >= 0 ? '+' : '';
    ctx.fillText(sign + Math.round(s.vs / 50) * 50, x + w / 2, s.vs > 0 ? y + 12 : y + h - 4);
  }

  ctx.restore();
}