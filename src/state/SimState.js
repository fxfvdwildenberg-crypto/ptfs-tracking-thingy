/**
 * SimState.js
 * The single source of truth for the entire simulator.
 * Every module reads from and writes to this object.
 * Think of it as the aircraft's data bus (AFDX in the real A320).
 */

export const SimState = {

  // ── Flight dynamics ──────────────────────────────────────────
  position: {
    x: 400,         // pixels on map canvas (updated each frame)
    y: 300,
  },

  altitude:     0,          // feet
  targetAlt:    10000,      // feet  (AP selected)

  ias:          0,          // knots indicated airspeed
  tas:          0,          // knots true airspeed
  mach:         0.0,

  vs:           0,          // fpm  vertical speed (actual)
  targetVS:     0,          // fpm  (AP commanded)

  heading:      270,        // degrees magnetic (actual)
  targetHdg:    270,        // degrees (AP selected)
  track:        270,        // degrees (actual ground track)

  pitch:        0,          // degrees nose up positive
  bank:         0,          // degrees right positive

  thrust:       0,          // 0–100 %N1 equivalent
  targetThrust: 0,

  // ── Aircraft configuration ───────────────────────────────────
  flaps:        0,          // 0 1 2 3 FULL
  gear:         'DOWN',     // 'UP' | 'DOWN' | 'TRANSIT'
  gearTransitTimer: 0,

  spoilers:     false,
  autoBrake:    'MAX',      // 'OFF' | 'LO' | 'MED' | 'MAX'

  // ── Phase of flight ──────────────────────────────────────────
  // TAKEOFF -> CLIMB -> CRUISE -> DESCENT -> APPROACH -> LANDING -> LANDED
  phase:        'TAKEOFF',

  // ── Autopilot & FD ───────────────────────────────────────────
  ap1:          false,      // AP1 engaged
  ap2:          false,
  athr:         false,      // Auto-thrust engaged
  fd1:          true,       // Flight Director 1 visible
  fd2:          false,

  // AP lateral mode: 'HDG' | 'NAV' | 'LOC' | 'LAND'
  latMode:      'HDG',
  // AP vertical mode: 'OP CLB' | 'OP DES' | 'CLB' | 'DES' | 'ALT' | 'V/S' | 'GS' | 'FLARE' | 'LAND'
  vertMode:     'OP CLB',
  // Thrust mode: 'MAN TOGA' | 'MAN MCT' | 'THR CLB' | 'THR IDLE' | 'A.FLOOR' | 'TOGA LK'
  thrMode:      'MAN TOGA',

  // Armed modes (shown in blue on FMA)
  latArmed:     '',         // e.g. 'NAV'
  vertArmed:    'ALT',      // e.g. 'ALT'

  // FD command bars (degrees)
  fdPitch:      0,
  fdBank:       0,

  // ── Navigation ───────────────────────────────────────────────
  nav: {
    vor1freq:   '110.30',
    vor2freq:   '113.80',
    ilsFreq:    '109.90',
    ilsCourse:  270,
    locDev:     0,          // dots -2 to +2
    gsDev:      0,          // dots -2 to +2
  },

  // ── TCAS ─────────────────────────────────────────────────────
  tcas: {
    mode:       'TARA',     // 'STBY' | 'TA' | 'TARA'
    ra:         null,       // null | 'CLIMB' | 'DESCEND' | 'MAINTAIN'
    ta:         false,
    traffic:    [],         // array of {id, x, y, alt, vs, bearing, range}
  },

  // ── Warnings & alerts ────────────────────────────────────────
  warnings: {
    masterWarning:  false,
    masterCaution:  false,
    gpws:           false,   // Ground proximity
    stallWarning:   false,
    overSpeed:      false,
  },

  // ── ATC ──────────────────────────────────────────────────────
  atc: {
    clearance:  null,       // current clearance string
    log:        [],         // array of {time, msg}
  },

  // ── Environment ──────────────────────────────────────────────
  wind: {
    direction:  270,        // degrees
    speed:      15,         // knots
  },

  qnh:          1013,       // hPa
  oat:          15,         // °C outside air temp
  isaDeviation: 0,

  // ── A320 performance constants (read-only reference) ─────────
  perf: {
    Vmo:        350,        // knots
    Mmo:        0.82,
    VlsClean:   145,        // lowest selectable clean
    Vls1F:      135,        // Flaps 1
    VlsConf3:   125,        // Conf 3
    VlsFull:    115,        // Full
    Valpha:     107,        // alpha floor
    maxAlt:     39800,      // feet
    maxBank:    67,         // degrees (protection limit)
    normalBank: 25,         // degrees AP normal
    maxVS:      6000,       // fpm
    climbThrust:88,         // % N1 equivalent at CLB
    maxThrust:  100,
    idleThrust: 18,
  },

  // ── Sim meta ─────────────────────────────────────────────────
  sim: {
    running:    false,
    paused:     false,
    dt:         0,          // delta time seconds (set by game loop)
    time:       0,          // total elapsed seconds
    fps:        0,
  },
};
