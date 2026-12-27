/**
 * FMA.js
 * Flight Mode Annunciator — the three-column strip at the top of the PFD.
 *
 * Column layout (left to right):
 *   Col 1: Thrust mode (A/THR status, thrust limit)
 *   Col 2: Lateral mode (HDG, NAV, LOC, LAND)
 *   Col 3: Vertical mode (OP CLB, OP DES, ALT, V/S, GS, FLARE)
 *   Right: AP/FD/A-THR engagement status
 *
 * Colors (per A320 documentation):
 *   Green  = active (engaged, capturing)
 *   White  = armed
 *   Blue   = selected / reference
 *   Magenta = managed target
 *   Amber  = warning / degraded
 */

import { SimState } from '../state/SimState.js';
import { fmtHdg, fmtAlt, fmtVS } from '../utils/MathUtils.js';

export function renderFMA(ctx, l) {
  const s = SimState;
  const W = 420;
  const { fmaTop: y, fmaH: h } = l;

  ctx.save();

  // ── FMA background ────────────────────────────────────────────
  ctx.fillStyle = '#0a0a12';
  ctx.fillRect(0, y, W, h);

  // ── Column dividers ───────────────────────────────────────────
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 1;
  const cols = [0, 100, 220, 340, W];
  for (let i = 1; i < cols.length - 1; i++) {
    ctx.beginPath();
    ctx.moveTo(cols[i], y + 4);
    ctx.lineTo(cols[i], y + h - 4);
    ctx.stroke();
  }

  // ── Bottom border ─────────────────────────────────────────────
  ctx.strokeStyle = '#444';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, y + h);
  ctx.lineTo(W, y + h);
  ctx.stroke();

  // ── Col 1: Thrust mode ────────────────────────────────────────
  drawFMAText(ctx, s.thrMode, 50, y + 18, 'green', 'bold 12px "Courier New"');

  let thrSubtext = '';
  if (s.athr) thrSubtext = 'A/THR';
  drawFMAText(ctx, thrSubtext, 50, y + 35, 'white', '11px "Courier New"');

  // ── Col 2: Lateral mode ───────────────────────────────────────
  drawFMAText(ctx, s.latMode, 160, y + 18, 'green', 'bold 12px "Courier New"');
  if (s.latArmed) {
    drawFMAText(ctx, s.latArmed, 160, y + 35, 'white', '11px "Courier New"');
  }

  // ── Col 3: Vertical mode ──────────────────────────────────────
  drawFMAText(ctx, s.vertMode, 280, y + 18, 'green', 'bold 12px "Courier New"');
  if (s.vertArmed) {
    drawFMAText(ctx, s.vertArmed, 280, y + 35, 'white', '11px "Courier New"');
  }

  // ── Right panel: AP/FD/A-THR status ──────────────────────────
  const apColor = (s.ap1 || s.ap2) ? '#00ff88' : '#445';
  const fdColor = (s.fd1 || s.fd2) ? '#00ff88' : '#445';
  const athrColor = s.athr ? '#00ff88' : '#445';

  ctx.font = 'bold 11px "Courier New"';
  ctx.textAlign = 'left';

  ctx.fillStyle = apColor;
  ctx.fillText(s.ap1 ? 'AP1' : s.ap2 ? 'AP2' : 'AP-', 348, y + 16);

  ctx.fillStyle = fdColor;
  ctx.fillText(s.fd1 ? '1 FD 2' : 'FD', 348, y + 30);

  ctx.fillStyle = athrColor;
  ctx.fillText(s.athr ? 'A/THR' : 'MAN', 348, y + 44);

  // ── BARO reference ────────────────────────────────────────────
  ctx.font = '10px "Courier New"';
  ctx.fillStyle = '#7799aa';
  ctx.textAlign = 'right';
  ctx.fillText(`BARO ${s.qnh}`, W - 4, y + 14);

  ctx.restore();
}

function drawFMAText(ctx, text, x, y, color, font) {
  if (!text) return;
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color === 'green' ? '#00ff88'
                : color === 'white' ? '#ffffff'
                : color === 'blue'  ? '#00aaff'
                : color === 'amber' ? '#ffaa00'
                : color === 'magenta' ? '#ff44ff'
                : color;
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
  ctx.restore();
}