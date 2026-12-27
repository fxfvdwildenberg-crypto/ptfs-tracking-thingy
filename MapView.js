/**
 * MapView.js
 * Fixed-world top-down radar map.
 * The airport is fixed near the top of the display and the aircraft moves
 * across it as a radar blip.
 */

import { SimState } from '../state/SimState.js';
import { deg2rad } from '../utils/MathUtils.js';

let canvas, ctx;

export const WORLD = {
  airportX: 0,
  airportY: 0,
  runwayY: 0,
  runwayHalfLength: 95,
  rwy09StartX: 0,
  rwy27StartX: 0,
  zoom: 1,
};

export function initMap() {
  canvas = document.getElementById('map-canvas');
  sizeCanvas();
  ctx = canvas.getContext('2d');
  window.addEventListener('resize', () => {
    sizeCanvas();
    ctx = canvas.getContext('2d');
  });
  canvas.addEventListener('wheel', onMapWheel, { passive: false });
}

export function adjustMapZoom(delta) {
  WORLD.zoom = clampZoom(WORLD.zoom + delta);
}

export function resetMapZoom() {
  WORLD.zoom = 1;
}

function sizeCanvas() {
  canvas = document.getElementById('map-canvas');
  const parent = canvas.parentElement;
  const oldAirportX = WORLD.airportX;
  const oldRunwayY = WORLD.runwayY;

  const w = parent.clientWidth - 2;
  const h = parent.clientHeight - 30;
  canvas.width = w > 0 ? w : 600;
  canvas.height = h > 0 ? h : 400;

  WORLD.airportX = canvas.width * 0.5;
  WORLD.runwayY = canvas.height * 0.22;
  WORLD.airportY = WORLD.runwayY;
  WORLD.runwayHalfLength = Math.min(150, Math.max(90, canvas.width * 0.18));
  WORLD.rwy09StartX = WORLD.airportX - WORLD.runwayHalfLength + 14;
  WORLD.rwy27StartX = WORLD.airportX + WORLD.runwayHalfLength - 14;

  if (oldAirportX || oldRunwayY) {
    const dx = WORLD.airportX - oldAirportX;
    const dy = WORLD.runwayY - oldRunwayY;
    SimState.position.x += dx;
    SimState.position.y += dy;
    for (const ac of SimState.tcas.traffic) {
      ac.x += dx;
      ac.y += dy;
    }
  }
}

export function renderMap() {
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;

  ctx.fillStyle = '#060d06';
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  applyZoomTransform(ctx);
  drawGrid(ctx, W, H);
  drawRangeRings(ctx, WORLD.airportX, WORLD.runwayY);
  drawAirport(ctx, WORLD.airportX, WORLD.runwayY);

  for (const ac of SimState.tcas.traffic) {
    drawTraffic(ctx, ac);
  }

  const s = SimState;
  drawOwnShip(ctx, s.position.x, s.position.y, s.heading);
  drawHeadingVector(ctx, s.position.x, s.position.y, s.heading, s.ias);
  ctx.restore();

  drawDataOverlay(ctx);
}

function onMapWheel(e) {
  e.preventDefault();
  adjustMapZoom(e.deltaY < 0 ? 0.1 : -0.1);
}

function applyZoomTransform(ctx) {
  ctx.translate(WORLD.airportX, WORLD.runwayY);
  ctx.scale(WORLD.zoom, WORLD.zoom);
  ctx.translate(-WORLD.airportX, -WORLD.runwayY);
}

function clampZoom(value) {
  return Math.max(0.5, Math.min(3, value));
}

function drawGrid(ctx, W, H) {
  ctx.strokeStyle = 'rgba(0,80,0,0.12)';
  ctx.lineWidth = 0.5;
  const sp = 50;
  for (let x = 0; x < W; x += sp) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y < H; y += sp) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
}

function drawRangeRings(ctx, ax, ay) {
  const rings = [
    { r: 60, label: '5nm' },
    { r: 120, label: '10nm' },
    { r: 200, label: '20nm' },
    { r: 300, label: '30nm' },
  ];

  ctx.setLineDash([3, 5]);
  ctx.lineWidth = 0.5;
  for (const { r, label } of rings) {
    ctx.strokeStyle = 'rgba(0,150,80,0.2)';
    ctx.beginPath();
    ctx.arc(ax, ay, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,180,80,0.35)';
    ctx.font = '9px "Courier New"';
    ctx.textAlign = 'left';
    ctx.fillText(label, ax + r + 3, ay + 3);
  }
  ctx.setLineDash([]);
}

function drawAirport(ctx, ax, ay) {
  const half = WORLD.runwayHalfLength;
  const left = ax - half;
  const right = ax + half;

  drawApproachPath(ctx, left, ay, 270);
  drawApproachPath(ctx, right, ay, 90);

  // Runway 09/27 as a single radar-map line.
  ctx.strokeStyle = '#a7b0b8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(left, ay);
  ctx.lineTo(right, ay);
  ctx.stroke();

  ctx.strokeStyle = '#d8dde2';
  ctx.lineWidth = 1;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(left + 12, ay);
  ctx.lineTo(right - 12, ay);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = '#e8edf2';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(left + 14, ay - 9);
  ctx.lineTo(left + 14, ay + 9);
  ctx.moveTo(right - 14, ay - 9);
  ctx.lineTo(right - 14, ay + 9);
  ctx.stroke();

  ctx.font = 'bold 10px "Courier New"';
  ctx.fillStyle = '#cfd6dd';
  ctx.textAlign = 'center';
  ctx.fillText('27', left - 18, ay + 4);
  ctx.fillText('09', right + 18, ay + 4);

  ctx.font = '10px "Courier New"';
  ctx.fillStyle = 'rgba(100,180,100,0.5)';
  ctx.fillText('LGTS  RWY 09/27', ax, ay - 18);
}

function drawApproachPath(ctx, thresholdX, runwayY, inboundHeading) {
  const direction = inboundHeading === 90 ? -1 : 1;
  const finalStartX = thresholdX + direction * 320;

  ctx.strokeStyle = 'rgba(0,255,136,0.35)';
  ctx.lineWidth = 1;
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(finalStartX, runwayY);
  ctx.lineTo(thresholdX, runwayY);
  ctx.stroke();
  ctx.setLineDash([]);

  for (let i = 1; i <= 4; i++) {
    const x = thresholdX + direction * i * 60;
    ctx.strokeStyle = 'rgba(0,255,136,0.25)';
    ctx.beginPath();
    ctx.moveTo(x, runwayY - 8);
    ctx.lineTo(x, runwayY + 8);
    ctx.stroke();
  }
}

function drawOwnShip(ctx, x, y, heading) {
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = '#00eeff';
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(0,238,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.stroke();

  ctx.rotate(deg2rad(heading - 90));
  ctx.strokeStyle = '#00eeff';
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(0, -6);
  ctx.stroke();

  ctx.restore();
}

function drawHeadingVector(ctx, x, y, heading, ias) {
  if (ias < 5) return;
  const len = Math.min(ias * 0.25, 100);
  const angle = deg2rad(heading - 90);
  ctx.strokeStyle = 'rgba(0,238,255,0.45)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawTraffic(ctx, ac) {
  ctx.save();
  ctx.translate(ac.x, ac.y);
  const isRA = ac.alert === 'RA';
  const isTA = ac.alert === 'TA';

  if (isRA) {
    ctx.fillStyle = '#ff3300';
    ctx.fillRect(-7, -7, 14, 14);
  } else if (isTA) {
    ctx.fillStyle = '#ffaa00';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#00ff88';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(6, 0);
    ctx.lineTo(0, 8);
    ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.stroke();
  }

  const altDiff = ac.alt - SimState.altitude;
  ctx.font = '9px "Courier New"';
  ctx.fillStyle = isRA ? '#ff3300' : isTA ? '#ffaa00' : '#00ff88';
  ctx.textAlign = 'left';
  ctx.fillText(ac.id + ' ' + (altDiff >= 0 ? '+' : '') + Math.round(altDiff / 100), 10, -4);
  ctx.restore();
}

function drawDataOverlay(ctx) {
  const s = SimState;
  ctx.font = '11px "Courier New"';
  ctx.fillStyle = 'rgba(0,220,180,0.65)';
  ctx.textAlign = 'left';
  [
    `PHASE ${s.phase}`,
    `HDG  ${String(Math.round(s.heading)).padStart(3, '0')} deg`,
    `IAS  ${Math.round(s.ias)} kt`,
    `ALT  ${Math.round(s.altitude).toLocaleString()} ft`,
    `V/S  ${s.vs >= 0 ? '+' : ''}${Math.round(s.vs)} fpm`,
    `FLAP ${s.flaps}   GEAR ${s.gear}`,
    `THR  ${Math.round(s.thrust)}%`,
    `ZOOM ${WORLD.zoom.toFixed(1)}x`,
  ].forEach((line, i) => ctx.fillText(line, 10, 18 + i * 16));
}
