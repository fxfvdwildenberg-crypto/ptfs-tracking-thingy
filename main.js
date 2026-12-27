/**
 * main.js
 * Entry point for the A320 Simulator.
 *
 * Initialisation order:
 *   1. Wait for DOMContentLoaded
 *   2. Wait one rAF so the browser finishes flex layout (canvas sizing)
 *   3. Init all renderers, inputs, state
 *   4. Start the game loop
 */

import { SimState }            from './src/state/SimState.js';
import { startLoop }           from './src/core/GameLoop.js';
import { initPFD }             from './src/renderers/PFD.js';
import { initMap, WORLD }      from './src/renderers/MapView.js';
import { initAltStrip }        from './src/renderers/AltStrip.js';
import { initKeyboard }        from './src/input/KeyboardInput.js';
import { initAutopilotPanel }  from './src/input/AutopilotPanel.js';
import { MAP_PX_PER_KT_SECOND } from './src/core/MapScale.js';

window.addEventListener('DOMContentLoaded', () => {
  // Wait one animation frame so the browser finishes flex/CSS layout.
  // Without this, canvas.clientWidth/Height are 0 at DOMContentLoaded.
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      init();
    });
  });
});

function init() {
  // 1. Initialise all canvas renderers before placing the aircraft.
  initPFD();
  initMap();       // sets WORLD.airportX / airportY from real canvas size
  initAltStrip();

  // 2. Initialise input handlers
  initKeyboard();
  initAutopilotPanel();

  // 3. Start lined up on runway 09.
  lineUpRunway09();

  // 4. Seed AI traffic
  seedTraffic();

  // 5. Issue takeoff clearance.
  setTimeout(() => issueATC('OAL304, runway 09 cleared for takeoff.'), 1000);

  // 6. Start the 60fps game loop
  startLoop();

  console.log('[A320 SIM] Initialised.');
  console.log(`[A320 SIM] Airport at (${Math.round(WORLD.airportX)}, ${Math.round(WORLD.airportY)})`);
  console.log(`[A320 SIM] Aircraft at (${Math.round(SimState.position.x)}, ${Math.round(SimState.position.y)})`);
}

// ── Place aircraft at the gate ───────────────────────────────────
function lineUpRunway09() {
  const s = SimState;

  s.position.x = WORLD.rwy09StartX;
  s.position.y = WORLD.runwayY;

  s.altitude     = 0;
  s.ias          = 0;
  s.tas          = 0;
  s.mach         = 0;
  s.vs           = 0;
  s.heading      = 90;
  s.track        = 90;
  s.targetHdg    = 90;
  s.targetAlt    = 15000;
  s.targetVS     = 0;
  s.targetVSCmd  = 0;
  s.thrust       = 0;
  s.targetThrust = 0;
  s.gear         = 'DOWN';
  s.flaps        = 0;
  s.phase        = 'TAKEOFF';
  s._targetBank  = 0;

  s.fd1          = true;
  s.fd2          = false;
  s.ap1          = false;
  s.athr         = false;

  s.latMode      = 'HDG';
  s.vertMode     = 'OP CLB';
  s.thrMode      = 'MAN TOGA';
  s.vertArmed    = 'ALT';
}

// ── Seed AI traffic ──────────────────────────────────────────────
function seedTraffic() {
  const ax = WORLD.airportX;
  const ay = WORLD.runwayY;

  SimState.tcas.traffic = [
    { id: 'EZY201', x: ax - 170, y: ay + 180, alt: 12000, vs: -500, heading: 180, speed: 220, alert: null },
    { id: 'RYR44',  x: ax + 220, y: ay + 120, alt: 11500, vs: 0,    heading: 270, speed: 210, alert: 'TA' },
    { id: 'BAW7',   x: ax - 260, y: ay + 260, alt: 35000, vs: 0,    heading: 90,  speed: 250, alert: null },
  ];

  setInterval(moveTraffic, 1000);
}

function moveTraffic() {
  for (const ac of SimState.tcas.traffic) {
    const angle = (ac.heading - 90) * Math.PI / 180;
    const pxPerSec = (ac.speed || 220) * MAP_PX_PER_KT_SECOND;
    ac.x += Math.cos(angle) * pxPerSec;
    ac.y += Math.sin(angle) * pxPerSec;
    ac.alt += ac.vs / 60;

    const dx = ac.x - SimState.position.x;
    const dy = ac.y - SimState.position.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const altSep = Math.abs(ac.alt - SimState.altitude);

    if (dist < 80 && altSep < 1000)        ac.alert = 'RA';
    else if (dist < 150 && altSep < 2000)  ac.alert = 'TA';
    else                                    ac.alert = null;
  }
}

// ── ATC helper ───────────────────────────────────────────────────
function issueATC(msg) {
  SimState.atc.log.push({ time: SimState.sim.time, msg });
  const el = document.getElementById('atc-log');
  if (el) el.textContent = 'ATC: ' + msg;
  if (SimState.atc.log.length > 20) SimState.atc.log.shift();
}

window.issueATC = issueATC;
