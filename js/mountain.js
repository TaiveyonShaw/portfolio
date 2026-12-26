// Pixel-art mountain background: a rider drops in from the peak, turns into a dip,
// pops off a kicker, throws a diagonal double backflip and stomps the landing.
(function () {
  const canvas = document.getElementById('root-bg'), ctx = canvas.getContext('2d');
  const back = document.createElement('canvas'), bctx = back.getContext('2d');
  // Falling snow has its own layer: it redraws faster than the riders so it can answer the cursor
  const snow = canvas.cloneNode(), sctx = snow.getContext('2d'); snow.id = 'snow-bg'; snow.setAttribute('aria-hidden', 'true'); canvas.after(snow);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const LOOP = true; // riders cross the page one after another, each with a trick; false plays the full run from the peak with every rider
  const TAU = Math.PI * 2, FPS = 12, SNOW_FPS = 30;
  let P, W, H, floor, peak, landing, start, dip, lip, big, jump; // P is screen pixels per art pixel; the rest are in art pixels
  let screenW, screenH, flakes, sprayBits = [], run, clock = 0;

  // Tones behind text are kept dark (night) or pale (day) enough for it to stay readable
  const PAL = {
    night: {
      sky: ['#0a101d', '#0d1526', '#111b30', '#16223a'], aurora: ['#10262f', '#14353a', '#194642', '#1d5149'],
      far: '#141f36', rock: ['#26315a', '#2d3a67'], snow: '#3a4a7d', cap: '#93a7d6', ground: ['#2f3f69', '#28365c'], edge: '#5a70a8',
      pine: '#16302f', pineSnow: '#5d7a92', flake: '#b9c9e6', ramp: '#4a5e96', bank: ['#46598f', '#394b7b'], rail: '#f2b632', post: '#1b2440', outline: null,
    },
    day: {
      sky: ['#cfe4f7', '#dbebf9', '#e6f1fb', '#f2f8fd'], aurora: null,
      far: '#cfdff0', rock: ['#b6cce5', '#c2d5ea'], snow: '#e4eef9', cap: '#ffffff', ground: ['#fbfdff', '#edf4fb'], edge: '#b3cae2',
      pine: '#5f8a86', pineSnow: '#ffffff', flake: '#a3bcd6', ramp: '#a9c3df', bank: ['#ffffff', '#d9e7f5'], rail: '#e08a2c', post: '#5b7699', outline: '#4a6488',
    },
  };
  const night = () => document.documentElement.classList.contains('dark');
  // On narrow screens the text runs over the mountain, so its brightest parts are toned down
  for (const [k, soft] of [['night', { cap: '#3a4a7d', ramp: '#3a4a7d', rail: '#6b5a3c' }], ['day', { rock: ['#bdd1e8', '#c4d6eb'], ramp: '#bdd1e8', rail: '#e3c79c' }]]) PAL[k].small = { ...PAL[k], ...soft };
  const pal = () => { const p = night() ? PAL.night : PAL.day; return screenW <= 1000 ? p.small : p; };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = t => t * t * (3 - 2 * t);
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
  const dither = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
  function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

  // ---- Scenery ----
  function pine(c, x, y, h, p) {
    c.fillStyle = p.post; c.fillRect(x, y - 2, 1, 2);
    for (let i = 0; i < h; i++) {
      const w = Math.floor((i % 4) * 0.8 + i * 0.28), top = y - 2 - h + i;
      c.fillStyle = p.pine; c.fillRect(x - w, top, w * 2 + 1, 1);
      if (i % 4 === 0) { c.fillStyle = p.pineSnow; c.fillRect(x - w, top, Math.max(1, w), 1); }
    }
  }

  const groundTop = x => Math.round(floor * 0.9 + Math.sin(x / 37) * 1.6 + Math.sin(x / 13 + 2) * 0.8);

  function paintBack() {
    const c = bctx, p = pal(), r = rng(90210);
    // Sky: dithered bands
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = clamp(y / (H * 0.75)) * (p.sky.length - 1), i = Math.floor(t);
      c.fillStyle = p.sky[Math.min(p.sky.length - 1, i + (t - i > dither(x, y) ? 1 : 0))]; c.fillRect(x, y, 1, 1);
    }
    // Moon or sun, kept clear of the text
    const small = screenW <= 1000, mx = Math.round(W * (small ? 0.88 : 0.93)), my = Math.round(H * (small ? 0.09 : 0.25)), mr = small ? 5 : 7;
    for (let y = -mr; y <= mr; y++) for (let x = -mr; x <= mr; x++) {
      if (x * x + y * y > mr * mr) continue;
      const lit = !night() || (x + 3) ** 2 + (y + 2) ** 2 > (mr - 1) ** 2;
      c.fillStyle = night() ? (lit ? '#f3ecd2' : '#26324e') : (x * x + y * y > (mr - 2) ** 2 ? '#fdeebf' : '#ffe08a'); c.fillRect(mx + x, my + y, 1, 1);
    }
    if (night()) for (let i = 0; i < W / 3; i++) { c.fillStyle = r() > 0.8 ? '#8b9cc0' : '#46557a'; c.fillRect(Math.floor(r() * W), Math.floor(r() * H * 0.55), 1, 1); }

    // Far ridge, then the main mountain
    for (let x = 0; x < W; x++) {
      const tri = (n, s) => Math.abs(((x + s) / n) % 1 - 0.5) * 2, top = Math.round(floor * 0.9 - H * (0.05 + 0.11 * tri(83, 20) + 0.05 * tri(31, 7)));
      c.fillStyle = p.far; c.fillRect(x, top, 1, H - top);
    }
    const jag = Array.from({ length: W }, () => Math.floor(r() * 2.4));
    for (let y = peak.y; y < H; y++) {
      const d = y - peak.y, spine = peak.x + Math.sin(d / 9) * 2 + d * 0.12;
      for (let x = 0; x < W; x++) {
        const dx = x - peak.x;
        if (d < Math.abs(dx) * (dx < 0 ? 0.74 : 0.86) + jag[x] - 1) continue;
        const gully = (((dx + d * 0.62) / 17 + Math.sin(d / 14 + dx / 23) * 0.22) % 1 + 1) % 1;
        const lit = x < spine, snowy = gully < (lit ? 0.42 : 0.2);
        c.fillStyle = d < H * 0.05 + dither(x, y) * 5 && (lit || gully < 0.5) ? p.cap : snowy ? p.snow : p.rock[lit ? 1 : 0];
        c.fillRect(x, y, 1, 1);
      }
    }
    // Foreground snow and pines
    for (let x = 0; x < W; x++) {
      const top = groundTop(x);
      c.fillStyle = p.edge; c.fillRect(x, top, 1, 1);
      for (let y = top + 1; y < H; y++) { c.fillStyle = p.ground[(y - top) / (H - top) > dither(x, y) ? 1 : 0]; c.fillRect(x, y, 1, 1); }
    }
    const mid = W / 2, clear = 175 / P; // leave the footer text alone
    for (let i = 0; i < W / 9; i++) {
      const x = Math.floor(r() * W), h = 8 + Math.floor(r() * 12);
      if (Math.abs(x - mid) < clear || (!LOOP && x > start - 34)) continue;
      pine(c, x, (LOOP ? Math.min(groundTop(x), Math.round(hill(x))) : groundTop(x)) + 2 + Math.floor(r() * 3), h, p);
    }
    if (LOOP) drawHill(c, p); else drawKicker(c, p);
  }

  // Slow curtains of light, redrawn a few times a second over the sky only
  function drawAurora(t) {
    const p = pal(); if (!p.aurora) return;
    for (let x = 0; x < W; x++) for (let k = 0; k < 2; k++) {
      const hem = H * (0.3 + k * 0.17) + Math.sin(x / 41 + t * 0.11 + k * 2) * H * 0.05 + Math.sin(x / 17 - t * 0.17) * H * 0.02, tall = H * 0.24;
      const fold = 0.55 + 0.3 * Math.sin(x / 6 + Math.sin(x / 19 + t * 0.3) * 2) + 0.15 * Math.sin(x / 2.7 + t * 0.4);
      for (let y = Math.max(0, Math.floor(hem - tall)); y < hem; y++) {
        const v = (1 - (hem - y) / tall) * fold * 4 - 0.4 + dither(x, y) * 0.9 - 0.45;
        if (v < 0.2) continue;
        ctx.fillStyle = p.aurora[Math.min(3, Math.floor(v))]; ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  // ---- The run ----
  const T = { drop: 0.5, turn: 1.9, ride: 2.3, lip: 3.5, land: 5.4 };
  const YAW = 0.5; // riders face partly along the slope, partly toward the viewer

  // Snow surface the rider follows: a mound, a dip, then the kicker's lip
  function surface(x) {
    const top = 10 * big, kick = 8 * big;
    let h = 0;
    if (x < start) h = top * ease(clamp(1 - (start - x) / 30));
    else if (x < dip) h = top * Math.pow(1 - (x - start) / (dip - start), 1.2);
    else if (x <= lip) h = kick * Math.pow((x - dip) / (lip - dip), 1.6);
    return landing.y - h;
  }

  function drawKicker(c, p) {
    for (let x = Math.max(0, start - 30); x <= lip; x++) {
      const y = Math.round(surface(x));
      if (y >= landing.y) continue;
      c.fillStyle = p.edge; c.fillRect(x, y, 1, 1);
      for (let k = y + 1; k <= landing.y; k++) { c.fillStyle = p.bank[(k - y) / 14 > dither(x, k) ? 1 : 0]; c.fillRect(x, k, 1, 1); }
    }
    const h = Math.round(landing.y - surface(lip));
    c.fillStyle = p.ramp; c.fillRect(lip, landing.y - h, 2, h + 1);
    c.fillStyle = p.rail; c.fillRect(lip - 1, landing.y - h, 3, 1);
  }

  // One pass across the page: in from the left, down the hill, through the dip,
  // off the lip, a trick, stomp, and out to the right
  const BEAT = { pop: 1.65, land: 3.4, end: 5.2 };
  // Poses are keyed to BEAT. AIR stretches the time in the air; keyTime turns clock time into BEAT time.
  const AIR = 1.5, EXTRA = (BEAT.land - BEAT.pop) * (AIR - 1), PASS = BEAT.end + EXTRA;
  const keyTime = t => t < BEAT.pop ? t : t < BEAT.land + EXTRA ? BEAT.pop + (t - BEAT.pop) / AIR : t - EXTRA;
  // Where the rider is over time, as a share of the page width, for a jump in the middle; along() fits it to this page
  const PATH = [[0, 0], [0.55, 0.15], [0.9, 0.27], [1.23, 0.41], [BEAT.pop, 0.55], [2.4, 0.7], [2.9, 0.79], [BEAT.land, 0.88], [3.6, 0.885], [3.85, 0.945], [4.2, 1.02], [BEAT.end, 1.3]];
  const MIDDLE = { dip: 0.38, lip: 0.55, land: 0.88 };
  const LONG = { dip: 0.29, lip: 0.42, land: 0.88 }; // phones, where text fills the width anyway
  const WIDE = { dip: 0.276, lip: 0.4, land: 0.93 };
  let course = MIDDLE;

  // Wide pages take off left of the middle, so riders fly behind the centered footer links
  function placeJump(phone) { course = phone ? LONG : WIDE; }

  function along(share) {
    const from = [0, MIDDLE.dip, MIDDLE.lip, MIDDLE.land, 1.3], to = [0, course.dip, course.lip, course.land, 1.3];
    const i = Math.max(1, from.findIndex(k => k >= share));
    return to[i - 1] + (to[i] - to[i - 1]) * (share - from[i - 1]) / (from[i] - from[i - 1]);
  }

  function passX(t) {
    const i = Math.max(1, PATH.findIndex(k => k[0] >= t)), [t0, x0] = PATH[i - 1], [t1, x1] = PATH[i];
    const share = along(x0 + (x1 - x0) * (t - t0) / (t1 - t0)), off = 24 * big;
    return share * W - off * clamp(1 - share / 0.15) + off * clamp((share - course.land) / (1 - course.land));
  }

  // Snow the rider follows across the page
  function hill(x) {
    const u = x / W, k = big / 1.35;
    if (u < course.dip) return landing.y - 26 * k * ease(clamp(1 - u / course.dip));
    if (u <= course.lip) return landing.y - 12 * k * Math.pow((u - course.dip) / (course.lip - course.dip), 1.6);
    return landing.y - 12 * k * ease(clamp(1 - (u - course.lip) / 0.06));
  }

  function drawHill(c, p) {
    for (let x = 0; x < W; x++) {
      const y = Math.round(hill(x));
      if (y >= landing.y) continue;
      c.fillStyle = p.edge; c.fillRect(x, y, 1, 1);
      for (let k = y + 1; k <= landing.y; k++) { c.fillStyle = p.bank[(k - y) / 22 > dither(x, k) ? 1 : 0]; c.fillRect(x, k, 1, 1); }
    }
  }

  // How each joint moves through the pass. legs and body are lengths, arms are degrees
  // above straight out, lean is toward the nose, tilt is the board against the body
  // (minus is nose up), arch bends the spine (plus is hips forward, head thrown back; minus is curled in).
  const JOINTS = ['legs', 'body', 'back', 'front', 'lean', 'yaw', 'tilt', 'arch'];
  // Seconds each joint runs behind the legs, so the parts never all arrive at once
  const LATE = { legs: 0, body: 0.02, back: 0.08, front: 0.05, lean: 0.03, yaw: 0.02, tilt: 0, arch: 0.05 };
  const MOVES = [
    [0, 5, 11, 70, 10, 0, 0.5, 0, 0],
    [0.65, 5, 11, 62, 16, 1, 0.5, 0, 0],
    [0.95, 3, 11, 40, 0, 1, 0.45, 0, -1],
    [1.13, 1, 10, 15, -10, 1, 0.4, 0, -2], // soaks up the dip
    [1.28, 3, 11, 8, 12, 2, 0.4, 0, -1],
    [1.44, 1, 10, -40, -35, 3, 0.25, 0, -3], // winds up
    [1.55, 1, 9, -48, -42, 3, 0.22, 0, -4], // and holds it, sinking a little more
    [1.65, 6, 13, 80, 80, 0, 0.4, -0.35, 0], // springs, long and thin
    [1.8, 5, 12, 60, 75, 0, 0.3, -0.25, 4], // board kicks up first
    [1.97, 3, 12, 40, 55, 0, 0.25, 0, 5],
    [2.12, 4, 12, 25, 30, 0, 0.25, 0, 4], // long and upside down
    [2.36, 3, 12, -70, 40, 0, 0.3, 0.1, 4], // grab
    [2.52, 4, 11, 50, 55, 0, 0.35, 0.05, 1], // opens up between flips
    [2.66, 5, 12, 60, 75, 0, 0.3, -0.25, 4],
    [2.82, 3, 12, 40, 55, 0, 0.25, 0, 5],
    [2.98, 4, 12, 25, 30, 0, 0.25, 0, 4],
    [3.16, 3, 12, -70, 40, 0, 0.3, 0.1, 4],
    [3.3, 6, 13, 82, 72, 0, 0.5, 0.05, 2], // reaches for the snow
    [3.4, 5, 12, 72, 60, 0, 0.5, 0, 1],
    [3.47, 1, 9, 20, 12, 1, 0.45, 0, -2], // stomps
    [3.6, 1, 9, 2, -4, 2, 0.45, 0, -3], // the hit holds while the arms sink
    [3.78, 6, 12, 74, 46, 0, 0.47, 0, 1], // springs back past standing
    [3.98, 4, 11, 56, 8, 1, 0.5, 0, 0], // and settles
    [BEAT.end, 5, 11, 70, 10, 0, 0.5, 0, 0],
  ];
  // Every other trick can flip about an axis (x right, y down, z toward the viewer) and spin about
  // the rider's own spine at the same time; a cork is both at once. All counts are full turns.
  //   turns, spins    flips about the axis; spins about the spine (plus is frontside, minus is backside)
  //   switched        rides in backwards; a half spin lands the other way round
  //   hold, face      tips them about the axis, or turns them about the spine, and keeps them there
  //   swing, counter  twists out one way and back the other; how much the head resists it
  //   reach           hands on the board: [arm, place along it (plus is the nose), edge (plus is toes), from, to]
  //   tip, lead, flop, sway   leans the whole rider; how far the head looks ahead; how the hat trails
  //   air             replaces the MOVES between takeoff and reaching for the snow
  // The grabs keep pushing further while they are held, so no pose ever freezes.
  const TUCKED = [[1.86, 4, 12, 60, 80, 0, 0.4, -0.2, 2], [2.12, 2, 11, -50, 50, 0, 0.38, 0, 0], [2.85, 1, 10, -70, 64, 0, 0.38, 0, -2], [3.12, 4, 12, 60, 60, 0, 0.45, 0, 0]];
  const OPEN = [[1.88, 5, 13, 85, 85, 0, 0.4, -0.2, 3], [2.2, 3, 12, 40, 55, 0, 0.35, 0, 4], [2.8, 2, 12, 20, 40, 0, 0.35, 0, 5], [3.1, 4, 12, 60, 65, 0, 0.45, 0, 1]];
  const grab = (back, front, tilt, arch) => [[1.85, 4, 12, 60, 70, 0, 0.35, -0.15, 1], [2.12, 3, 12, back * 0.8, front * 0.8, 0, 0.35, tilt * 0.7, arch * 0.6], [2.65, 2, 13, back, front, 0, 0.35, tilt, arch], [2.88, 2, 13, back, front, 0, 0.35, tilt * 0.9, arch * 0.9], [3.12, 4, 12, 60, 55, 0, 0.45, 0, 0]];
  const INDY = [['back', 0, 3]];
  const TRICKS = [
    { name: 'double backflip' },
    { name: 'indy', axis: [0.8, 0, -0.6], turns: 0, hold: 0.75, lead: -0.55, flop: 3, sway: -2, reach: [['back', -1, 4]], air: grab(0, 88, -0.05, 2) },
    { name: 'FS 720', axis: [0, 1, 0], turns: 2, tip: -0.4, lead: 0.5, sway: -5, air: [
      [1.85, 4, 12, 30, 70, 0, 0.4, 0, -1], [2.1, 2, 11, 60, -70, 0, 0.4, -0.05, -1], [2.85, 1, 10, 88, -78, 1, 0.4, -0.2, -3], [3.1, 4, 12, 50, 40, 0, 0.45, 0, 0],
    ] },
    { name: 'superman', axis: [0, 0, 1], turns: 0, hold: 1.05, lead: -0.45, sway: -6, air: [
      [1.88, 3, 11, 70, 80, 0, 0.3, 0, 0], [2.15, 8, 14, 5, 60, 0, 0.12, -0.25, 1], [2.55, 10, 15, -5, 88, 0, 0.05, -0.38, 2], [2.82, 9, 15, 0, 84, 0, 0.08, -0.35, 2], [3.1, 4, 12, 60, 65, 0, 0.45, 0, 0],
    ] },
    { name: 'FS cork 900', turns: 1, spins: 2.5, axis: [0.78, 0, -0.62], lead: 0.35, flop: 4, sway: -4, air: TUCKED },
    { name: 'tail grab', axis: [0, 0, -1], turns: 0, hold: 0.7, lead: -0.45, sway: -3, reach: [['back', -14, 0]], air: [
      [1.85, 4, 12, 40, 80, 0, 0.4, -0.2, 1], [2.12, 2, 11, -60, 70, -1, 0.4, -0.3, 0], [2.6, 1, 10, -78, 88, -3, 0.42, -0.38, -2], [2.88, 1, 10, -74, 84, -3, 0.42, -0.35, -2], [3.1, 4, 12, 50, 60, 0, 0.45, -0.05, 0],
    ] },
    { name: 'tamedog', axis: [0, 0, 1], turns: 1, lead: 0.35, sway: -5, air: TUCKED },
    { name: 'cab 540', switched: true, axis: [0, 0, 1], turns: 0, hold: -0.25, spins: -1.5, sway: 5, air: OPEN },
    { name: 'melon', axis: [1, 0, 0.3], turns: 0, hold: 0.6, face: 2.2, lead: -0.45, sway: -3, reach: [['front', 2, -4]], air: grab(88, 0, 0, 3) },
    { name: 'BS double cork 1080', turns: 2, spins: -3, axis: [0.78, 0, -0.62], lead: 0.35, flop: 4, sway: -4, air: TUCKED },
    { name: 'shifty', axis: [0, 1, 0], turns: 0, swing: 1.25, counter: 0.75, sway: -2, air: [
      [1.85, 5, 12, 60, 60, 0, 0.4, -0.1, 1], [2.1, 3, 12, 30, -30, 1, 0.4, -0.1, 2], [2.5, 4, 12, 60, 60, 0, 0.4, 0, 0], [2.9, 3, 12, -30, 40, -1, 0.4, 0.1, 2], [3.12, 4, 12, 60, 55, 0, 0.45, 0, 0],
    ] },
    { name: 'front flip', axis: [-0.92, 0, 0.38], turns: 1, lead: 0.45, flop: -5, sway: 3, air: [
      [1.88, 4, 12, 85, 85, 0, 0.4, 0.15, -2], [2.15, 1, 10, -55, -55, 0, 0.4, 0, -3], [2.72, 1, 9, -68, -68, 0, 0.4, 0, -5], [3.06, 5, 12, 60, 70, 0, 0.45, 0, 2],
    ] },
    { name: 'nose grab', axis: [0, 0, 1], turns: 0, hold: 0.95, lead: -0.75, sway: -5, reach: [['front', 14, 0]], air: grab(88, 0, -0.25, 0) },
    { name: 'BS rodeo', axis: [1, 0, -0.15], turns: 1, spins: -1.5, lead: 0.45, flop: 5, sway: 2, air: TUCKED },
    { name: 'weddle', axis: [0.75, 0, 0.66], turns: 0, hold: 0.75, lead: -0.55, flop: 3, sway: -4, reach: [['front', 1, 4]], air: grab(88, 0, 0.05, 2) },
    { name: 'wildcat', axis: [0, 0, -1], turns: 1, lead: 0.35, sway: 5, air: [
      [1.88, 5, 13, 85, 85, 0, 0.4, -0.2, 2], [2.15, 2, 11, 30, 50, -1, 0.4, 0, 1], [2.72, 1, 10, 10, 30, -1, 0.4, 0, -1], [3.06, 5, 12, 70, 60, 0, 0.45, 0, 1],
    ] },
    { name: 'method grab', axis: [0.66, 0, -0.75], turns: 0, hold: 1.05, lead: -0.5, flop: 5, sway: -3, air: [
      [1.85, 4, 12, 75, 70, 0, 0.35, -0.2, 3], [2.12, 3, 12, 60, -65, 0, 0.32, -0.2, 4], [2.6, 2, 12, 98, -78, -1, 0.26, -0.38, 7], [2.88, 2, 12, 90, -75, -1, 0.28, -0.34, 6], [3.1, 4, 12, 60, 40, 0, 0.45, -0.05, 2],
    ] },
    { name: 'BS 1080', axis: [0, 0, 1], turns: 0, hold: 0.3, spins: -3, lead: 0.1, sway: 5, reach: INDY, air: TUCKED },
    { name: 'misty', axis: [-0.62, 0.66, 0.42], turns: 2, lead: 0.4, flop: -4, sway: 4, air: [
      [1.86, 4, 12, 80, 40, 0, 0.4, 0.15, -2], [2.15, 2, 11, 40, -60, 0, 0.35, 0, -2], [2.8, 1, 10, 62, -76, 0, 0.35, 0, -4], [3.1, 4, 12, 60, 60, 0, 0.45, 0, 1],
    ] },
    { name: 'seatbelt', axis: [0.3, 0, -0.95], turns: 0, hold: 0.75, lead: -0.5, sway: -3, reach: [['front', -13, 2]], air: grab(88, 0, -0.2, 0) },
    { name: 'FS triple cork 1440', turns: 3, spins: 4, axis: [0.78, 0, -0.62], lead: 0.35, flop: 4, sway: -4, air: TUCKED },
    { name: 'stalefish', axis: [1, 0, -0.5], turns: 0, hold: 0.7, face: -2.5, lead: -0.45, sway: -3, reach: [['back', -1, -4]], air: grab(0, 85, 0, 3) },
    { name: 'backflip', axis: [0.95, 0, -0.3], turns: 1, lead: 0.6, flop: 5, sway: -2, air: OPEN },
    { name: 'switch BS 900', switched: true, axis: [0, 0, 1], turns: 0, hold: 0.25, spins: 2.5, sway: -5, reach: [['front', 0, 3]], air: TUCKED },
    { name: 'japan air', axis: [0.55, 0, 0.84], turns: 0, hold: 1.15, lead: -0.6, flop: 6, sway: -3, reach: [['front', 6, 4]], air: grab(85, 0, -0.3, 7) },
    { name: 'underflip', axis: [0.35, 0, 0.94], turns: 1, spins: 1.5, lead: 0.4, flop: 3, sway: -5, air: OPEN },
    { name: 'double grab', axis: [0, 0, 1], turns: 0, swing: -0.85, counter: 0.7, sway: -3, reach: [['back', -14, 0, 0.12, 0.46], ['front', 14, 0, 0.5, 0.84]], air: grab(80, 80, 0, 0) },
    { name: 'BS cork 720', turns: 1, spins: -2, axis: [0.78, 0, -0.62], lead: 0.35, flop: 4, sway: -4, air: TUCKED },
    { name: 'tailfish', axis: [0.8, 0, -0.6], turns: 0, hold: 0.8, face: -2.2, lead: -0.4, sway: -3, reach: [['back', -11, -4]], air: grab(0, 88, -0.2, 2) },
    { name: 'double wildcat', axis: [0, 0, -1], turns: 2, lead: 0.35, sway: 5, air: TUCKED },
    { name: 'BS quad cork 1800', turns: 4, spins: -5, axis: [0.78, 0, -0.62], lead: 0.35, flop: 4, sway: -4, air: TUCKED },
    { name: 'FS rodeo', axis: [1, 0, 0.15], turns: 1, spins: 1.5, lead: 0.45, flop: 5, sway: -2, air: OPEN },
  ];
  for (const k of TRICKS) k.moves = k.air ? [...MOVES.filter(m => m[0] <= BEAT.pop), ...k.air, ...MOVES.filter(m => m[0] >= 3.3)] : MOVES;

  function jointsAt(t, trick) {
    const moves = TRICKS[trick].moves;
    return Object.fromEntries(JOINTS.map((name, j) => {
      const v = Math.max(0, t - LATE[name]), i = Math.max(1, moves.findIndex(k => k[0] >= v)), a = moves[i - 1], b = moves[i];
      return [name, a[j + 1] + (b[j + 1] - a[j + 1]) * ease((v - a[0]) / (b[0] - a[0]))];
    }));
  }

  // Height above the landing. Flatter than a true arc at the top, so they hang there, and quicker at both ends.
  function heightAt(t, x) {
    const ground = landing.y - hill(x);
    if (t < BEAT.pop || t >= BEAT.land) return ground;
    const u = (t - BEAT.pop) / (BEAT.land - BEAT.pop);
    return (1 - Math.pow(Math.abs(2 * u - 1), 2.5)) * jump + (landing.y - hill(W * course.lip)) * (1 - u);
  }

  // Hats and tails hang off a loose spring that chases the head: they trail at speed,
  // float up on the way down, slap down on landing and wobble to a stop.
  function dragAt(time, rider) {
    const FROM = 0.8, STEP = 0.02, SPRING = TAU * 2.4, DAMP = 0.32;
    const head = t => { const v = Math.max(0, t), x = passX(v), j = jointsAt(v, rider.trick); return [x, heightAt(v, x) + (j.legs + j.body) * big]; };
    let was = head(time - FROM), now = head(time - FROM + STEP), out = [0, 0];
    const p = [...was], v = [0, 1].map(i => (now[i] - was[i]) / STEP);
    for (let i = 0; i < 2; i++) p[i] -= v[i] * 2 * DAMP / SPRING; // start already trailing
    for (let t = time - FROM + STEP; t <= time + 0.001; t += STEP) {
      now = head(t);
      for (let i = 0; i < 2; i++) { v[i] += (SPRING * SPRING * (now[i] - p[i]) - 2 * DAMP * SPRING * v[i]) * STEP; p[i] += v[i] * STEP; out[i] = now[i] - p[i]; }
    }
    return { sway: clamp(-out[0] * 0.45, -4, 4), bob: clamp(-out[1] * 0.6, -2, 4) };
  }

  function loopPose(time, rider = run) {
    const t = time % BEAT.end, x = passX(t), y = hill(x), joints = jointsAt(t, rider.trick);
    const o = { x, y, z: 0, s: big, yaw: joints.yaw, roll: 0, flip: 0, joints, board: true, dazed: false, glint: -9 };
    const drag = dragAt(t, rider), trick = TRICKS[rider.trick], spins = trick.spins || 0; let spinning = 0;
    // Which way round they are: 1 faces us, -1 is backwards. It fades across during the flight.
    const before = trick.switched ? -1 : 1, after = before * (spins % 1 ? -1 : 1), flight = clamp((t - BEAT.pop) / (BEAT.land - BEAT.pop));
    const side = flight < 0.5 ? before + (1 - before) * clamp(flight / 0.3) : 1 + (after - 1) * clamp((flight - 0.7) / 0.3);
    if (trick.switched) o.yaw += TAU / 2;
    // Eyes on the jump while winding up, then a glance out at us after the landing
    o.look = 0.3 * ease(clamp((t - 0.8) / 0.25)) * (1 - ease(clamp((t - 1.5) / 0.15))) - 0.5 * ease(clamp((t - 3.62) / 0.2));
    if (t < BEAT.pop) {
      // The board follows the snow; the body stays nearly level and the legs take up the difference
      const a = x - 5, b = Math.min(W * course.lip, x + 5), slope = Math.atan2(hill(b) - hill(a), Math.max(1, b - a));
      o.roll = slope * 0.25; joints.tilt = Math.tan(slope * 1.1);
      if (t > 0.3 && t < 1.1) joints.legs += Math.floor(t * 6) % 2 ? 0.6 : 0; // chatter over the snow
    } else if (t < BEAT.land) {
      const u = (t - BEAT.pop) / (BEAT.land - BEAT.pop);
      o.z = heightAt(t, x) - (landing.y - y);
      const v = clamp((u - 0.03) / 0.9), held = ease(clamp(Math.min(v, 1 - v) / 0.25)), turns = v * 2;
      spinning = held;
      if (RIDERS[rider.who].pops) { spinning = 0; o.pop = held; o.z -= held * Math.min(20 * big, jump * 0.54); } // lower, so the head stays under the text
      if (trick.axis) {
        const p = v * 0.4 + ease(v) * 0.6, angle = trick.turns * p * TAU + (trick.hold || 0) * held + (trick.swing || 0) * Math.sin(v * TAU), spin = spins * p * TAU + (trick.face || 0) * held;
        if (v > 0 && v < 1) o.twist = { axis: trick.axis, angle, spin, glance: -0.75 * (trick.face || 0) * held, lead: (trick.lead || 0) * held - (trick.counter || 0) * angle, flop: (trick.flop || 0) * held, sway: (trick.sway || 0) * held };
        o.yaw += v >= 1 ? spins * TAU : 0;
        o.reach = (trick.reach || []).map(([arm, along, edge, from = 0.14, to = 0.86]) => ({ arm, along, edge, k: ease(clamp((u - from) / 0.12)) * ease(clamp((to - u) / 0.12)) }));
        o.roll = (trick.tip || 0) * held;
      } else if (turns < 2) o.flip = (turns + 0.6 * Math.sin(turns * 2 * TAU) / (2 * TAU)) * TAU; // snaps through, hangs on the sides
    } else { o.glint = (t - BEAT.land) * 34 - 8; o.yaw += spins * TAU; }
    joints.sway = drag.sway * (1 - spinning); joints.bob = drag.bob * (1 - spinning); // upside down, the trick's own trail takes over
    joints.tilt *= side; joints.lean *= side; joints.sway *= side; o.look *= side;
    if (side < 0) [joints.back, joints.front] = [joints.front, joints.back];
    return o;
  }

  function loopSpray(before, now) {
    const t = now % BEAT.end, last = before % BEAT.end, x = passX(t), tail = x - 13 * big;
    if (t > 0.7 && t < BEAT.pop) spray(tail, hill(tail), 5, 0.9, -2);
    if (last < BEAT.pop && t >= BEAT.pop) spray(x, hill(x), 24, 0.9);
    if (last < BEAT.land && t >= BEAT.land) { spray(tail, landing.y, 24, 1, -2); spray(x + 13 * big, landing.y, 16, 1, 2); }
    if (t > BEAT.land && x < W) spray(tail, landing.y, 2, 0.8, -1);
  }

  // Everything about the rider at a moment in the run
  function poseAt(t) {
    if (LOOP) return loopPose(keyTime(t));
    const o = { x: 0, y: 0, z: 0, s: big, yaw: YAW, roll: 0, flip: 0, squash: 0, arms: 'ride', board: true, dazed: false, glint: -9 };
    if (t < T.drop) { // hop in at the peak
      Object.assign(o, { x: peak.x, y: peak.y, s: 0.24 * big, z: Math.sin(t / T.drop * Math.PI) * 4, yaw: -YAW });
    } else if (t < T.turn) { // cross the face, growing on the way
      const u = (t - T.drop) / (T.turn - T.drop);
      Object.assign(o, { x: peak.x + (start - peak.x) * Math.pow(u, 1.15), y: peak.y + (surface(start) - peak.y) * u, s: big * (0.24 + 0.76 * u), yaw: -YAW, roll: -0.42 });
    } else if (t < T.ride) { // swing round to face the kicker
      const u = ease((t - T.turn) / (T.ride - T.turn));
      Object.assign(o, { x: start, y: surface(start), yaw: YAW * (2 * u - 1), roll: -0.42 + 0.84 * u, squash: 1 });
    } else if (t < T.lip) { // nose down, through the dip, nose up
      const u = (t - T.ride) / (T.lip - T.ride), x = start + (lip - start) * u, a = Math.max(start, x - 4), b = Math.min(lip, x + 4);
      Object.assign(o, { x, y: surface(x), roll: Math.atan2(surface(b) - surface(a), b - a) });
      if (u > 0.5) o.squash = u > 0.85 ? 0 : 2;
    } else if (t < T.land) { // two diagonal backflips
      const u = (t - T.lip) / (T.land - T.lip), kick = landing.y - surface(lip);
      Object.assign(o, { x: lip + (landing.x - lip) * u, y: landing.y, z: 4 * u * (1 - u) * jump + kick * (1 - u), roll: -0.4 * (1 - u) });
      o.flip = clamp((u - 0.02) / 0.93) * (run.crash ? 1.6 : 2) * TAU;
      o.squash = u > 0.08 && u < 0.88 ? 1 : 0; o.arms = u > 0.08 && u < 0.9 ? 'tuck' : 'up';
    } else {
      const k = t - T.land; Object.assign(o, { x: landing.x, y: landing.y });
      if (run.crash) crashPose(o, k); else celebrate(o, k, 0.6);
    }
    return o;
  }

  function celebrate(o, k, settle) {
    if (k < settle) { o.squash = k < settle * 0.6 ? 2 : 1; }
    else if (k < settle + 1.7) { const j = k - settle; o.arms = 'up'; o.glint = j * 16 - 10; o.z = Math.max(0, Math.sin(j * 7)) * (j < 0.9 ? 3 : 0); }
    else { const u = (k - settle - 1.7) / 1.2; o.x += u * u * (W - landing.x + 30); o.y += u * 3; o.squash = 1; o.done = u >= 1; }
  }

  function crashPose(o, k) {
    const slide = 5, tumble = 1;
    if (k < tumble) { const e = 1 - (1 - k) ** 2; o.x += slide * e; o.roll = -2.2 + e * (2.2 + TAU); o.z = Math.abs(Math.sin(k * 8)) * 9 * (1 - k) + 6 * Math.sin(k * Math.PI); o.board = false; o.arms = 'up'; }
    else if (k < 3.1) { o.x += slide; o.board = false; o.squash = 2; o.dazed = k < 2.6; o.yaw = o.dazed ? YAW : Math.sin(k * 30) * 0.45; }
    else if (k < 3.5) { o.x += slide; o.z = Math.sin((k - 3.1) / 0.4 * Math.PI) * 9; }
    else { o.x += slide; celebrate(o, k - 3.5, 0.4); }
    if (k < 3.3) { // the board flies off and comes back down beside them
      const u = clamp(k / 1.1); o.loose = { x: landing.x + slide - 4 * u, y: landing.y + 2, z: 4 * u * (1 - u) * jump * 0.55, spin: (1 - u) * TAU * 1.5 };
    }
  }

  // ---- Riders: block models, lit and drawn one ray per art pixel ----
  const NX = 44, NY = 56, NZ = 26, X0 = 22, Y0 = 42, Z0 = 13, PIVOT = -12;
  const DARK = '#1d2233', WHITE = '#f6f3ea';
  const RIDERS = [
    { fur: '#86abd3', belly: '#a9c6e4', hat: '#74777f', lens: ['#eda63c', '#ffe09a'], deck: '#8c7fd0', base: '#d9658f', extras(box, top) { box(-3, top + 7, 4, 2, 2, 1, WHITE); box(1, top + 7, 4, 2, 2, 1, WHITE); } },
    { fur: '#465c8c', belly: '#f4f7fb', hat: '#e8ad34', lens: ['#4fc3dc', '#d8f5fb'], deck: '#d8584a', base: '#8fe0d2', extras(box, top) { box(-2, top + 6, 4, 4, 2, 3, '#f0932b'); } },
    { fur: '#a9744a', belly: '#d8b38a', hat: '#3d8f63', lens: ['#b07be0', '#ead7fb'], deck: '#e2a13a', base: '#d9566b', extras(box, top) {
      box(-1, top + 6, 4, 3, 2, 2, '#e23b3b');
      for (const d of [-1, 1]) { const x = d < 0 ? -11 : 9; box(x, top - 10, -1, 2, 9, 2, '#d3ac78'); box(x + d * 2, top - 8, -1, 2, 2, 2, '#d3ac78'); box(x - d * 2, top - 11, -1, 2, 2, 2, '#d3ac78'); }
    } },
    { fur: '#f1f5fb', belly: '#ffffff', hat: '#7a56c2', lens: ['#e85f7c', '#ffd3dc'], deck: '#4a7fd6', base: '#f08a4a', pops: true, extras(box, top) { box(-1, top + 6, 4, 2, 2, 5, '#f08a30'); box(-7, top + 9, -5, 14, 2, 10, '#d43d48'); } },
    { fur: '#e07b3c', belly: '#fbead8', hat: '#2f8580', lens: ['#f0cf4c', '#fff5c2'], deck: '#46558c', base: '#f2bd4a', extras(box, top) {
      box(-4, top + 6, 4, 8, 3, 2, '#fbead8'); box(-1, top + 6, 6, 2, 1, 1, DARK);
      for (const d of [-1, 1]) { box(d < 0 ? -11 : 8, top - 5, -1, 3, 5, 3, '#e07b3c'); box(d < 0 ? -11 : 9, top - 8, -1, 2, 3, 3, DARK); }
    }, tail(box, hip, lift) { box(-12, hip - 4, -6, 6, 4, 4, '#e07b3c'); box(-16, hip - 7 - Math.round(lift / 2), -6, 5, 5, 4, '#e07b3c'); box(-18, hip - 10 - lift, -6, 4, 4, 4, '#fbead8'); } },
  ];
  const tones = new Map();
  function tone(hex, k) { // k: 0 shade, 1 plain, 2 light
    const key = hex + k; if (tones.has(key)) return tones.get(key);
    const m = k === 1 ? 0 : k ? 0.22 : 0.26, to = k ? 255 : 20;
    const out = '#' + [1, 3, 5].map(i => { const v = parseInt(hex.slice(i, i + 2), 16); return Math.round(v + (to - v) * m).toString(16).padStart(2, '0'); }).join('');
    tones.set(key, out); return out;
  }

  // The full run describes its poses more simply; turn those into joints
  const ARMS = { ride: [70, 10], up: [80, 80], tuck: [-60, -60], out: [5, 5] };
  const simpleJoints = o => ({ legs: 4 - o.squash, body: 11, back: ARMS[o.arms][0], front: ARMS[o.arms][1], lean: 0, tilt: 0, sway: 0, bob: 0, arch: 0 });

  function buildModel(who, o, only) {
    const cells = new Array(NX * NY * NZ).fill(null), j = o.joints || simpleJoints(o);
    const put = (x, y, z, col) => { const i = x + X0, k = y + Y0, n = z + Z0; if (i >= 0 && k >= 0 && n >= 0 && i < NX && k < NY && n < NZ) cells[(n * NY + k) * NX + i] = col; };
    const legs = Math.max(1, Math.round(j.legs)), body = Math.round(j.body), hip = (o.board ? -2 : 0) - legs, top = hip - body;
    // The spine: how far a row above the hip sits toward the nose (lean) and toward the belly (arch)
    const height = row => (hip - row) / 12, leanAt = row => j.lean * clamp(height(row) * 0.86, 0, 1.4);
    const archAt = row => { const h = height(row); return j.arch * (h < 0.3 ? 0.5 + 0.5 * h : 0.65 - 1.6 * (h - 0.3)); };
    const box = (x, y, z, w, h, d, col) => { for (let row = y; row < y + h; row++) { const dx = Math.round(leanAt(row)), dz = Math.round(archAt(row)); for (let n = z; n < z + d; n++) for (let i = x; i < x + w; i++) put(i + dx, row, n + dz, col); } };
    const deckAt = x => Math.round(x * j.tilt);
    if (only || o.board) {
      for (let x = -15; x < 15; x++) {
        const tip = x < -13 || x > 12, y = (only === 'board' ? 0 : deckAt(x + 0.5)) - (tip ? 1 : 0), edge = tip ? 2 : 3;
        for (let n = -edge; n < edge; n++) { put(x, y - 2, n, who.deck); put(x, y - 1, n, !tip && n >= -1 && n < 1 && x > -11 && x < 10 ? tone(who.base, 2) : who.base); }
      }
    }
    if (only) return { cells };
    for (const x of [-6, 2]) for (let i = x; i < x + 4; i++) { // each leg reaches down to its own bit of board
      const foot = o.board ? Math.max(hip + 1, deckAt(x + 2) - 2) : 0;
      for (let row = hip - 1; row < foot; row++) { // and slants to meet the hips
        const share = (foot - row) / (foot - hip + 1);
        for (let n = -2; n < 3; n++) put(i + Math.round(leanAt(hip) * share), row, n + Math.round(archAt(hip) * share), who.fur);
      }
    }
    const wide = Math.max(-1, Math.min(2, Math.round((11 - j.body) * 0.9))); // short means fat, tall means thin
    box(-7 - wide, top + 3, -4, 14 + wide * 2, body - 3, wide > 1 ? 9 : 8, who.fur); box(-5, top + 6, 3, 10, body - 6, 1, who.belly);
    for (const [side, degrees, arm] of [[-1, j.back, 'back'], [1, j.front, 'front']]) {
      const a = degrees / 360 * TAU, hold = (o.reach || []).find(r => r.arm === arm && r.k > 0.05);
      if (hold) { // shoulder to board, with the hand closed over the edge
        const row = top + 7, from = [side * (6 + wide) + leanAt(row), row, archAt(row) + Math.sign(hold.edge) * 3], to = [hold.along, deckAt(hold.along) - 2, hold.edge];
        const free = [from[0] + side * Math.cos(a) * 5, row - Math.sin(a) * 6, from[2]], end = to.map((v, i) => free[i] + (v - free[i]) * hold.k);
        for (let q = 0; q <= 8; q++) { const at = from.map((v, i) => Math.round(v + (end[i] - v) * q / 8)); for (let n = -1; n < 2; n++) for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) put(at[0] + x, at[1] + y, at[2] + n, q > 6 ? who.hat : who.fur); }
        continue;
      }
      for (const r of [0, 2, 4]) box((side < 0 ? -9 - wide : 6 + wide) + Math.round(side * Math.cos(a) * r), top + 6 - Math.round(Math.sin(a) * r * 1.3), degrees < -30 ? 1 : -1, 3, 3, 3, who.fur);
    }
    if (who.tail) who.tail(box, hip, Math.round(j.bob));
    const neck = top + 6;
    return { cells, neck: [leanAt(neck), neck, archAt(neck)] };
  }

  // The head turns on its own neck: face, goggles and beanie. Row 0 is the neck.
  function buildHead(who, o, hat) {
    const cells = new Array(NX * NY * NZ).fill(null), top = -6;
    const box = (x, y, z, w, h, d, col) => { for (let n = z; n < z + d; n++) for (let row = y; row < y + h; row++) for (let i = x; i < x + w; i++) { const a = i + X0, k = row + Y0, q = n + Z0; if (a >= 0 && k >= 0 && q >= 0 && a < NX && k < NY && q < NZ) cells[(q * NY + k) * NX + a] = col; } };
    box(-7, top, -4, 14, 9, 8, who.fur);
    // Goggles: strap all the way round, one wide lens with bands of shine, a glint that sweeps across
    box(-7, top + 2, -4, 14, 4, 8, DARK); box(-7, top + 1, 3, 14, 6, 2, DARK);
    for (let i = 0; i < 12; i++) {
      const g = Math.round(o.glint) - i, shine = g >= 0 && g < 2, band = 'aabbbaccbccc'[i];
      box(i - 6, top + 2, 5, 1, i === 5 || i === 6 ? 3 : 4, 1, shine ? '#ffffff' : band === 'a' ? tone(who.lens[0], 0) : band === 'b' ? who.lens[0] : who.lens[1]);
    }
    // Chunky knit beanie, slouched toward the tail. The higher the row, the more it trails behind the head.
    const loose = r => Math.pow(clamp((r - 1) / 7, 0, 1.3), 1.5), dx = r => Math.round(hat.sway * loose(r)), dz = r => Math.round(hat.flop * loose(r));
    box(-8, top - 1, -5, 16, 2, 10, tone(who.hat, 0));
    [[16, 10, 0], [16, 10, 0], [15, 10, 0], [14, 8, -1], [12, 8, -1], [10, 8, -2], [8, 6, -3], [6, 6, -4]].forEach(([w, d, lean], r) => {
      const left = -Math.ceil(w / 2);
      for (let i = left; i < left + w; i++) {
        const seam = r % 3 === 2 || (i + 40 + (r > 2 ? 2 : 0)) % 5 === 0;
        box(i + lean + dx(r), top - 2 - r, -d / 2 + dz(r), 1, 1, d, seam ? tone(who.hat, 0) : who.hat);
      }
    });
    const bob = Math.max(0, Math.round(hat.bob)), drop = Math.min(0, Math.round(hat.bob));
    if (bob) box(-7 + dx(9), top - 9 - bob, -1 + dz(9), 3, bob, 2, tone(who.hat, 0));
    box(-9 + dx(9), top - 13 - bob - drop, -2 + dz(9), 5, 4, 4, tone(who.hat, 2));
    who.extras(box, top);
    return cells;
  }

  // Rotation matrices: x right, y down, z toward the viewer
  function about([x, y, z], a) {
    const c = Math.cos(a), s = Math.sin(a), t = 1 - c;
    return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c];
  }
  const times = (a, b) => [0, 3, 6].flatMap(i => [0, 1, 2].map(j => a[i] * b[j] + a[i + 1] * b[j + 3] + a[i + 2] * b[j + 6]));
  // A backflip over the board's long edge while the board swings across the screen.
  // Through each turn: swing is the board's angle on screen, lead is how far the head
  // is ahead of the body (that gap is the arch), flop and sway are the hat's tip trailing.
  // fall is the body tipping toward the tail, so it shows beside the board and not behind it.
  const SPIN = [
    [0, -0.25, 0, 0, 0, 0], [0.1, -0.6, 0.35, 4, -1, -0.35], [0.2, 0.3, 0.45, 6, -2, -1.05], [0.3, 0.7, 0.5, 5, -3, -1.1], [0.45, 0.2, 0.7, 2, -4, -0.45],
    [0.56, -0.15, 1.6, 0, 5, 0], [0.7, -0.5, 1.45, -2, 7, 0], [0.86, 0.6, 0.75, -1, 3, 0], [1, 0.08, 0, 0, 0, 0],
  ];
  function spinAt(angle) {
    if (!angle) return { swing: 0, lead: 0, flop: 0, sway: 0, fall: 0 };
    const v = (angle / TAU) % 1, i = Math.max(1, SPIN.findIndex(k => k[0] >= v)), a = SPIN[i - 1], b = SPIN[i], u = (v - a[0]) / (b[0] - a[0]);
    const [, swing, lead, flop, sway, fall] = a.map((n, k) => n + (b[k] - n) * u);
    return { swing, lead, flop, sway, fall };
  }
  const pose = (swing, pitch, roll, yaw) => times(about([0, 0, 1], swing), times(about([1, 0, 0], pitch), times(about([0, 0, 1], roll), about([0, 1, 0], yaw))));

  // Each part has its cells, a rotation, the cell it turns about (from) and where that sits (at)
  function drawModel(c, parts, cx, cy, s, outline, tilted = 0, reach = 32) {
    const R = Math.ceil(reach * s), size = R * 2 + 1, px = new Array(size * size).fill(null), depth = new Array(size * size).fill(-99), step = 0.6;
    for (const { cells, m, from, at, scale: [sx, sy] = [1, 1] } of parts) for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) {
      const vx = u / s - at[0], vy = v / s - at[1]; if (vx * vx + vy * vy > 780) continue;
      let lx = 0, ly = 0;
      for (let vz = 26; vz > -26; vz -= step) {
        const x = Math.floor((m[0] * vx + m[3] * vy + m[6] * vz) / sx + from[0] + 0.001) + X0, y = Math.floor((m[1] * vx + m[4] * vy + m[7] * vz) / sy + from[1] + 0.001) + Y0, z = Math.floor((m[2] * vx + m[5] * vy + m[8] * vz) / sx + from[2] + 0.001) + Z0;
        const col = x >= 0 && y >= 0 && z >= 0 && x < NX && y < NY && z < NZ ? cells[(z * NY + y) * NX + x] : null;
        if (col) { // light by which side of the block the ray came in through
          const i = y !== ly ? 1 : x !== lx ? 0 : 2, sign = Math.sign(m[6 + i]) || 1, light = sign * (-0.4 * m[i] - 0.7 * m[3 + i] + 0.6 * m[6 + i]);
          const at1 = (v + R) * size + u + R;
          if (vz + at[2] > depth[at1]) { depth[at1] = vz + at[2]; px[at1] = tone(col, light > 0.66 ? 2 : light > 0.45 ? 1 : 0); }
          break;
        }
        lx = x; ly = y;
      }
    }
    for (let pass = 0; pass < tilted; pass++) { // turning speckles the shading; let stray pixels join their neighbours
      const was = px.slice();
      was.forEach((col, i) => {
        if (!col) return;
        const n = {}; let best = col;
        for (const d of [-size - 1, -size, -size + 1, -1, 1, size - 1, size, size + 1]) { const v = was[i + d]; if (v) n[v] = (n[v] || 0) + 1; }
        if ((n[col] || 0) > 2) return;
        for (const v in n) if (n[v] > (n[best] || 0)) best = v;
        px[i] = best;
      });
    }
    const x0 = Math.round(cx) - R, y0 = Math.round(cy) - R;
    if (outline) { c.fillStyle = outline; px.forEach((col, i) => { if (col) { const x = x0 + i % size, y = y0 + Math.floor(i / size); c.fillRect(x - 1, y, 3, 1); c.fillRect(x, y - 1, 1, 3); } }); }
    px.forEach((col, i) => { if (col) { c.fillStyle = col; c.fillRect(x0 + i % size, y0 + Math.floor(i / size), 1, 1); } });
  }

  const unit = v => { const n = Math.hypot(...v); return v.map(k => k / n); };
  const twisted = (k, m, lead = 0, glance = 0) => times(about(unit(k.axis), k.angle + lead), times(about([0, 1, 0], k.spin + glance), m));
  const turnOf = (o, spin) => { const m = pose(spin.swing, o.flip, o.roll + spin.fall, o.yaw); return o.twist ? twisted(o.twist, m) : m; };

  // On the fastest frames the board jumps too far to follow, so a half-see-through copy fills the gap behind it
  function drawSmear(c, t, rider) {
    if (t < BEAT.pop + 0.15 || t > BEAT.land) return;
    const now = loopPose(t, rider), was = loopPose(t - 0.3 / FPS, rider), none = { angle: 0, spin: 0 }, a = now.twist || none, b = was.twist || none;
    const by = Math.hypot(a.angle - b.angle, a.spin - b.spin) + Math.abs((now.flip || 0) - (was.flip || 0));
    if (by < 0.24 || by > 2) return;
    const who = RIDERS[rider.who], ghost = document.createElement('canvas'), R = Math.ceil(36 * was.s); ghost.width = ghost.height = R * 2;
    const g = ghost.getContext('2d');
    drawModel(g, [{ ...buildModel(who, was, 'deck'), m: turnOf(was, spinAt(was.flip)), from: [0, PIVOT, 0], at: [0, 0, 0] }], R, R, was.s, null);
    g.globalCompositeOperation = 'destination-out';
    for (let y = 0; y < R * 2; y++) for (let x = y % 2; x < R * 2; x += 2) g.fillRect(x, y, 1, 1);
    c.drawImage(ghost, Math.round(now.x) - R, Math.round(now.y - now.z + PIVOT * now.s) - R);
  }

  function drawRider(c, o, p, rider = run) {
    if (!o.flip && Math.abs(o.roll) < 0.14) o.roll = 0; // stay crisp on the flat
    const who = RIDERS[rider.who], w = Math.round(13 * o.s * (1 - Math.min(0.5, o.z / 90)));
    c.globalAlpha = 0.28; c.fillStyle = '#0a1020'; c.fillRect(Math.round(o.x) - w, Math.round(o.y), w * 2, Math.max(1, Math.round(2 * o.s))); c.globalAlpha = 1;
    if (o.loose) drawModel(c, [{ ...buildModel(who, o, 'board'), m: about([0.3, 0.2, 0.93], o.loose.spin), from: [0, -1, 0], at: [0, 0, 0] }], o.loose.x, o.loose.y - o.loose.z, o.s, p.outline);
    const j = o.joints || simpleJoints(o), spin = spinAt(o.flip), body = buildModel(who, o);
    const m = turnOf(o, spin), look = o.look || 0; let head = pose(spin.swing * 0.3, o.flip + spin.lead, o.roll * 0.6 + spin.fall * 0.8, o.yaw + look);
    if (o.twist) { const k = o.twist; head = twisted(k, head, k.lead, k.glance); spin.flop += k.flop; spin.sway += k.sway; }
    const n = [body.neck[0], body.neck[1] - PIVOT, body.neck[2]], at = [0, 3, 6].map(i => m[i] * n[0] + m[i + 1] * n[1] + m[i + 2] * n[2]), pop = o.pop || 0;
    if (pop) { // the head floats above, still facing us, while the body does the trick below it
      head = pose(Math.sin(pop * 5) * 0.12, 0, 0, j.yaw); spin.flop = spin.sway = 0;
      [0, -21, 0].forEach((v, i) => { at[i] += (v - at[i]) * pop; });
    }
    const cells = buildHead(who, o, { sway: j.sway + spin.sway, flop: spin.flop, bob: j.bob });
    const tall = 1 + ((j.body - 11) + (j.legs - 4) * 0.5) * 0.035, squash = [1 / Math.sqrt(tall), tall];
    drawModel(c, [{ cells: body.cells, m, from: [0, PIVOT, 0], at: [0, 0, 0] }, { cells, m: head, from: [0, 0, 0], at, scale: squash }], o.x, o.y - o.z + PIVOT * o.s, o.s, p.outline, o.flip || o.twist ? 2 : o.roll ? 1 : 0, 32 + 12 * pop);
    if (o.dazed) for (let i = 0; i < 3; i++) { const a = clock * 5 + i * TAU / 3; c.fillStyle = '#f2b632'; c.fillRect(Math.round(o.x + Math.cos(a) * 13 * o.s), Math.round(o.y - 32 * o.s + Math.sin(a) * 3), 2, 2); }
  }

  // ---- Loop ----
  let drops = 0;
  // Next rider, next trick. Each lap of the riders shifts the tricks, so everyone gets to do them all.
  // Every third run a mate follows close behind, on a different trick (wide windows only: the flight is too short to fit two on narrower ones).
  const GAP = 0.95; // seconds between the two; much less and they overlap in the air
  function nextUp() {
    run.pass++; run.who = run.pass % RIDERS.length; run.trick = (run.pass + 2 * Math.floor(run.pass / RIDERS.length)) % TRICKS.length;
    run.mate = run.pass % 3 === 2 && screenW >= 1100 ? { who: (run.who + 2) % RIDERS.length, trick: (run.trick + 15) % TRICKS.length } : null;
  }
  function newRun() { run = { t: 0, pass: 0, trick: 0, who: LOOP ? 0 : drops++ % RIDERS.length, crash: !LOOP && Math.random() < 0.25, landed: false }; }

  function spray(x, y, n, s, dir = 0) { for (let i = 0; i < n; i++) sprayBits.push({ x, y, vx: ((Math.random() - 0.5) * 60 + dir * 25) * s, vy: -(10 + Math.random() * 45) * s, life: 1 }); }

  function step(dt) {
    clock += dt; run.t += dt;
    if (LOOP && run.t >= PASS) { run.t -= PASS; nextUp(); }
    const o = poseAt(run.t);
    if (o.done) run.rest = (run.rest || 0) + dt;
    if (run.rest > 1.5) { newRun(); return; }
    if (LOOP) { loopSpray(keyTime(run.t - dt), keyTime(run.t)); if (run.mate && run.t - dt > GAP) loopSpray(keyTime(run.t - dt - GAP), keyTime(run.t - GAP)); }
    else {
      const t = run.t, tail = o.x - 12 * o.s;
      if (t > T.drop && t < T.turn) spray(o.x + 6 * o.s, o.y, 2, o.s);
      if (t > T.turn && t < T.ride) spray(o.x, o.y, 6, 0.8, -1);
      if (t > T.ride + 0.4 && t < T.lip) spray(tail, surface(tail), 5, 0.8, -2);
      if (t >= T.lip && !run.popped) { run.popped = true; spray(lip, surface(lip), 26, 0.9); }
      if (t >= T.land && !run.landed) { run.landed = true; spray(o.x - 14, o.y, run.crash ? 60 : 26, 1, -2); spray(o.x + 14, o.y, run.crash ? 40 : 18, 1, 2); }
    }
    for (const b of sprayBits) { // bursts out fast, slows in the air, and settles on the snow
      b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 110 * dt; b.vx *= Math.max(0, 1 - 2.2 * dt); b.life -= dt * 1.4;
      const ground = LOOP ? hill(b.x) : landing.y; if (b.vy > 0 && b.y > ground) { b.y = ground; b.vx = b.vy = 0; }
    }
    sprayBits = sprayBits.filter(b => b.life > 0);
  }

  // Flakes part around the cursor, get swept along when it moves, then ease back into falling
  const REACH = 42, wind = { on: false, x: 0, y: 0, vx: 0, vy: 0, at: 0 };
  function drift(dt) {
    const speed = Math.hypot(wind.vx, wind.vy), calm = Math.exp(-1.7 * dt);
    for (const f of flakes) {
      if (wind.on) {
        const dx = f.x - wind.x, dy = f.y - wind.y, d = Math.hypot(dx, dy) || 1;
        if (d < REACH) {
          const near = (1 - d / REACH) * dt, push = (70 + speed * 0.9) * near;
          f.vx = clamp(f.vx + dx / d * push + wind.vx * 2.2 * near, -110, 110); f.vy = clamp(f.vy + dy / d * push + wind.vy * 2.2 * near, -110, 110);
        }
      }
      f.vx *= calm; f.vy *= calm;
      f.x += (Math.sin(clock * 0.7 + f.p) * 1.5 + f.vx) * dt; f.y = Math.max(-4, f.y + (f.v + f.vy) * dt);
      if (f.y > H) { f.y = -1; f.x = Math.random() * W; f.vx = f.vy = 0; }
      if (f.x < 0) f.x += W; else if (f.x >= W) f.x -= W;
    }
    const fade = Math.exp(-9 * dt); wind.vx *= fade; wind.vy *= fade;
  }
  function drawSnow() { sctx.clearRect(0, 0, W, H); sctx.fillStyle = pal().flake; for (const f of flakes) sctx.fillRect(Math.floor(f.x), Math.floor(f.y), 1, 1); }
  function stir(e) {
    if (e.pointerType === 'touch') return; // a finger is scrolling, not stirring
    const x = e.clientX / P, y = e.clientY / P, dt = (e.timeStamp - wind.at) / 1000;
    if (wind.on && dt > 0 && dt < 0.2) { wind.vx += (clamp((x - wind.x) / dt, -400, 400) - wind.vx) * 0.5; wind.vy += (clamp((y - wind.y) / dt, -400, 400) - wind.vy) * 0.5; }
    Object.assign(wind, { on: true, x, y, at: e.timeStamp });
  }

  function draw() {
    const p = pal(), o = poseAt(run.t);
    ctx.drawImage(back, 0, 0);
    if (p.aurora) { // the sky moves, so put the moon, stars and mountains back in front
      drawAurora(clock); ctx.drawImage(front, 0, 0);
    }
    if (LOOP) { if (run.mate) drawSmear(ctx, keyTime(run.t - GAP), run.mate); drawSmear(ctx, keyTime(run.t), run); }
    if (run.mate && run.t > GAP) drawRider(ctx, loopPose(keyTime(run.t - GAP), run.mate), p, run.mate);
    if (!o.done) drawRider(ctx, o, p);
    ctx.fillStyle = night() ? '#e6eefc' : '#8fb0d2'; for (const b of sprayBits) { const n = b.life > 0.55 ? 2 : 1; ctx.fillRect(Math.round(b.x), Math.round(b.y), n, n); }
    drawSnow();
  }

  // Copy of the scenery with the plain sky cut out, so the aurora sits behind it
  const front = document.createElement('canvas');
  function cutSky() {
    const c = front.getContext('2d'), img = bctx.getImageData(0, 0, W, H), sky = new Set(pal().sky);
    for (let i = 0; i < img.data.length; i += 4) {
      const hex = '#' + [0, 1, 2].map(k => img.data[i + k].toString(16).padStart(2, '0')).join('');
      if (sky.has(hex)) img.data[i + 3] = 0;
    }
    c.putImageData(img, 0, 0);
  }
  function repaint() { paintBack(); if (pal().aurora) cutSky(); }

  function setup() {
    screenW = innerWidth; screenH = innerHeight; P = screenW < 600 ? 2 : 3;
    W = Math.ceil(screenW / P); H = Math.ceil(screenH / P);
    for (const c of [canvas, snow, back, front]) { c.width = W; c.height = H; }
    for (const c of [canvas, snow]) Object.assign(c.style, { width: W * P + 'px', height: H * P + 'px', imageRendering: 'pixelated' });
    const phone = screenW < 600;
    floor = H - (screenW <= 768 ? 68 / P : 0); // the menu bar sits at the bottom on small screens
    peak = { x: Math.round(W * (phone ? 0.7 : 0.87)), y: Math.round(H * 0.54) };
    big = phone ? (LOOP ? 0.9 : 0.95) : LOOP ? 1.05 : 1.35; jump = phone ? (LOOP ? 28 : 17) : LOOP ? Math.min(80, H * 0.28) : 27;
    placeJump(phone);
    const length = Math.max(72, Math.min(110, W * 0.25)); // from the top of the mound to the landing
    landing = { x: Math.round(W - Math.max(24, W * 0.075)), y: Math.round(floor * 0.965) };
    start = Math.round(landing.x - length); dip = Math.round(start + length * 0.33); lip = Math.round(start + length * 0.5);
    flakes = Array.from({ length: Math.min(160, Math.round(W / 2.8)) }, () => ({ x: Math.random() * W, y: Math.random() * H, v: 4 + Math.random() * 7, p: Math.random() * 7, vx: 0, vy: 0 }));
    sprayBits = []; repaint(); newRun();
    if (still.matches) { run.crash = false; run.t = LOOP ? BEAT.land + EXTRA + 0.1 : T.land + 1.4; } // reduced motion: one frame, arms up after the landing
  }

  let last = 0, due = 0, snowDue = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now; due += dt; snowDue += dt;
    if (snowDue >= 1 / SNOW_FPS) { drift(snowDue); snowDue = 0; drawSnow(); }
    if (due >= 1 / FPS) { step(due); due = 0; draw(); }
    requestAnimationFrame(frame);
  }

  setup();
  addEventListener('resize', () => {
    // Phone address bars change the height while scrolling; don't rebuild the scene for that.
    if (innerWidth === screenW && Math.abs(innerHeight - screenH) < 120) return;
    setup(); draw();
  });
  new MutationObserver(() => { repaint(); draw(); }).observe(document.documentElement, { attributeFilter: ['class'] });
  draw();
  if (!still.matches) {
    addEventListener('pointermove', stir, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { wind.on = false; });
    requestAnimationFrame(t => { last = t; frame(t); });
  }
})();
