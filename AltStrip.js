/**
 * AltStrip.js
 * The thin altitude strip to the right of the map canvas.
 * Shows a vertical scale with a moving aircraft icon at current altitude.
 */

import { SimState } from '../state/SimState.js';
import { clamp } from '../utils/MathUtils.js';

let canvas, ctx;

export function initAltStrip() {
  canvas = document.getElementById('alt-canvas');
  sizeAltCanvas();
  ctx = canvas.getContext('2d');
  window.addEventListener('resize', () => { sizeAltCanvas(); ctx = canvas.getContext('2d'); });
}

function sizeAltCanvas() {
  canvas = document.getElementById('alt-canvas');
  const parent = canvas.parentElement;
  const h = parent.clientHeight - 30;
  canvas.height = h > 0 ? h : 400;
}

export function renderAltStrip() {
  if (!ctx) return;
  const W = canvas.width;   // 64
  const H = canvas.height;
  const s = SimState;

  ctx.fillStyle = '#060d06';
  ctx.fillRect(0, 0, W, H);

  // Scale: 0 at bottom, maxAlt at top
  const maxDisplay = 45000; // feet
  const margin = 20;
  const usableH = H - margin * 2;

  // ── Scale tick marks ─────────────────────────────────────────
  ctx.strokeStyle = '#336633';
  ctx.fillStyle = '#449944';
  ctx.font = '8px "Courier New"';
  ctx.textAlign = 'left';
  ctx.lineWidth = 1;

  const altSteps = [0, 5000, 10000, 15000, 20000, 25000, 30000, 35000, 40000];
  for (const a of altSteps) {
    const yPos = margin + usableH - (a / maxDisplay) * usableH;
    ctx.beginPath();
    ctx.moveTo(W - 16, yPos);
    ctx.lineTo(W - 6,  yPos);
    ctx.stroke();
    ctx.fillText(a === 0 ? 'GND' : `${a/1000}k`, 2, yPos + 3);
  }

  // ── Selected altitude marker (cyan dashed line) ───────────────
  const selY = margin + usableH - (clamp(s.targetAlt, 0, maxDisplay) / maxDisplay) * usableH;
  ctx.strokeStyle = '#00ccff';
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(0, selY);
  ctx.lineTo(W, selY);
  ctx.stroke();
  ctx.setLineDash([]);

  // ── Aircraft position marker ──────────────────────────────────
  const acY = margin + usableH - (clamp(s.altitude, 0, maxDisplay) / maxDisplay) * usableH;

  // Vertical track line
  ctx.strokeStyle = '#224422';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2, margin + usableH);
  ctx.lineTo(W / 2, acY);
  ctx.stroke();

  // Aircraft icon (small triangle)
  ctx.fillStyle = '#00ff88';
  ctx.beginPath();
  ctx.moveTo(W / 2 - 8, acY + 5);
  ctx.lineTo(W / 2 + 8, acY + 5);
  ctx.lineTo(W / 2,     acY - 5);
  ctx.closePath();
  ctx.fill();

  // Current altitude label
  ctx.font = 'bold 9px "Courier New"';
  ctx.fillStyle = '#00ff88';
  ctx.textAlign = 'center';
  const altLabel = s.altitude >= 1000
    ? `${(s.altitude / 1000).toFixed(1)}k`
    : `${Math.round(s.altitude)}`;
  ctx.fillText(altLabel, W / 2, acY - 8);

  // ── FL label at top ───────────────────────────────────────────
  ctx.font = '9px "Courier New"';
  ctx.fillStyle = '#336633';
  ctx.textAlign = 'center';
  const fl = Math.round(s.altitude / 100);
  ctx.fillText(`FL${String(fl).padStart(3,'0')}`, W / 2, H - 4);
}