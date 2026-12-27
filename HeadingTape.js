/**
 * HeadingTape.js
 * Horizontal heading / compass tape at the bottom of the PFD.
 *
 * Features:
 *   - Scrolling compass tape (10° minor, 30°/compass points major)
 *   - Current heading readout box
 *   - Selected heading bug (cyan)
 *   - Track indicator (green diamond)
 */

import { SimState } from '../state/SimState.js';
import { normalizeHeading, clamp } from '../utils/MathUtils.js';

const PX_PER_DEG = 5.5;  // pixels per degree

const COMPASS_LABELS = {
  0: 'N', 90: 'E', 180: 'S', 270: 'W',
  45: 'NE', 135: 'SE', 225: 'SW', 315: 'NW',
};

export function renderHeadingTape(ctx, l) {
  const s = SimState;
  const { hdgLeft: x, hdgTop: y, hdgW: w, hdgH: h } = l;

  ctx.save();

  // ── Background ───────────────────────────────────────────────
  ctx.fillStyle = '#111827';
  ctx.fillRect(x, y, w, h);

  // ── Clip ─────────────────────────────────────────────────────
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const cx = x + w / 2;
  const hdg = s.heading;
  const visRange = w / PX_PER_DEG;

  ctx.strokeStyle = '#fff';
  ctx.fillStyle = '#fff';

  for (let offset = -Math.ceil(visRange / 2) - 1; offset <= Math.ceil(visRange / 2) + 1; offset++) {
    const deg = normalizeHeading(Math.round(hdg) + offset);
    const xPos = cx + offset * PX_PER_DEG;
    if (xPos < x || xPos > x + w) continue;

    if (deg % 10 === 0) {
      // Major tick
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(xPos, y + 1);
      ctx.lineTo(xPos, y + 12);
      ctx.stroke();

      // Compass point labels
      if (COMPASS_LABELS[deg]) {
        ctx.font = 'bold 11px "Courier New"';
        ctx.textAlign = 'center';
        ctx.fillText(COMPASS_LABELS[deg], xPos, y + 26);
      } else if (deg % 30 === 0) {
        ctx.font = '10px "Courier New"';
        ctx.textAlign = 'center';
        ctx.fillText(String(deg / 10).padStart(2,'0'), xPos, y + 26);
      }
    } else if (deg % 5 === 0) {
      // Minor tick
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(xPos, y + 1);
      ctx.lineTo(xPos, y + 7);
      ctx.stroke();
    }
  }

  // ── Selected heading bug ──────────────────────────────────────
  const hdgDiff = angleDiff(hdg, s.targetHdg);
  const bugX = cx + hdgDiff * PX_PER_DEG;
  if (bugX >= x && bugX <= x + w) {
    ctx.strokeStyle = '#00ffff';
    ctx.lineWidth = 2;
    // Triangle pointing down
    ctx.beginPath();
    ctx.moveTo(bugX - 8, y + 1);
    ctx.lineTo(bugX + 8, y + 1);
    ctx.lineTo(bugX,     y + 12);
    ctx.closePath();
    ctx.stroke();
  }

  // ── Track (green diamond) ─────────────────────────────────────
  const trackDiff = angleDiff(hdg, s.track);
  const trackX = cx + trackDiff * PX_PER_DEG;
  if (trackX >= x && trackX <= x + w) {
    ctx.fillStyle = '#00cc00';
    ctx.beginPath();
    ctx.moveTo(trackX,      y + 4);
    ctx.lineTo(trackX + 5,  y + 10);
    ctx.lineTo(trackX,      y + 16);
    ctx.lineTo(trackX - 5,  y + 10);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
  ctx.save();

  // ── Current heading digital readout ───────────────────────────
  const boxW = 52;
  const boxH = 22;
  const boxX = cx - boxW / 2;

  ctx.fillStyle = '#000';
  ctx.fillRect(boxX, y - 1, boxW, boxH);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(boxX, y - 1, boxW, boxH);

  ctx.font = 'bold 15px "Courier New"';
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(
    String(Math.round(normalizeHeading(hdg))).padStart(3, '0'),
    cx,
    y + boxH - 6
  );

  ctx.restore();
}

// Shortest angular difference (signed -180..+180)
function angleDiff(from, to) {
  let d = (to - from + 360) % 360;
  if (d > 180) d -= 360;
  return d;
}