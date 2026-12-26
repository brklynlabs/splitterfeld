{
// ---------- Stellschrauben: hier am Spielgefühl drehen ----------
const T = {
  turn: 4.2, thrust: 430, drag: 0.55, maxSpeed: 430,
  fireDelay: 0.17, shotSpeed: 640, shotLife: 0.85,
  rockRadius: [17, 32, 56], rockSpeed: [95, 65, 42], rockPoints: [100, 50, 20],
  gemsForPulse: 8, gemLife: 9, gemPull: 110,
  pulseRadius: 270, pulseForce: 300, pulseTime: 1.1, chargedTime: 5, chargedPull: 150, chainBonus: 50,
  extraChance: [0.07, 0.12, 0.08], extraTime: 5, extraLie: 8, // Chance je Felsgrösse, Wirkdauer, Liegezeit
  giantScale: 1.5, slowFactor: 0.4, multiAngle: 0.2,
  roundsPerLevel: 3, segmentHits: 5, coreHits: 20, bossGrowth: 0.25, // Trefferpunkte +25 % je Level
  bossSpeed: 75, bossFire: 1.35, segmentPoints: 150, bossPoints: 2000,
  guardTime: 7, guardCharge: 20, guardRadius: 32, // Schild: Wirkdauer und Ladezeit in Sekunden
  lives: 3, extraLife: 10000, shieldTime: 2.5,
  droneFromWave: 3, droneSpeed: 105, dronePoints: 250,
  gunnerFromWave: 2, gunnerSpeed: 85, gunnerHits: 3, gunnerPoints: 500, gunnerRange: 260,
  gunnerDelay: [1.8, 3], gunnerAim: 0.65, gunnerSpread: 0.07, enemyShotSpeed: 235, enemyShotLife: 2.6,
  worldArea: 620000
};

const EXTRAS = {
  multi: { name: 'Mehrfachschuss', color: '#fff1da' },
  giant: { name: 'Riesenfelsen ×2', color: '#ee9a68' },
  slow: { name: 'Zeitlupe', color: '#7fe3d6' },
  pierce: { name: 'Durchschlag', color: '#d8f25a' },
  shield: { name: 'Schutzschild', color: '#8fc7ff' }
};
const BOSSES = ['Gliederwurm', 'Ringfestung', 'Krake'];
const BOSS_LINES = ['Acht Segmente, kein Rückgrat', 'Neun Mauern, null Gastfreundschaft', 'Vier Arme, keine Umarmung'];
const BOSS_CARDS = ['#ff5c7a', '#fff1da', '#7fe3d6'];
const SKIES = [ // Farben je Level: Grund, Planet dunkel/mittel/hell, Ring, Sterne
  ['#06282d', '#0a3b41', '#0e4b51', '#115860', '#176169', '#5d9a98'],
  ['#2b1423', '#451d35', '#592643', '#6b3050', '#7a3a5c', '#b07a94'],
  ['#142238', '#1d3352', '#264268', '#2f507b', '#3a5f8d', '#7f9cc0'],
  ['#2a2212', '#43361a', '#584722', '#6a572b', '#7a6635', '#b3a06c']
];
const $ = id => document.getElementById(id);
const cv = $('c'), g = cv.getContext('2d'), TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let W = 800, H = 800, S = 1, stars = [];
let mode = 'menu', score = 0, wave = 0, lives = T.lives, gems = 0, nextLife = T.extraLife;
let ship, rocks = [], shots = [], crystals = [], drones = [], gunners = [], enemyShots = [], pickups = [], fx = {}, bits = [], rings = [], notes = [];
let shake = 0, pauseWave = 0, droneTimer = 0, gunnerTimer = 0, respawn = 0, chain = 0, chainOn = false;
let guard = 0, guardLoad = 1; // Schild: Restzeit und Ladestand (0 bis 1)
let iso = false, tilt = 0, q = 0, M = [1, 0, 0, 1], boss = null, bossOver = 0, practice = false, reached = 1, clock = 0;
const levelOf = w => Math.max(1, Math.ceil(w / T.roundsPerLevel));

let stale = true; // im Pausenbild nur neu zeichnen, wenn sich etwas ändert
let safe = { l: 0, r: 0, t: 0, b: 0 }; // Aussparungen (Kamera, Home-Balken) in Bildschirmpixeln
function resize() {
  const e = getComputedStyle($('safe')), px = k => parseFloat(e['padding' + k]) || 0;
  safe = { l: px('Left'), r: px('Right'), t: px('Top'), b: px('Bottom') };
  const w = $('stage').clientWidth || 400, h = $('stage').clientHeight || 700, d = Math.min(devicePixelRatio || 1, 2);
  const oldW = W, oldH = H;
  S = Math.sqrt(w * h / T.worldArea); W = w / S; H = h / S;
  cv.width = w * d; cv.height = h * d; S *= d;
  if (iso) { // Isometrie ist um die Bildmitte gebaut: verschieben statt strecken
    for (const o of [...shots, ...crystals, ...enemyShots, ...pickups, ...rings, ...(boss ? [boss, ...boss.parts] : []), ship]) { o.x += (W - oldW) / 2; o.y += (H - oldH) / 2; }
  } else for (const list of [rocks, shots, crystals, drones, gunners, enemyShots, pickups, ship ? [ship] : []])
    for (const o of list) { o.x *= W / oldW; o.y *= H / oldH; }
  if (boss) boss.goal = fromScreenFull(.5, .4);
  for (const n of notes) if (n.big || n.fixed) n.x = W / 2;
  stale = true;
  stars = Array.from({ length: 90 }, () => ({ x: rnd(0, W), y: rnd(0, H), r: rnd(.6, 2.2) }));
}

// ---------- Ton ----------
// Gespeicherte Werte können fehlen oder verfälscht sein: nur ganze Zahlen im erlaubten Bereich übernehmen
const int = (v, min, max) => { const n = Math.floor(Number(v)); return n >= min ? Math.min(n, max) : min; };
let ac = null, out = null, muted = false, best = 0;
try { best = int(localStorage.getItem('splitter-best'), 0, 1e9); muted = localStorage.getItem('splitter-mute') === '1'; reached = int(localStorage.getItem('splitter-level'), 1, 999); } catch {}
function sound(type, from, to, len, vol) {
  if (muted || !ac) return;
  const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime;
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(v).connect(out); o.start(); o.stop(t + len);
}
function wakeAudio() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createDynamicsCompressor(); out.threshold.value = -18; out.ratio.value = 12; // begrenzt viele gleichzeitige Töne
      out.connect(ac.destination);
    }
    ac.resume()?.catch(() => {});
  } catch { ac = null; }
}

// ---------- Welt mit umlaufenden Rändern ----------
// Kamera: tilt 0 = von oben, 1 = isometrisch (45° gedreht, gestaucht). Die Spiellogik bleibt eben.
function setTilt(t) {
  tilt = t; q = t * t * (3 - 2 * t);
  const a = q * Math.PI / 4, sx = 1 + q * .2247, sy = sx * (1 - q * .4226);
  M = [Math.cos(a) * sx, Math.sin(a) * sy, -Math.sin(a) * sx, Math.cos(a) * sy];
}
const P = (x, y, z = 0) => { x -= W / 2; y -= H / 2; return [W / 2 + M[0] * x + M[2] * y, H / 2 + M[1] * x + M[3] * y - z * q]; };
const toPlane = (x, y) => { const d = M[0] * M[3] - M[1] * M[2]; return [(M[3] * x - M[2] * y) / d, (M[0] * y - M[1] * x) / d]; };
const fromScreen = (x, y) => { const [a, b] = toPlane(x - W / 2, y - H / 2); return { x: a + W / 2, y: b + H / 2 }; };
// In der Arena gibt es keine umlaufenden Ränder: Schüsse verschwinden, alles andere stoppt
function bound(o) {
  const [x, y] = P(o.x, o.y);
  if (o.free) { if (x < -30 || x > W + 30 || y < -30 || y > H + 30) o.t = 0; return; }
  const u = W / (cv.clientWidth || W);
  const cx = Math.max(26 + safe.l * u, Math.min(W - 26 - safe.r * u, x)), cy = Math.max(110 + safe.t * u, Math.min(H - 26 - safe.b * u, y));
  if (cx === x && cy === y) return;
  Object.assign(o, fromScreen(cx, cy));
  let vx = M[0] * o.vx + M[2] * o.vy, vy = M[1] * o.vx + M[3] * o.vy;
  if (cx !== x) vx = 0; if (cy !== y) vy = 0;
  [o.vx, o.vy] = toPlane(vx, vy);
}
const wrap = o => { if (iso) return bound(o); o.x = (o.x % W + W) % W; o.y = (o.y % H + H) % H; };
const move = (o, dt) => { o.x += o.vx * dt; o.y += o.vy * dt; wrap(o); };
function delta(a, b) {
  let x = b.x - a.x, y = b.y - a.y;
  if (iso) return { x, y, d: Math.hypot(x, y) || .001 };
  if (x > W / 2) x -= W; else if (x < -W / 2) x += W;
  if (y > H / 2) y -= H; else if (y < -H / 2) y += H;
  return { x, y, d: Math.hypot(x, y) || .001 };
}

function makeRock(size, x, y, vx, vy) {
  const n = 9 + size * 2;
  return {
    size, x, y, vx, vy, r: T.rockRadius[size], base: T.rockRadius[size], extra: Math.random() < T.extraChance[size], a: rnd(0, TAU), spin: rnd(-1, 1), charged: 0,
    pts: Array.from({ length: n }, (_, i) => { const k = rnd(.82, 1.1), w = i / n * TAU; return [Math.cos(w) * k, Math.sin(w) * k]; }),
    holes: Array.from({ length: size + 1 }, () => [rnd(-.5, .5), rnd(-.5, .5), rnd(.1, .22)])
  };
}
function newShip() {
  let at = { x: W / 2, y: H / 2 };
  if (iso && boss) { // möglichst weit weg vom Endgegner
    const spots = [[.5, .85], [.15, .75], [.85, .7], [.15, .3], [.85, .3]].map(p => fromScreen(W * p[0], H * p[1]));
    const gap = p => Math.min(...boss.parts.filter(b => !b.dead).map(b => Math.hypot(b.x - p.x, b.y - p.y)));
    at = spots.sort((a, b) => gap(b) - gap(a))[0];
  }
  return { ...at, vx: 0, vy: 0, a: -Math.PI / 2, r: 13, cool: 0, shield: T.shieldTime, burn: false };
}
function startWave() {
  wave++; droneTimer = 8; gunnerTimer = 5;
  for (let i = 0; i < Math.min(3 + wave, 11); i++) {
    let p; do p = { x: rnd(0, W), y: rnd(0, H) }; while (delta(p, ship).d < 210);
    const a = rnd(0, TAU), v = T.rockSpeed[2] * (1 + wave * .06);
    rocks.push(makeRock(2, p.x, p.y, Math.cos(a) * v, Math.sin(a) * v));
  }
  if (!practice && levelOf(wave) > reached) { reached = levelOf(wave); try { localStorage.setItem('splitter-level', reached); } catch {} }
  notes.push({ x: W / 2, y: H * .3, text: `Level ${levelOf(wave)} · Runde ${(wave - 1) % T.roundsPerLevel + 1}`, t: 1.6, big: true });
}
function newGame(from) {
  iso = false; setTilt(0); boss = null; bossOver = 0; practice = !!from?.practice;
  score = int(from?.score, 0, 1e9); wave = int(from?.wave, 1, 2997) - 1; lives = int(from?.lives ?? T.lives, 1, 99);
  gems = int(from?.gems, 0, T.gemsForPulse); nextLife = (Math.floor(score / T.extraLife) + 1) * T.extraLife;
  rocks = []; shots = []; crystals = []; drones = []; gunners = []; enemyShots = []; pickups = []; fx = {}; bits = []; rings = []; notes = [];
  respawn = 0; pauseWave = 0; chain = 0; chainOn = false; guard = 0; guardLoad = 1; ship = newShip();
  if (from?.boss) { wave++; startBoss(); } else startWave();
}

// ---------- Endgegner ----------
function startBoss() {
  const level = levelOf(wave), kind = (level - 1) % 3, grow = 1 + (level - 1) * T.bossGrowth;
  iso = true; pauseWave = 0;
  const at = { x: W / 2, y: H / 2 };
  const part = (type, r, h, extra) => { const hp = Math.round((type === 'core' ? T.coreHits : T.segmentHits) * grow * (kind === 1 ? 1.4 : 1)); return { ...at, type, r, h, hp, max: hp, a: 0, flash: 0, aim: 0, ...extra }; };
  const parts = [part('core', kind ? 34 : 27, kind ? 44 : 34, {})];
  if (kind === 0) for (let i = 0; i < 8; i++) parts.push(part(i % 3 === 1 ? 'gun' : 'plate', 21, 26, {}));
  if (kind === 1) for (let i = 0; i < 9; i++) parts.push(part(i % 3 === 0 ? 'gun' : 'plate', 24, 30, { slot: i / 9 * TAU }));
  if (kind === 2) for (let arm = 0; arm < 4; arm++) for (let i = 0; i < 3; i++) parts.push(part(i === 2 ? 'gun' : 'plate', 21 - i * 2, 28 - i * 3, { arm, i }));
  boss = { kind, level, name: BOSSES[kind], parts, ...at, vx: 0, vy: 0, a: 0, t: 0, fire: 2.2, goal: null };
  boss.goal = fromScreenFull(.5, W > H ? .42 : .32);
  shots = []; enemyShots = []; rings = []; notes = [];
  boss.scene = { t: calm ? SCENE.roar - .1 : 0, done: new Set(), flip: Math.floor((level - 1) / 3) % 2 === 1, hole: 0 };
  chainOn = false;
  // Bei reduzierter Bewegung startet der Auftritt kurz vor dem Ende: Verpasstes nicht nachholen
  boss.scene.silent = true; poseScene(); boss.scene.silent = false;
}

// ---------- Auftritt des Endgegners ----------
// Zeitmarken in Sekunden: Kamera kippt, Endgegner baut sich auf, brüllt, Namensschild, Ende
const SCENE = { tilt: 1.1, roar: 3.6, card: 3.75, out: 4.9, end: 5.4, skipFrom: .8 };
const part01 = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ease = k => k * k * (3 - 2 * k);
const spring = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; // schwingt leicht über
function cue(name, at, fn) { const c = boss.scene; if (c.t >= at && !c.done.has(name)) { c.done.add(name); if (!c.silent) fn(); } }
const holeSpot = () => fromScreenFull(boss.scene.flip ? .15 : .85, W > H ? .8 : .72);

function poseScene() {
  const b = boss, c = b.scene, t = c.t, core = b.parts[0], limbs = b.parts.slice(1), dust = SKIES[(levelOf(wave) - 1) % SKIES.length][5];
  b.x = b.goal.x; b.y = b.goal.y;
  if (b.kind === 0) {
    // Gliederwurm: bricht aus dem Boden, springt im Bogen und schlängelt zum Startplatz
    const h = holeSpot(), dx = b.goal.x - h.x, dy = b.goal.y - h.y, L = Math.hypot(dx, dy), leap = L * .62, head = L * (part01(t, 1.55, 3.4) ** .85);
    c.hole = ease(part01(t, 1.1, 1.55)) * (1 - ease(part01(t, 3.1, 3.6)));
    const at = d => { const k = d / L, w = Math.sin(k * TAU) * 46 * part01(d, 0, 80); return [h.x + dx * k - dy / L * w, h.y + dy * k + dx / L * w]; };
    b.parts.forEach((p, i) => {
      const d = head - i * 39, u = Math.max(0, d), [x, y] = at(u), [x2, y2] = at(u + 4);
      p.x = x; p.y = y; p.a = Math.atan2(y2 - y, x2 - x); p.hide = t < 1.55 || d <= 0 && t < SCENE.roar;
      p.lift = u < leap ? Math.sin(u / leap * Math.PI) * 170 : 0; p.grow = .35 + .65 * part01(u, 0, 40);
      cue('up' + i, 1.55 + (p.hide ? 99 : 0), () => { burst(h.x, h.y, i % 2 ? dust : '#d9744a', 9, 210); shake = Math.max(shake, i ? 4 : 11); });
      cue('down' + i, u >= leap ? 0 : 99, () => { burst(p.x, p.y, dust, 7, 170); shake = Math.max(shake, i ? 4 : 9); sound('triangle', 110 - i * 5, 40, .16, i ? .1 : .22); });
    });
    b.x = core.x; b.y = core.y;
    cue('crack', 1.1, () => { shake = 6; sound('sawtooth', 45, 90, .5, .2); burst(h.x, h.y, dust, 14, 120); });
    cue('jump', 1.55, () => sound('sawtooth', 90, 420, .6, .16));
  } else if (b.kind === 1) {
    // Ringfestung: Segmente fallen einzeln vom Himmel, der Kern rammt sich zuletzt in die Mitte
    b.a = ease(part01(t, 1.1, SCENE.end)) * .9; placeParts(b); core.a = b.a;
    b.parts.forEach((p, i) => {
      const n = c.flip ? limbs.length - i : i - 1, hit = i ? 1.45 + n * .16 : 3.3, fall = i ? .34 : .4, k = part01(t, hit - fall, hit);
      p.hide = t < hit - fall; p.lift = 950 * (1 - k * k); p.squash = t < hit ? 0 : .32 * (1 - part01(t, hit, hit + .22));
      cue('hit' + i, hit, () => { burst(p.x, p.y, dust, i ? 10 : 34, i ? 190 : 330); shake = i ? 6 : 17; sound('triangle', i ? 150 - n * 7 : 90, 32, i ? .2 : .6, i ? .18 : .3); });
    });
  } else {
    // Krake: Licht aus, ein Auge öffnet sich, dann schnellen die Arme einzeln heraus
    b.a = (c.flip ? -1 : 1) * ease(part01(t, 2.1, SCENE.end)) * .5; b.t = t;
    b.reach = [0, 1, 2, 3].map(arm => { const at = 2.25 + (c.flip ? 3 - arm : arm) * .24; cue('arm' + arm, at, () => { sound('sawtooth', 200 + arm * 40, 620 + arm * 60, .22, .1); shake = Math.max(shake, 6); burst(b.x, b.y, '#ff5c7a', 9, 260); }); return spring(part01(t, at, at + .42)); });
    placeParts(b); core.a = b.a; core.hide = t < 1;
    for (const p of limbs) { p.grow = Math.min(1, b.reach[p.arm]); p.hide = b.reach[p.arm] <= 0; }
    cue('dark', 1, () => sound('sine', 120, 38, 1, .22));
    cue('eye', 1.35, () => sound('sine', 240, 300, .5, .1));
    cue('light', 2.1, () => { shake = 10; sound('square', 90, 60, .25, .14); });
  }
}
function stepScene(dt) {
  const b = boss, c = b.scene; c.t += dt;
  setTilt(calm ? 1 : Math.min(1, c.t / SCENE.tilt));
  // Das Schiff fliegt selbst auf Position und dreht sich zum Gegner
  const to = delta(ship, fromScreenFull(W > H ? .22 : .4, W > H ? .72 : .78)), m = Math.min(to.d, Math.min(420, to.d * 3) * dt);
  ship.x += to.x / to.d * m; ship.y += to.y / to.d * m; ship.vx = ship.vy = 0; ship.burn = to.d > 25; ship.shield = 0;
  const d = delta(ship, b.goal), turn = Math.atan2(to.d > 60 ? to.y : d.y, to.d > 60 ? to.x : d.x) - ship.a;
  ship.a += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 7);
  for (const at of [.05, .42, .79]) cue('siren' + at, at, () => { if (c.t < 1.2) sound('square', 520, 390, .3, .07); });
  poseScene();
  cue('roar', SCENE.roar, () => {
    shake = 18; sound('sawtooth', [170, 80, 260][b.kind], [45, 40, 60][b.kind], 1.1, .26); sound('square', [120, 60, 390][b.kind], 35, .9, .1);
    burst(b.x, b.y, BOSS_CARDS[b.kind], 40, 420);
  });
  if (c.t >= SCENE.end) endScene();
}
function endScene() {
  const b = boss; b.scene.t = SCENE.end; b.scene.silent = true; setTilt(1); poseScene();
  for (const p of b.parts) { p.lift = 0; p.grow = 1; p.squash = 0; p.hide = false; }
  const core = b.parts[0]; b.x = core.x; b.y = core.y; b.vx = Math.cos(core.a) * 40; b.vy = Math.sin(core.a) * 40;
  b.scene = null; b.reach = null; b.fire = 1.6; ship.shield = Math.max(2, fx.shield || 0, guard); ship.burn = false;
  Object.assign(ship, fromScreenFull(W > H ? .22 : .4, W > H ? .72 : .78)); bound(ship);
}
const canSkip = () => mode === 'play' && boss?.scene && (boss.scene.t > SCENE.skipFrom || calm);
// Zielpunkte werden für die fertig gekippte Ansicht berechnet, auch während die Kamera noch schwenkt
function fromScreenFull(fx, fy) { const old = tilt; setTilt(1); const p = fromScreen(W * fx, H * fy); setTilt(old); return p; }
const bossOpen = () => boss.parts.every(p => p.type === 'core' || p.dead);
function hitPart(p, damage) {
  if (p.dead) return;
  if (p.type === 'core' && !bossOpen()) { sound('square', 1400, 900, .05, .04); p.ping = .15; return; }
  p.hp -= damage; p.flash = .08;
  if (p.hp > 0) { sound('square', 240, 140, .06, .06); return; }
  p.dead = true; shake = Math.max(shake, 8);
  burst(p.x, p.y, '#ff5c7a', 22, 230); burst(p.x, p.y, '#fff1da', 8, 150); sound('sawtooth', 260, 35, .45, .16);
  if (p.type === 'core') {
    for (let i = 0; i < 5; i++) burst(p.x + rnd(-40, 40), p.y + rnd(-40, 40), ['#ff5c7a', '#d8f25a', '#fff1da'][i % 3], 26, 340);
    shake = 18; enemyShots = []; bossOver = 2.4; lives++;
    addScore(T.bossPoints * boss.level); sound('triangle', 220, 880, 1, .2);
    notes.push({ x: W / 2, y: H * .3, text: 'Besiegt', t: 2.2, big: true }, { x: W / 2, y: H * .3 + 44, text: `+${T.bossPoints * boss.level} und ein Schiff`, t: 2.2, fixed: true });
    return;
  }
  addScore(T.segmentPoints, p.x, p.y, '+' + T.segmentPoints);
  crystals.push({ x: p.x, y: p.y, vx: rnd(-40, 40), vy: rnd(-40, 40), t: T.gemLife, a: 0 });
  const left = boss.parts.filter(b => !b.dead).length - 1;
  if (left && left % 3 === 0) {
    const kinds = Object.keys(EXTRAS).filter(k => k !== 'giant'); // ohne Felsen wirkungslos
    pickups.push({ x: p.x, y: p.y, vx: 0, vy: 0, t: T.extraLie, kind: kinds[Math.floor(Math.random() * kinds.length)] });
  }
  if (!left) { boss.fire = 1.6; notes.push({ x: W / 2, y: H * .3, text: 'Kern offen', t: 1.6, big: true }); sound('sine', 330, 990, .5, .16); }
}
function bossShot(p, a, speed = 1) {
  const c = Math.cos(a), n = Math.sin(a), v = T.enemyShotSpeed * speed;
  enemyShots.push({ x: p.x + c * (p.r + 6), y: p.y + n * (p.r + 6), vx: c * v, vy: n * v, t: 5, free: true });
}
// Segmente von Festung und Krake hängen starr am Kern
function placeParts(b) {
  const core = b.parts[0]; core.x = b.x; core.y = b.y;
  for (const p of b.parts) if (p !== core) {
    if (b.kind === 1) { p.a = b.a + p.slot; const R = 100 + Math.sin(b.t * 1.1) * 14; p.x = b.x + Math.cos(p.a) * R; p.y = b.y + Math.sin(p.a) * R; }
    else {
      let x = b.x, y = b.y, a = b.a + p.arm * TAU / 4;
      for (let i = 0; i <= p.i; i++) { a += Math.sin(b.t * 1.5 + p.arm * 1.7 - i * .8) * .38; const l = (i ? 42 : 56) * (b.reach?.[p.arm] ?? 1); x += Math.cos(a) * l; y += Math.sin(a) * l; }
      p.x = x; p.y = y; p.a = a;
    }
  }
}
function stepBoss(dt) {
  const b = boss, core = b.parts[0], open = bossOpen(), alive = b.parts.filter(p => !p.dead);
  b.t += dt;
  for (const p of b.parts) { p.flash -= dt; if (p.ping > 0) p.ping -= dt; }
  if (core.dead) return;
  // Bewegung: wechselnde Ziele, nach dem Verlust aller Segmente schneller
  const to = delta(b, b.goal), v = T.bossSpeed * [1.7, .6, .75][b.kind] * (open ? 1.45 : 1) * (1 + b.level * .04);
  if (to.d < 40) b.goal = b.kind === 0 && Math.random() < .4 && !respawn ? { x: ship.x, y: ship.y } : fromScreenFull(rnd(.2, .8), b.kind ? (W > H ? rnd(.4, .65) : rnd(.25, .6)) : rnd(.2, .85));
  b.vx += (to.x / to.d * v - b.vx) * Math.min(1, dt * 2); b.vy += (to.y / to.d * v - b.vy) * Math.min(1, dt * 2);
  b.x += b.vx * dt; b.y += b.vy * dt; core.x = b.x; core.y = b.y;
  if (b.kind === 0) {
    core.a = Math.atan2(b.vy, b.vx);
    let prev = core;
    for (const p of b.parts) if (p !== core && !p.dead) {
      const d = delta(p, prev), gap = d.d - (p.r + prev.r) * .92;
      if (gap > 0 || gap < -4) { const m = Math.max(-v * dt, Math.min(gap, v * 2.2 * dt)); p.x += d.x / d.d * m; p.y += d.y / d.d * m; }
      p.a = Math.atan2(d.y, d.x); prev = p;
    }
  } else {
    b.a += dt * (b.kind === 1 ? .55 : .28);
    core.a = b.a; placeParts(b);
  }
  // Schüsse: immer ein Geschütz nach dem anderen, mit Ziellinie. Zuletzt feuert der Kern selbst.
  for (const p of alive) if (p.aim > 0 && (p.aim -= dt) <= 0) {
    p.aim = 0;
    if (respawn) continue;
    if (open) {
      if (b.kind === 1) for (let i = 0; i < 10; i++) bossShot(p, p.dir + i / 10 * TAU, .8);
      else for (const o of b.kind ? [-.5, -.25, 0, .25, .5] : [-.25, 0, .25]) bossShot(p, p.dir + o);
    } else bossShot(p, p.dir);
    sound('sawtooth', 400, 120, .16, .08);
  }
  if (!respawn && (b.fire -= dt) <= 0) {
    const guns = alive.filter(p => p.type === 'gun'), p = guns.length ? guns[Math.floor(Math.random() * guns.length)] : open ? core : null;
    b.fire = T.bossFire * (b.kind === 1 ? .65 : 1) * (open ? 1.25 : 1) * Math.max(.6, 1 - b.level * .05);
    if (p) { const d = delta(p, ship); p.dir = Math.atan2(d.y, d.x) + rnd(-.06, .06); p.aim = T.gunnerAim; }
  }
  if (!respawn && ship.shield <= 0 && alive.some(p => delta(p, ship).d < p.r * .9 + ship.r * .7)) crash();
}

function burst(x, y, color, n, speed) {
  for (let i = 0; i < n && bits.length < 260; i++) {
    const a = rnd(0, TAU), v = rnd(.2, 1) * speed;
    bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: rnd(.3, .8), r: rnd(1.5, 4.5), color });
  }
}
function addScore(n, x, y, label) {
  score += n;
  if (label) notes.push({ x, y, text: label, t: .9 });
  while (score >= nextLife) { nextLife += T.extraLife; lives++; notes.push({ x: W / 2, y: H * .4, text: 'Extraschiff', t: 1.5, big: true }); }
}
function breakRock(k, chained) {
  if (k.dead) return;
  k.dead = true;
  if (chained) chain++;
  burst(k.x, k.y, '#d9744a', 6 + k.size * 6, 170);
  shake = Math.max(shake, k.size * 2);
  sound('triangle', 170 - k.size * 40, 40, .2 + k.size * .08, .18);
  const points = (T.rockPoints[k.size] + (chained ? T.chainBonus : 0)) * (fx.giant > 0 ? 2 : 1);
  addScore(points, k.x, k.y, chained ? 'Kette +' + points : '');
  if (k.extra) {
    const kinds = Object.keys(EXTRAS);
    pickups.push({ x: k.x, y: k.y, vx: k.vx * .3, vy: k.vy * .3, t: T.extraLie, kind: kinds[Math.floor(Math.random() * kinds.length)] });
  }
  if (k.size) for (let i = 0; i < 2; i++) {
    const a = rnd(0, TAU), v = T.rockSpeed[k.size - 1] * rnd(.7, 1.3) * (1 + wave * .05);
    const n = makeRock(k.size - 1, k.x + Math.cos(a) * k.r * .4, k.y + Math.sin(a) * k.r * .4, k.vx * .5 + Math.cos(a) * v, k.vy * .5 + Math.sin(a) * v);
    // Splitter erben die Ladung kurz verzögert, sonst zerfällt alles im selben Moment
    if (chained) { n.charged = k.charged * .7; n.wait = .25; }
    n.r = Math.min(n.base * T.giantScale, n.base * k.r / k.base);
    rocks.push(n);
  }
  if (!k.size || Math.random() < .3) crystals.push({ x: k.x, y: k.y, vx: k.vx * .3, vy: k.vy * .3, t: T.gemLife, a: rnd(0, TAU) });
}
// Gleiches Extra nochmals: Uhr zurück auf 5 Sekunden, nie darüber
function takeExtra(p) {
  p.t = 0; fx[p.kind] = T.extraTime;
  if (p.kind === 'shield') ship.shield = Math.max(ship.shield, T.extraTime);
  notes.push({ x: p.x, y: p.y - 26, text: EXTRAS[p.kind].name, t: 1.3 });
  burst(p.x, p.y, EXTRAS[p.kind].color, 14, 160); sound('triangle', 440, 1320, .28, .16);
}
function raiseGuard() {
  if (mode !== 'play' || boss?.scene || respawn || guard > 0 || guardLoad < 1) return;
  guard = T.guardTime; guardLoad = 0; ship.shield = Math.max(ship.shield, guard);
  burst(ship.x, ship.y, '#8fc7ff', 16, 200); sound('sine', 260, 780, .35, .16);
}
// Lädt erst, wenn der Schild erloschen ist. Während Pause und Auftritt steht die Uhr.
function stepGuard(dt) {
  if (guard > 0) {
    guard = Math.max(0, guard - dt);
    if (!guard) sound('sine', 520, 180, .3, .12);
  } else if (guardLoad < 1) {
    guardLoad = Math.min(1, guardLoad + dt / T.guardCharge);
    if (guardLoad === 1) sound('sine', 440, 660, .2, .1);
  }
}
function drawGuard() {
  if (guard <= 0 || guard < 1.5 && guard * 6 % 1 < .4) return; // blinkt kurz vor dem Ende
  const R = T.guardRadius + (calm ? 0 : Math.sin(clock * 6));
  g.globalAlpha = .2; disc(0, 0, R, '#8fc7ff');
  g.globalAlpha = .95; g.strokeStyle = '#8fc7ff'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke();
  g.globalAlpha = .7; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, R - 6, Math.PI * 1.08, Math.PI * 1.42); g.stroke();
  g.globalAlpha = 1;
}
function firePulse() {
  if (mode !== 'play' || boss?.scene || respawn || gems < T.gemsForPulse) return;
  gems = 0; shake = 9;
  rings.push({ x: ship.x, y: ship.y, t: 0, hit: new Set() }); chain = 0; chainOn = true;
  sound('sawtooth', 320, 35, T.pulseTime, .2);
}
const ringRadius = r => T.pulseRadius * Math.sqrt(Math.min(1, r.t));
// Die Front läuft nach aussen und wirkt erst, wenn sie etwas erreicht
function stepPulse(r) {
  const R = ringRadius(r), fresh = (o, extra) => !o.dead && !r.hit.has(o) && delta(r, o).d < R + extra && r.hit.add(o);
  for (const k of rocks) if (fresh(k, k.r * .5)) {
    const d = delta(r, k), f = T.pulseForce * (1 - d.d / (T.pulseRadius * 1.6)) / (1 + k.size * .5);
    k.vx += d.x / d.d * f; k.vy += d.y / d.d * f; k.charged = T.chargedTime;
  }
  if (boss) for (const p of boss.parts) if (fresh(p, 0)) hitPart(p, 3);
  for (const e of drones) if (fresh(e, 0)) killDrone(e);
  for (const e of gunners) if (fresh(e, 0)) hitGunner(e, 2);
  for (const s of enemyShots) if (delta(r, s).d < R) s.t = 0;
}
// Aufgeladene Felsen ziehen den nächsten Felsen an, sonst fliegen sie meist aneinander vorbei
function seekRock(k, dt) {
  let near = null, dist = 260;
  for (const o of rocks) if (o !== k && !o.dead) { const d = delta(k, o); if (d.d < dist) { dist = d.d; near = d; } }
  if (near) { k.vx += near.x / near.d * T.chargedPull * dt; k.vy += near.y / near.d * T.chargedPull * dt; }
}
function hitGunner(e, damage) {
  if (e.dead) return;
  e.hp -= damage; e.flash = .12;
  if (e.hp > 0) { burst(e.x, e.y, '#ffb3c1', 6, 140); sound('square', 260, 150, .08, .07); return; }
  e.dead = true; shake = Math.max(shake, 7); burst(e.x, e.y, '#ff5c7a', 30, 240);
  addScore(T.gunnerPoints, e.x, e.y, '+' + T.gunnerPoints); sound('sawtooth', 300, 35, .5, .16);
  for (let i = 0; i < 2; i++) crystals.push({ x: e.x, y: e.y, vx: rnd(-50, 50), vy: rnd(-50, 50), t: T.gemLife, a: 0 });
}
// Hält Abstand, umkreist das Schiff, kündigt jeden Schuss mit einer Ziellinie an
function stepGunner(e, dt) {
  const d = delta(e, ship), nx = d.x / d.d, ny = d.y / d.d, v = T.gunnerSpeed + wave * 3;
  const pull = Math.max(-1, Math.min(1, (d.d - T.gunnerRange) / 80));
  e.vx += ((nx * pull - ny * e.side * .7) * v - e.vx) * dt * 1.6;
  e.vy += ((ny * pull + nx * e.side * .7) * v - e.vy) * dt * 1.6;
  if (e.aim > 0) { const b = Math.exp(-7 * dt); e.vx *= b; e.vy *= b; } // steht beim Zielen fast still
  e.flash -= dt; move(e, dt);
  if (respawn) { e.aim = 0; e.cool = Math.max(e.cool, 1.5); return; }
  if (e.aim > 0) {
    e.aim -= dt;
    if (e.aim <= 0) {
      e.aim = 0; e.cool = rnd(...T.gunnerDelay) * Math.max(.6, 1 - wave * .03); e.side = Math.random() < .5 ? -1 : 1;
      const c = Math.cos(e.a), s = Math.sin(e.a);
      enemyShots.push({ x: e.x + c * 24, y: e.y + s * 24, vx: c * T.enemyShotSpeed, vy: s * T.enemyShotSpeed, t: T.enemyShotLife, free: true });
      sound('sawtooth', 420, 130, .16, .08);
    }
    return; // Zielrichtung bleibt fixiert: Ausweichen lohnt sich
  }
  const lead = d.d / T.enemyShotSpeed * .5;
  const want = Math.atan2(d.y + ship.vy * lead, d.x + ship.vx * lead) - e.a;
  e.a += Math.max(-3 * dt, Math.min(3 * dt, Math.atan2(Math.sin(want), Math.cos(want))));
  if ((e.cool -= dt) <= 0) { e.aim = T.gunnerAim; e.a += rnd(-T.gunnerSpread, T.gunnerSpread); }
}
function killDrone(e) {
  if (e.dead) return;
  e.dead = true; burst(e.x, e.y, '#ff5c7a', 18, 220);
  addScore(T.dronePoints, e.x, e.y, '+' + T.dronePoints); sound('square', 500, 60, .3, .1);
}
function crash() {
  if (ship.shield > 0 || respawn) return;
  burst(ship.x, ship.y, '#fff1da', 34, 260); shake = 14; sound('sawtooth', 140, 25, .8, .25);
  lives--; respawn = 1.5; fx = {};
}

// ---------- Eingabe ----------
const keys = {}, stick = { id: null, x: 0, y: 0, dx: 0, dy: 0 };
let touchFire = false;
function readInput(dt) {
  if (keys.ArrowLeft || keys.KeyA) ship.a -= T.turn * dt;
  if (keys.ArrowRight || keys.KeyD) ship.a += T.turn * dt;
  let push = keys.ArrowUp || keys.KeyW ? 1 : 0;
  const len = Math.hypot(stick.dx, stick.dy);
  if (stick.id !== null && len > 10) {
    const [px, py] = toPlane(stick.dx, stick.dy); // Fingerrichtung gilt auf dem Bildschirm, auch isometrisch
    let d = Math.atan2(py, px) - ship.a;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    ship.a += Math.max(-1, Math.min(1, d * 6)) * T.turn * 1.9 * dt;
    if (len > 34) push = Math.min(1, (len - 24) / 36);
  }
  ship.burn = push > 0;
  ship.vx += Math.cos(ship.a) * T.thrust * push * dt; ship.vy += Math.sin(ship.a) * T.thrust * push * dt;
  const f = Math.exp(-T.drag * dt), v = Math.hypot(ship.vx, ship.vy), cap = v > T.maxSpeed ? T.maxSpeed / v : 1;
  ship.vx *= f * cap; ship.vy *= f * cap;
  ship.cool -= dt;
  if ((keys.Space || touchFire) && ship.cool <= 0) {
    ship.cool = T.fireDelay;
    for (const o of fx.multi > 0 ? [-T.multiAngle, 0, T.multiAngle] : [0]) {
      const c = Math.cos(ship.a + o), s = Math.sin(ship.a + o);
      shots.push({ x: ship.x + c * 18, y: ship.y + s * 18, vx: ship.vx * .5 + c * T.shotSpeed, vy: ship.vy * .5 + s * T.shotSpeed, t: T.shotLife, free: true, pierce: fx.pierce > 0, wait: 0 });
    }
    sound('square', 760, 220, .09, .045);
  }
}

// ---------- Spielschritt ----------
function step(dt) {
  if (boss?.scene) return stepScene(dt);
  for (const k in fx) fx[k] = Math.max(0, fx[k] - dt);
  stepGuard(dt);
  const wd = fx.slow > 0 ? dt * T.slowFactor : dt; // Zeitlupe bremst alles ausser dem Schiff
  if (respawn) {
    respawn -= dt;
    if (respawn <= 0) { respawn = 0; if (lives <= 0) return gameOver(); ship = newShip(); }
  } else { readInput(dt); move(ship, dt); ship.shield -= dt; }

  for (const r of rings) stepPulse(r);
  if (iso) {
    const goal = bossOver ? 0 : 1;
    if (bossOver > 1) bossOver -= dt; // kurzer Moment für die Trümmer, dann schwenkt die Kamera zurück
    else if (tilt !== goal) { setTilt(calm ? goal : Math.max(0, Math.min(1, tilt + (goal ? dt : -dt) / 1.3))); bound(ship); }
    if (bossOver && bossOver <= 1 && tilt === 0) {
      iso = false; boss = null; bossOver = 0; wrap(ship);
      if (practice) return gameOver(true);
      startWave(); ship.shield = Math.max(ship.shield, 2);
    } else stepBoss(wd);
  }
  for (const s of shots) { move(s, dt); s.t -= dt; s.wait -= dt; }
  for (const k of rocks) {
    move(k, wd); k.a += k.spin * wd;
    k.r += (k.base * (fx.giant > 0 ? T.giantScale : 1) - k.r) * Math.min(1, dt * 4);
    if (k.wait > 0) k.wait -= wd; else if (k.charged) { k.charged = Math.max(0, k.charged - wd); seekRock(k, wd); }
  }
  if (chainOn && !rings.length && !rocks.some(k => k.charged)) {
    chainOn = false;
    if (chain) notes.push({ x: W / 2, y: H * .35, text: 'Kette ×' + chain, t: 1.8, big: true });
  }
  for (const s of shots) {
    if (boss) for (const p of boss.parts) if (!p.dead && s.t > 0 && s.wait <= 0 && delta(s, p).d < p.r + 5) {
      if (s.pierce) s.wait = .07; else s.t = 0;
      burst(s.x, s.y, '#fff1da', 3, 110); hitPart(p, 1);
    }
    for (const k of rocks) if (!k.dead && s.t > 0 && s.wait <= 0 && delta(s, k).d < k.r + 3) {
      if (s.pierce) s.wait = .07; else s.t = 0; // kurze Pause, sonst trifft der Schuss sofort die eigenen Splitter
      breakRock(k);
    }
    for (const e of drones) if (!e.dead && s.t > 0 && delta(s, e).d < e.r + 4) { s.t = 0; killDrone(e); }
    for (const e of gunners) if (!e.dead && s.t > 0 && delta(s, e).d < e.r + 4) { s.t = 0; hitGunner(e, 1); }
  }
  // Nur aufgeladene Felsen zerschlagen sich gegenseitig
  const count = rocks.length;
  for (let i = 0; i < count; i++) for (let j = i + 1; j < count; j++) {
    const a = rocks[i], b = rocks[j];
    if (a.dead || b.dead || a.wait > 0 || b.wait > 0 || !(a.charged || b.charged)) continue;
    if (delta(a, b).d < (a.r + b.r) * .88) { a.charged ||= b.charged; b.charged ||= a.charged; breakRock(a, true); breakRock(b, true); }
  }
  for (const c of crystals) {
    c.t -= dt; c.a += dt * 2;
    if (!respawn) {
      const d = delta(c, ship);
      if (d.d < T.gemPull) { c.vx += d.x / d.d * 900 * dt; c.vy += d.y / d.d * 900 * dt; }
      if (d.d < 24) {
        c.t = 0; addScore(10);
        if (gems < T.gemsForPulse && ++gems === T.gemsForPulse) { notes.push({ x: ship.x, y: ship.y - 34, text: 'Druckwelle bereit', t: 1.2 }); sound('sine', 520, 1040, .3, .14); }
        else sound('sine', 700 + gems * 60, 900 + gems * 60, .1, .09);
      }
    }
    move(c, dt);
  }
  for (const p of pickups) {
    p.t -= dt;
    if (!respawn) {
      const d = delta(p, ship);
      if (d.d < T.gemPull) { p.vx += d.x / d.d * 700 * dt; p.vy += d.y / d.d * 700 * dt; }
      if (d.d < 30 && p.t > 0) takeExtra(p);
    }
    move(p, dt);
  }
  pickups = pickups.filter(p => p.t > 0);
  if (wave >= T.droneFromWave && rocks.length && (droneTimer -= dt) <= 0) {
    droneTimer = Math.max(6, 16 - wave);
    drones.push({ x: 0, y: (ship.y + H / 2) % H, vx: 0, vy: 0, r: 15, a: 0 });
  }
  for (const e of drones) {
    const d = delta(e, ship), v = T.droneSpeed + wave * 4;
    e.vx += (d.x / d.d * v - e.vx) * wd * 1.4; e.vy += (d.y / d.d * v - e.vy) * wd * 1.4;
    e.a += wd * 3; move(e, wd);
  }
  if (wave >= T.gunnerFromWave && rocks.length && gunners.length < (wave < 6 ? 1 : 2) && (gunnerTimer -= dt) <= 0) {
    gunnerTimer = Math.max(8, 18 - wave);
    gunners.push({ x: 0, y: (ship.y + H / 2) % H, vx: 0, vy: 0, r: 19, a: 0, hp: T.gunnerHits, cool: 2, aim: 0, flash: 0, side: 1 });
  }
  for (const e of gunners) {
    stepGunner(e, wd);
    for (const k of rocks) if (!k.dead && k.charged && !(k.wait > 0) && delta(e, k).d < e.r + k.r * .9) { breakRock(k, true); hitGunner(e, 2); }
  }
  for (const s of enemyShots) {
    move(s, wd); s.t -= wd;
    if (s.t > 0 && rocks.some(k => !k.dead && delta(s, k).d < k.r)) { s.t = 0; burst(s.x, s.y, '#ff5c7a', 4, 90); }
    if (s.t > 0 && !respawn && delta(s, ship).d < (guard ? T.guardRadius : ship.r * .8) + 5) {
      s.t = 0;
      if (guard) { burst(s.x, s.y, '#8fc7ff', 6, 130); sound('square', 900, 500, .06, .05); } else crash();
    }
  }
  if (!respawn) {
    for (const e of gunners) if (!e.dead && !respawn && ship.shield <= 0 && delta(ship, e).d < e.r + ship.r * .7) { hitGunner(e, 9); crash(); }
    if (rocks.some(k => !k.dead && !k.charged && delta(ship, k).d < k.r * .9 + ship.r * .75)) crash();
    for (const e of drones) if (!e.dead && !respawn && delta(ship, e).d < e.r + ship.r * .75 && ship.shield <= 0) { killDrone(e); crash(); }
  }
  shots = shots.filter(s => s.t > 0); rocks = rocks.filter(k => !k.dead);
  crystals = crystals.filter(c => c.t > 0); drones = drones.filter(e => !e.dead);
  gunners = gunners.filter(e => !e.dead); enemyShots = enemyShots.filter(s => s.t > 0);

  if (!iso && !rocks.length && !drones.length && !gunners.length && !respawn && (pauseWave += dt) > 1.4) { pauseWave = 0; if (wave % T.roundsPerLevel) startWave(); else startBoss(); }
}
function effects(dt) {
  clock += dt;
  for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.t -= dt; }
  for (const r of rings) r.t += dt / T.pulseTime;
  for (const n of notes) { n.t -= dt; if (!n.big && !n.fixed) n.y -= 28 * dt; }
  bits = bits.filter(b => b.t > 0); rings = rings.filter(r => r.t < 1); notes = notes.filter(n => n.t > 0);
  shake = Math.max(0, shake - dt * 26);
}

// ---------- Zeichnen ----------
function around(o, r, draw) {
  if (iso) { g.save(); g.translate(...P(o.x, o.y, o.z || 18)); draw(); g.restore(); return; }
  const xs = [0], ys = [0];
  if (o.x < r) xs.push(W); else if (o.x > W - r) xs.push(-W);
  if (o.y < r) ys.push(H); else if (o.y > H - r) ys.push(-H);
  for (const x of xs) for (const y of ys) { g.save(); g.translate(o.x + x, o.y + y); draw(); g.restore(); }
}
const disc = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
function shape(points, color) {
  g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
  if (color) { g.fillStyle = color; g.fill(); }
}
function drawRock(k) {
  const c = Math.cos(k.a), s = Math.sin(k.a), turn = (x, y) => [(x * c - y * s) * k.r, (x * s + y * c) * k.r];
  const hot = k.charged > 1 || k.charged * 7 % 1 > .5; // blinkt in der letzten Sekunde
  shape(k.pts.map(p => turn(...p)), hot ? '#8f9d2a' : '#7c3530');
  g.clip();
  disc(-k.r * .28, -k.r * .3, k.r * 1.02, hot ? '#d8f25a' : '#d9744a');
  disc(-k.r * .5, -k.r * .55, k.r * .62, hot ? '#eeff9c' : '#ee9a68');
  for (const [x, y, r] of k.holes) {
    const [px, py] = turn(x, y);
    disc(px, py, r * k.r, hot ? '#7d8a22' : '#96443a');
    disc(px + r * k.r * .25, py + r * k.r * .25, r * k.r * .72, hot ? '#a9ba36' : '#b85a40');
  }
}
function badge(kind, R) {
  const c = EXTRAS[kind].color, u = R / 18;
  disc(0, 0, R, '#0f6a70'); disc(-R * .1, -R * .12, R * .84, '#0a3b41');
  g.save(); g.scale(u, u); g.strokeStyle = g.fillStyle = c; g.lineWidth = 2.6; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
  if (kind === 'multi') for (const a of [-.55, 0, .55]) { g.moveTo(Math.sin(a) * 3, 7 - Math.cos(a) * 3); g.lineTo(Math.sin(a) * 15, 7 - Math.cos(a) * 15); }
  if (kind === 'giant') { g.arc(0, 0, 4, 0, TAU); for (const a of [.785, 2.356, 3.927, 5.498]) { g.moveTo(Math.cos(a) * 7, Math.sin(a) * 7); g.lineTo(Math.cos(a) * 11, Math.sin(a) * 11); } }
  if (kind === 'slow') { g.arc(0, 0, 9, 0, TAU); g.moveTo(0, -5); g.lineTo(0, 0); g.lineTo(4, 2); }
  if (kind === 'pierce') { g.moveTo(-10, 0); g.lineTo(10, 0); g.moveTo(5, -5); g.lineTo(10, 0); g.lineTo(5, 5); g.moveTo(-3, -8); g.lineTo(-3, -4); g.moveTo(-3, 4); g.lineTo(-3, 8); }
  if (kind === 'shield') { g.moveTo(0, -10); g.lineTo(8, -7); g.quadraticCurveTo(9, 5, 0, 10); g.quadraticCurveTo(-9, 5, -8, -7); g.closePath(); }
  g.stroke(); g.restore();
}
function drawShip() {
  if (ship.shield > 0 && !guard) { g.strokeStyle = '#7fe3d6'; g.lineWidth = 2.5; g.globalAlpha = .35 + .35 * Math.sin(ship.shield * 12); g.beginPath(); g.arc(0, 0, 26, 0, TAU); g.stroke(); g.globalAlpha = 1; }
  g.rotate(ship.a);
  if (ship.burn) { shape([[-10, -6], [-rnd(22, 34), 0], [-10, 6]], '#ff5c7a'); shape([[-10, -3], [-rnd(15, 21), 0], [-10, 3]], '#d8f25a'); }
  shape([[2, -6], [-14, -17], [-10, -3]], '#d9744a'); shape([[2, 6], [-14, 17], [-10, 3]], '#96443a');
  g.fillStyle = '#fff1da'; g.beginPath(); g.moveTo(21, 0); g.quadraticCurveTo(6, -11, -12, -7); g.lineTo(-12, 7); g.quadraticCurveTo(6, 11, 21, 0); g.fill();
  g.fillStyle = '#d3bfa3'; g.beginPath(); g.moveTo(21, 0); g.lineTo(-12, 0); g.lineTo(-12, 7); g.quadraticCurveTo(6, 11, 21, 0); g.fill();
  disc(5, 0, 4.2, '#0f6a70'); disc(6, -1.3, 1.5, '#b8fff2');
}
// Prisma mit n Ecken auf der Spielebene, Flächen je nach Lichtrichtung getönt
function prism(o, r, n, z0, z1, tone, top = r) {
  const pts = Array.from({ length: n }, (_, i) => { const w = o.a + (i + .5) / n * TAU; return [Math.cos(w), Math.sin(w), w]; });
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const A = P(o.x + a[0] * r, o.y + a[1] * r, z0), B = P(o.x + b[0] * r, o.y + b[1] * r, z0), C = P(o.x + b[0] * top, o.y + b[1] * top, z1), D = P(o.x + a[0] * top, o.y + a[1] * top, z1);
    if ((B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]) < 0) continue;
    shape([A, B, C, D], Math.sin(a[2] + Math.PI / n) > .35 ? tone[1] : tone[2]);
  }
  shape(pts.map(p => P(o.x + p[0] * top, o.y + p[1] * top, z1)), tone[0]);
}
function onPlane(o, z, fn) { g.save(); g.translate(...P(o.x, o.y, z)); g.transform(...M, 0, 0); fn(); g.restore(); }
const shadow = (o, r) => { g.globalAlpha = .32 * q; onPlane(o, 0, () => disc(0, 0, r, '#000')); g.globalAlpha = 1; };
const TONES = { plate: ['#ff5c7a', '#c43e5f', '#7d2440'], gun: ['#fff1da', '#d3bfa3', '#93765f'], core: ['#a62f4d', '#7d2440', '#4f152a'], open: ['#ff8a4f', '#d9603a', '#8a3324'], flash: ['#fff', '#fff', '#ffe3e8'] };
function drawPart(p) {
  const k = p.grow ?? 1, sq = p.squash || 0;
  if (!p.lift && k === 1 && !sq) return drawSegment(p);
  if (k < .03) return;
  const [x, y] = P(p.x, p.y);
  g.save(); g.translate(x, y - (p.lift || 0) * q); g.scale(k * (1 + sq * .6), k * (1 - sq)); g.translate(-x, -y); drawSegment(p); g.restore();
}
function drawEye(p, open, lid = 1) {
  const [x, y] = P(p.x, p.y, p.h + 8), d = delta(p, ship), k = p.r * .2, c = boss.scene;
  let ex = (M[0] * d.x + M[2] * d.y) / d.d * k, ey = (M[1] * d.x + M[3] * d.y) / d.d * k;
  if (c && boss.kind === 2 && c.t < 2.1) { ex = Math.sin((c.t - 1.4) * 9) * k * 1.3; ey = 0; } // sucht das Schiff
  g.save();
  if (lid < 1) { g.beginPath(); g.ellipse(x, y, p.r * .6, p.r * .62 * lid, 0, 0, TAU); g.clip(); }
  disc(x, y + 3, p.r * .56, '#4f152a'); disc(x, y, p.r * .54, '#fff1da'); disc(x + ex, y + ey, p.r * .29, open ? '#ff5c7a' : '#0f6a70'); disc(x + ex * 1.2, y + ey * 1.2, p.r * .14, '#1b0a12');
  g.restore();
}
function drawSegment(p) {
  const core = p.type === 'core', open = core && bossOpen(), tone = p.flash > 0 ? TONES.flash : TONES[open ? 'open' : p.type];
  prism(p, p.r, core ? 8 : 6, 0, p.h, tone, p.r * .84);
  if (p.type === 'plate') prism(p, p.r * .5, 6, p.h, p.h + 7, p.flash > 0 ? TONES.flash : ['#ff8fa4', '#c43e5f', '#7d2440'], p.r * .36);
  if (p.type === 'gun') {
    const d = p.aim > 0 ? p.dir : Math.atan2(ship.y - p.y, ship.x - p.x), z = p.h + 8;
    const end = P(p.x + Math.cos(d) * (p.r + 9), p.y + Math.sin(d) * (p.r + 9), z), from = P(p.x, p.y, z);
    const barrel = () => { g.strokeStyle = '#7d2440'; g.lineWidth = 9; g.beginPath(); g.moveTo(...from); g.lineTo(...end); g.stroke(); g.strokeStyle = '#c43e5f'; g.lineWidth = 4; g.beginPath(); g.moveTo(from[0], from[1] - 2); g.lineTo(end[0], end[1] - 2); g.stroke(); };
    if (end[1] < from[1]) barrel();
    prism(p, p.r * .55, 8, p.h, p.h + 13, TONES.plate, p.r * .42);
    if (end[1] >= from[1]) barrel();
    if (p.aim > 0) disc(end[0], end[1], 3 + 6 * (1 - p.aim / T.gunnerAim), '#ffd0d9');
  }
  if (core) {
    const [x, y] = P(p.x, p.y, p.h + 8), dome = boss.scene ? spring(part01(boss.scene.t, SCENE.roar - .1, SCENE.roar + .35)) : 1;
    drawEye(p, open);
    if (!open && dome > 0) { // Schutzkuppel, solange Segmente leben
      const [cx, cy] = P(p.x, p.y, p.h * .5); g.strokeStyle = '#7fe3d6'; g.lineWidth = p.ping > 0 ? 6 : 2.5;
      g.globalAlpha = p.ping > 0 ? .28 : .1; disc(cx, cy, p.r * 1.65 * dome, '#7fe3d6'); g.globalAlpha = p.ping > 0 ? .95 : .55; g.beginPath(); g.arc(cx, cy, p.r * 1.65 * dome, 0, TAU); g.stroke(); g.globalAlpha = 1;
    } else if (p.aim > 0) { g.strokeStyle = '#ffd0d9'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, p.r * (1.5 - .9 * (1 - p.aim / T.gunnerAim)), 0, TAU); g.stroke(); }
  }
  if (p.hp < p.max && !core) { const [x, y] = P(p.x, p.y, p.h + 30); g.fillStyle = '#0008'; g.fillRect(x - 17, y, 34, 5); g.fillStyle = '#d8f25a'; g.fillRect(x - 17, y, 34 * p.hp / p.max, 5); }
}
function drawArena(sky) {
  // Schachbrettboden, der langsam unter der Szene durchzieht
  const size = 120, off = calm ? 0 : clock * 26 % (size * 2), n = 9;
  g.globalAlpha = q; g.save(); g.translate(...P(W / 2, H / 2)); g.transform(...M, 0, 0);
  g.fillStyle = sky[1]; g.beginPath();
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if ((i + j) % 2 === 0) {
    const x = i * size + off, y = j * size + off, a = P(W / 2 + x + size / 2, H / 2 + y + size / 2);
    if (a[0] > -150 && a[0] < W + 150 && a[1] > -90 && a[1] < H + 90) g.rect(x + 3, y + 3, size - 6, size - 6);
  }
  g.fill(); g.restore(); g.globalAlpha = 1;
  for (const r of rings) { g.strokeStyle = '#d8f25a'; g.globalAlpha = 1 - r.t; g.lineWidth = 16 * (1 - r.t) + 2; onPlane(r, 0, () => { g.beginPath(); g.arc(0, 0, ringRadius(r), 0, TAU); g.stroke(); }); g.globalAlpha = 1; }

  const parts = boss ? boss.parts.filter(p => !p.dead && !p.hide) : [], flying = !respawn && mode !== 'over';
  if (boss?.scene?.hole > 0) { // Loch, aus dem der Wurm kommt
    const h = holeSpot(), k = boss.scene.hole;
    onPlane(h, 0, () => {
      g.strokeStyle = '#000'; g.globalAlpha = .55; g.lineWidth = 5; g.beginPath();
      for (let i = 0; i < 9; i++) { const a = i * .7 + 1, l = (85 + i * 37 % 50) * k; g.moveTo(0, 0); g.lineTo(Math.cos(a) * l * .6, Math.sin(a) * l * .6); g.lineTo(Math.cos(a + .16) * l, Math.sin(a + .16) * l); }
      g.stroke(); g.globalAlpha = 1;
      const ring = (r, c) => shape(Array.from({ length: 11 }, (_, i) => { const a = i / 11 * TAU, l = r * k * (i % 2 ? .86 : 1.08); return [Math.cos(a) * l, Math.sin(a) * l]; }), c);
      ring(52, sky[4]); ring(42, '#050a0c');
    });
  }
  for (const p of parts) shadow({ x: p.x + 10, y: p.y - 4 }, p.r * 1.12 * (p.grow ?? 1) * (1 - Math.min(.75, (p.lift || 0) / 1000)));
  for (const o of [...crystals, ...pickups]) shadow(o, 9);
  for (const o of enemyShots) shadow(o, 7);
  if (flying) shadow(ship, 13);
  g.lineCap = 'round';
  if (boss) { // Gelenke zwischen benachbarten Segmenten
    const link = (a, b) => { g.strokeStyle = '#4f152a'; g.lineWidth = 13; g.beginPath(); g.moveTo(...P(a.x, a.y, 10 + (a.lift || 0))); g.lineTo(...P(b.x, b.y, 10 + (b.lift || 0))); g.stroke(); };
    parts.forEach((p, i) => {
      if (p.type === 'core') return;
      if (boss.kind === 0 && i) link(p, parts[i - 1]);
      if (boss.kind === 1 && !boss.parts[0].hide && !boss.parts[0].lift) link(p, boss.parts[0]);
      if (boss.kind === 2) { const b = p.i ? parts.find(o => o.arm === p.arm && o.i === p.i - 1) : boss.parts[0]; if (b) link(p, b); }
    });
    for (const p of parts) if (p.aim > 0 && p.dir !== undefined && !(p.type === 'core' && boss.kind === 1)) {
      g.strokeStyle = '#ff5c7a'; g.globalAlpha = .8 - p.aim * .7; g.lineWidth = 3; g.setLineDash([8, 10]); g.beginPath();
      g.moveTo(...P(p.x, p.y, 4)); g.lineTo(...P(p.x + Math.cos(p.dir) * 260, p.y + Math.sin(p.dir) * 260, 4)); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    }
  }
  // Von hinten nach vorne zeichnen
  const list = parts.map(p => [P(p.x, p.y)[1], () => drawPart(p)]);
  for (const c of crystals) list.push([P(c.x, c.y)[1], () => drawCrystal(c)]);
  for (const p of pickups) list.push([P(p.x, p.y)[1], () => drawPickup(p)]);
  for (const e of enemyShots) list.push([P(e.x, e.y)[1], () => drawEnemyShot(e)]);
  for (const o of shots) list.push([P(o.x, o.y)[1], () => {
    g.strokeStyle = o.pierce ? '#d8f25a' : '#fff1da'; g.lineWidth = o.pierce ? 6 : 4; g.beginPath(); g.moveTo(...P(o.x, o.y, 18)); g.lineTo(...P(o.x - o.vx * .018, o.y - o.vy * .018, 18)); g.stroke();
  }]);
  if (flying) list.push([P(ship.x, ship.y)[1], () => {
    for (let z = 10; z < 18; z += 2) onPlane(ship, z, () => { g.rotate(ship.a); shape([[21, 0], [2, -8], [-14, -17], [-12, 0], [-14, 17], [2, 8]], z < 14 ? '#5f2a28' : '#96443a'); });
    onPlane(ship, 19, drawShip); around(ship, 36, drawGuard);
  }]);
  list.sort((a, b) => a[0] - b[0]).forEach(e => e[1]());
  for (const b of bits) { g.globalAlpha = Math.min(1, b.t * 2.5); disc(...P(b.x, b.y, 18), b.r, b.color); } g.globalAlpha = 1;
}
const drawCrystal = c => { if (c.t > 2.5 || c.t * 6 % 2 > .7) around(c, 14, () => {
    g.rotate(Math.sin(c.a) * .4); shape([[0, -11], [7, 0], [0, 11], [-7, 0]], '#9db52f'); shape([[0, -11], [0, 11], [-7, 0]], '#d8f25a'); shape([[0, -11], [0, 0], [-7, 0]], '#f4ffb8');
  }); };
const drawPickup = p => { if (p.t > 2.5 || p.t * 6 % 2 > .7) around(p, 26, () => {
    badge(p.kind, 21); g.strokeStyle = EXTRAS[p.kind].color; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 22 + Math.sin(p.t * 6), 0, TAU); g.stroke();
  }); };
const drawEnemyShot = s => { around(s, 10, () => { disc(0, 0, 8, '#a62f4d'); disc(0, 0, 6, '#ff5c7a'); disc(-1, -1, 2.8, '#fff1da'); }); };
function drawFlat() {
  for (const r of rings) { g.strokeStyle = '#d8f25a'; g.globalAlpha = 1 - r.t; g.lineWidth = 16 * (1 - r.t) + 2; g.beginPath(); g.arc(r.x, r.y, ringRadius(r), 0, TAU); g.stroke(); g.globalAlpha = 1; }
  for (const c of crystals) drawCrystal(c);
  for (const k of rocks) around(k, k.r * 1.1, () => drawRock(k));
  for (const p of pickups) drawPickup(p);
  for (const e of drones) around(e, 24, () => {
    g.save(); g.rotate(e.a); for (let i = 0; i < 4; i++) { g.rotate(TAU / 4); shape([[10, -5], [23, 0], [10, 5]], '#a62f4d'); } g.restore();
    disc(0, 0, 14, '#a62f4d'); disc(-2, -2, 11.5, '#ff5c7a'); disc(0, 0, 6, '#fff1da');
    const d = ship ? delta(e, ship) : { x: 0, y: 0, d: 1 }; disc(d.x / d.d * 2.5, d.y / d.d * 2.5, 3, '#06282d');
  });
  g.lineCap = 'round';
  for (const e of gunners) around(e, 30, () => {
    if (e.aim > 0) {
      const p = 1 - e.aim / T.gunnerAim;
      g.strokeStyle = '#ff5c7a'; g.globalAlpha = .25 + p * .5; g.lineWidth = 2; g.setLineDash([6, 9]);
      g.beginPath(); g.moveTo(Math.cos(e.a) * 28, Math.sin(e.a) * 28); g.lineTo(Math.cos(e.a) * 190, Math.sin(e.a) * 190); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    }
    const hit = e.flash > 0; g.rotate(e.a);
    shape([[8, -9], [-10, -24], [-20, -19], [-12, -5]], hit ? '#fff1da' : '#a62f4d'); shape([[8, 9], [-10, 24], [-20, 19], [-12, 5]], hit ? '#fff1da' : '#7d2440');
    g.fillStyle = '#e8d3b4'; g.fillRect(8, -4, 18, 8); g.fillStyle = '#b59c80'; g.fillRect(8, 0, 18, 4);
    disc(0, 0, 15, hit ? '#fff1da' : '#a62f4d'); disc(-1, -2, 12, hit ? '#fff1da' : '#ff5c7a');
    for (let i = 0; i < e.hp; i++) disc(-6, (i - (e.hp - 1) / 2) * 7, 2.4, '#06282d');
    if (e.aim > 0) disc(27, 0, 3 + 5 * (1 - e.aim / T.gunnerAim), '#ffd0d9');
  });
  for (const s of enemyShots) drawEnemyShot(s);
  for (const s of shots) { g.strokeStyle = s.pierce ? '#d8f25a' : '#fff1da'; g.lineWidth = s.pierce ? 6 : 4; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx * .018, s.y - s.vy * .018); g.stroke(); }
  if (ship && !respawn && mode !== 'menu' && mode !== 'over') { around(ship, 28, drawShip); around(ship, 36, drawGuard); }
  for (const b of bits) { g.globalAlpha = Math.min(1, b.t * 2.5); disc(b.x, b.y, b.r, b.color); } g.globalAlpha = 1;
}
// Kamerafahrt: Zoom auf den Gegner, ohne den Rand des Bodens freizulegen
function sceneCamera() {
  const t = boss.scene.t, back = 1 - ease(part01(t, SCENE.out - .35, SCENE.end));
  const zoom = boss.kind === 2 ? .9 * ease(part01(t, .9, 1.4)) - .6 * ease(part01(t, 2.1, 2.6)) : [.2, .16][boss.kind] * ease(part01(t, 1, 2));
  const k = 1 + (W > H ? .45 : 1) * (zoom + .14 * spring(part01(t, SCENE.roar - .05, SCENE.roar + .25))) * back, [x, y] = P(boss.x, boss.y, 20);
  g.translate(x, y); g.scale(k, k); g.translate(-x, -y);
}
function drawSceneLight() {
  const c = boss.scene, t = c.t;
  if (boss.kind === 2) {
    const dark = part01(t, .85, 1.15) * (1 - part01(t, 2.1, 2.25));
    if (dark > 0) { g.globalAlpha = dark * .95; g.fillStyle = '#04070d'; g.fillRect(-W, -H, W * 3, H * 3); g.globalAlpha = 1; const lid = ease(part01(t, 1.35, 1.6)); if (lid > 0) drawEye(boss.parts[0], false, lid); }
  }
  const w = part01(t, SCENE.roar, SCENE.roar + .7);
  if (w > 0 && w < 1) { g.strokeStyle = BOSS_CARDS[boss.kind]; g.globalAlpha = 1 - w; g.lineWidth = 26 * (1 - w) + 2; onPlane(boss, 0, () => { g.beginPath(); g.arc(0, 0, 60 + 560 * Math.sqrt(w), 0, TAU); g.stroke(); }); g.globalAlpha = 1; }
}
// Balken, Warnung und Namensschild in Bildschirmpixeln
function drawSceneOverlay() {
  const t = boss.scene.t, d = cv.width / (cv.clientWidth || 1), w = cv.clientWidth, h = cv.clientHeight, low = h < 521;
  g.setTransform(d, 0, 0, d, 0, 0);
  const k = ease(part01(t, 0, .35)) * (1 - ease(part01(t, SCENE.out, SCENE.end))) || 0, top = ((low ? 58 : 106) + safe.t) * k, bot = ((low ? 40 : 84) + safe.b) * k;
  g.fillStyle = '#04070d'; g.fillRect(0, 0, w, top); g.fillRect(0, h - bot, w, bot);
  for (const [y, dir] of [[top, 1], [h - bot - 8, -1]]) if (k > 0) {
    g.save(); g.beginPath(); g.rect(0, y, w, 8); g.clip(); g.fillStyle = BOSS_CARDS[boss.kind]; g.beginPath();
    for (let x = -60 + ((calm ? 0 : t * 60 * dir) % 32 + 32) % 32; x < w + 40; x += 32) { g.moveTo(x, y + 8); g.lineTo(x + 8, y); g.lineTo(x + 24, y); g.lineTo(x + 16, y + 8); }
    g.fill(); g.restore();
  }
  g.textAlign = 'center';
  const warn = t < 1.25 ? Math.min(1, t * 6, (1.25 - t) * 6) * (.72 + .28 * Math.cos(t * 17)) : 0;
  if (warn > 0) { g.globalAlpha = Math.max(0, warn); g.fillStyle = '#ff5c7a'; g.font = Math.min(64, w * .115) + 'px Chango,sans-serif'; g.fillText('WARNUNG', w / 2, h * .46); g.globalAlpha = 1; }
  const inn = spring(part01(t, SCENE.card, SCENE.card + .35)), out = part01(t, SCENE.out - .1, SCENE.out + .25) ** 2;
  if (inn > 0 && out < 1) {
    const x = w / 2 + (inn - 1) * w * 1.2 + out * w * 1.3, y = low ? h * .7 : h * .6, bh = low ? 70 : 88, size = Math.min(low ? 32 : 40, (w - 48) / (boss.name.length * .8));
    shape([[x - w * .56, y - bh / 2 + 12], [x + w * .56, y - bh / 2 - 12], [x + w * .56, y + bh / 2 - 12], [x - w * .56, y + bh / 2 + 12]], BOSS_CARDS[boss.kind]);
    g.save(); g.translate(x, y); g.rotate(Math.atan2(-24, w * 1.12)); g.fillStyle = '#1b0a12';
    g.font = size + 'px Chango,sans-serif'; g.fillText(boss.name, 0, size * .18); g.font = '600 15px Rubik,sans-serif'; g.fillText(BOSS_LINES[boss.kind], 0, size * .18 + 22); g.restore();
  }
  if (t > SCENE.skipFrom && t < SCENE.out) { g.fillStyle = '#b9d6d2'; g.font = '14px Rubik,sans-serif'; g.fillText($('pads').hidden ? 'Taste drücken zum Überspringen' : 'Tippen zum Überspringen', w / 2, h - bot / 2 - safe.b / 2 + 5); }
}
function draw() {
  const sky = SKIES[(levelOf(wave) - 1) % SKIES.length];
  g.setTransform(S, 0, 0, S, 0, 0);
  g.fillStyle = sky[0]; g.fillRect(0, 0, W, H);
  g.globalAlpha = 1 - q;
  // Planet und Ring im Hintergrund
  const px = W * .8, py = H * .8, pr = Math.min(W, H) * .42;
  disc(px, py, pr, sky[1]); g.save(); g.beginPath(); g.arc(px, py, pr, 0, TAU); g.clip();
  disc(px - pr * .22, py - pr * .24, pr, sky[2]); g.fillStyle = sky[3];
  for (const [o, h] of [[-.55, .1], [-.2, .2], [.25, .08]]) { g.beginPath(); g.ellipse(px - pr * .25, py + pr * o, pr, pr * h, -.25, 0, TAU); g.fill(); }
  g.restore();
  g.strokeStyle = sky[4]; g.lineWidth = pr * .06; g.beginPath(); g.ellipse(px, py, pr * 1.45, pr * .3, -.35, -.15, Math.PI + .15); g.stroke();
  for (const s of stars) disc(s.x, s.y, s.r, sky[5]);
  g.globalAlpha = 1;

  if (shake && !calm) g.translate(rnd(-shake, shake), rnd(-shake, shake));
  if (boss?.scene) sceneCamera();
  if (iso) drawArena(sky); else drawFlat();
  if (boss?.scene) { drawSceneLight(); drawSceneOverlay(); g.setTransform(S, 0, 0, S, 0, 0); }
  g.textAlign = 'center'; g.fillStyle = '#fff1da';
  for (const n of notes) { g.globalAlpha = Math.min(1, n.t * 2); const [x, y] = n.big || n.fixed ? [n.x, n.y] : P(n.x, n.y, 30); g.font = n.big ? Math.min(42, W / (n.text.length * .82)) + 'px Chango,sans-serif' : '600 19px Rubik,sans-serif'; g.fillText(n.text, x, y); } g.globalAlpha = 1;

  // Laufende Extras mit Restzeit, in Bildschirmpixeln
  if (mode === 'play' || mode === 'pause') {
    const d = cv.width / (cv.clientWidth || 1); let y = iso && cv.clientHeight > 520 ? 128 : 92; y += safe.t;
    const fill = boss?.scene ? ease(part01(boss.scene.t, SCENE.roar + .2, SCENE.out)) : 1; // Lebensbalken füllt sich im Auftritt
    if (boss && !bossOver && fill > 0) {
      const sum = k => boss.parts.reduce((n, p) => n + Math.max(0, p.dead ? 0 : p[k]), 0), max = boss.parts.reduce((n, p) => n + p.max, 0), flat = cv.clientHeight < 521 && W > H, w = flat ? Math.max(210, Math.min(420, cv.clientWidth - safe.l - safe.r - 520)) : Math.min(cv.clientWidth - 32, 420), x = flat ? 170 + safe.l : (cv.clientWidth - w) / 2, by = (flat ? 34 : 90) + safe.t;
      const left = boss.parts.filter(p => !p.dead && p.type !== 'core').length;
      g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#0007'; g.fillRect(x, by, w, 8); g.fillStyle = '#ff5c7a'; g.fillRect(x, by, w * fill * sum('hp') / max, 8);
      g.fillStyle = '#fff1da'; g.font = '600 14px Rubik,sans-serif'; g.textAlign = 'left'; g.fillText(boss.name, x, by - 7); g.textAlign = 'right'; g.fillText(left ? `noch ${left} Segmente`.replace('1 Segmente', '1 Segment') : 'Kern offen', x + w, by - 7);
    }
    g.textAlign = 'left'; g.font = '600 14px Rubik,sans-serif';
    for (const k in fx) if (fx[k] > 0 && !boss?.scene) {
      g.setTransform(d, 0, 0, d, (34 + safe.l) * d, y * d); badge(k, 15);
      g.strokeStyle = EXTRAS[k].color; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 18, -TAU / 4, -TAU / 4 + TAU * fx[k] / T.extraTime); g.stroke();
      g.fillStyle = '#fff1da'; g.fillText(EXTRAS[k].name, 26, 5); y += 44;
    }
  }

  // Schwebender Steuerknüppel in Bildschirmpixeln
  if (stick.id !== null && mode === 'play' && !boss?.scene) {
    const d = cv.width / cv.clientWidth; g.setTransform(d, 0, 0, d, 0, 0);
    const l = Math.hypot(stick.dx, stick.dy) || 1, k = Math.min(1, 60 / l);
    g.strokeStyle = '#7fe3d6'; g.globalAlpha = .5; g.lineWidth = 2; g.beginPath(); g.arc(stick.x, stick.y, 60, 0, TAU); g.stroke();
    disc(stick.x + stick.dx * k, stick.y + stick.dy * k, 24, '#7fe3d6'); g.globalAlpha = 1;
  }
}
let shown = '';
function hud() {
  const wait = guard > 0 ? guard : (1 - guardLoad) * T.guardCharge, load = Math.round((guard > 0 ? guard / T.guardTime : guardLoad) * 100);
  const full = gems >= T.gemsForPulse, now = [load, Math.ceil(wait), guard > 0, score, wave, lives, gems, mode, iso, $('pads').hidden, !!boss?.scene].join();
  if (now === shown) return;
  shown = now;
  $('score').textContent = score.toLocaleString('de-CH');
  $('info').textContent = wave && mode !== 'menu' ? (iso ? 'Endgegner' : `Level ${levelOf(wave)}–${(wave - 1) % T.roundsPerLevel + 1}`) + `\n${Math.max(0, lives)} ${lives === 1 ? 'Schiff' : 'Schiffe'}` + ($('pads').hidden ? ` · Ladung ${gems}/${T.gemsForPulse} · Schild ${guard > 0 ? 'aktiv ' + Math.ceil(wait) + ' s' : wait ? 'in ' + Math.ceil(wait) + ' s' : 'bereit'}` : '') : best ? 'Rekord ' + best.toLocaleString('de-CH') : '';
  $('pulse').disabled = !full; $('pulse').textContent = full ? 'Zünden' : gems + '/' + T.gemsForPulse;
  $('guard').style.setProperty('--load', load + '%'); $('guard').textContent = wait ? Math.ceil(wait) + ' s' : 'Schild'; $('guard').className = wait ? 'wait' : '';
  $('pause').hidden = mode !== 'play';
  $('pads').style.visibility = mode === 'play' && !boss?.scene ? '' : 'hidden';
}

// ---------- Ablauf ----------
function menu(title, text, button) {
  $('title').textContent = title; $('text').textContent = text; $('go').textContent = button; $('menu').hidden = false; refreshMore();
}
function refreshMore() { $('more').hidden = mode === 'pause'; $('cont').hidden = reached < 2; $('cont').textContent = `Ab Level ${reached} starten`; }
function release() { for (const k in keys) keys[k] = false; stick.id = null; stick.dx = stick.dy = 0; touchFire = false; }
function pause() { if (mode !== 'play') return; mode = 'pause'; release(); menu('Pause', 'Die Felsen warten. Sie haben Zeit.', 'Weiter'); }
function gameOver(won) {
  mode = 'over'; release();
  if (practice) return menu(won ? 'Besiegt' : 'Zerlegt', won ? 'Übung bestanden. Im Ernstfall kommen vorher drei Runden.' : 'Übung, zählt nicht für den Rekord.', 'Spiel starten');
  const record = score > best;
  if (record) { best = score; try { localStorage.setItem('splitter-best', best); } catch {} }
  menu(record ? 'Neuer Rekord' : 'Zerlegt', `${score.toLocaleString('de-CH')} Punkte, Level ${levelOf(wave)}. Rekord: ${best.toLocaleString('de-CH')}.`, 'Nochmals');
}
function go(from) {
  wakeAudio();
  if (mode !== 'pause') newGame(from);
  mode = 'play'; $('menu').hidden = true; cv.focus();
}
$('go').onclick = () => go();
$('cont').onclick = () => go({ wave: (reached - 1) * T.roundsPerLevel + 1 });
for (const b of document.querySelectorAll('[data-boss]')) b.onclick = () => go({ wave: b.dataset.boss * T.roundsPerLevel, boss: true, practice: true });
$('pause').onclick = pause;
// Vollbild nur anbieten, wo der Browser es für Seiten erlaubt
const root = document.documentElement, enterFull = root.requestFullscreen || root.webkitRequestFullscreen;
$('full').hidden = !(enterFull && (document.fullscreenEnabled || document.webkitFullscreenEnabled));
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else await enterFull.call(root);
  } catch { $('full').hidden = true; }
  if (mode === 'play') cv.focus();
};
const muteLabel = () => $('mute').textContent = muted ? 'Ton aus' : 'Ton an';
$('mute').onclick = () => { muted = !muted; muteLabel(); wakeAudio(); try { localStorage.setItem('splitter-mute', muted ? '1' : '0'); } catch {} if (mode === 'play') cv.focus(); };
muteLabel();

addEventListener('keydown', e => {
  if ((e.code === 'KeyP' && !e.metaKey && !e.ctrlKey) || e.code === 'Escape') return mode === 'pause' ? go() : pause();
  if (mode !== 'play' || e.metaKey || e.ctrlKey || e.altKey) return; // sonst bleiben Tasten bei Kürzeln hängen
  if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
  if (!e.repeat && canSkip()) return endScene();
  keys[e.code] = true;
  if (e.code === 'KeyX' && !e.repeat) firePulse();
  if (e.code === 'KeyC' && !e.repeat) raiseGuard();
});
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('blur', pause);
document.addEventListener('visibilitychange', () => document.hidden && pause());
document.addEventListener('contextmenu', e => e.preventDefault());

if (matchMedia('(pointer:coarse)').matches) $('pads').hidden = false;
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') $('pads').hidden = false; }, true);
cv.addEventListener('pointerdown', e => {
  if (canSkip()) return endScene();
  if (mode !== 'play' || stick.id !== null || e.clientX > innerWidth * .62) return;
  stick.id = e.pointerId; stick.x = e.clientX; stick.y = e.clientY; stick.dx = stick.dy = 0;
});
addEventListener('pointermove', e => { if (e.pointerId === stick.id) { stick.dx = e.clientX - stick.x; stick.dy = e.clientY - stick.y; } });
let fireId = null;
$('fire').addEventListener('pointerdown', e => { e.preventDefault(); fireId = e.pointerId; touchFire = true; });
$('pulse').addEventListener('pointerdown', e => { e.preventDefault(); firePulse(); });
$('guard').addEventListener('pointerdown', e => { e.preventDefault(); raiseGuard(); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) addEventListener(t, e => {
  if (e.pointerId === stick.id) { stick.id = null; stick.dx = stick.dy = 0; }
  if (e.pointerId === fireId) { fireId = null; touchFire = false; }
});
document.addEventListener('touchmove', e => e.target.closest?.('#menu') || e.preventDefault(), { passive: false });

let last = 0;
function frame(t) {
  requestAnimationFrame(frame); // zuerst planen: ein einzelner Fehler friert das Spiel nicht ein
  const dt = Math.min(.033, (t - last) / 1000 || 0); last = t;
  if (mode === 'play') step(dt);
  else if (mode !== 'pause') for (const k of rocks) { move(k, dt); k.a += k.spin * dt; }
  if (mode !== 'pause') effects(dt);
  if (mode !== 'pause') stale = true;
  if (stale) draw();
  if (mode === 'pause') stale = false;
  hud();
}
function boot(saved) {
  refreshMore();
  resize();
  const box = $('stage'), edge = $('safe');
  const size = () => [box.clientWidth, box.clientHeight, edge.offsetWidth, edge.offsetHeight].join();
  const isWide = () => box.clientWidth > box.clientHeight;
  let seen = size(), wide = isWide();
  const watch = new ResizeObserver(() => {
    if (size() === seen) return;
    seen = size(); resize();
    if (wide !== isWide()) { wide = !wide; pause(); } // beim Drehen kurz anhalten
  });
  watch.observe(box); watch.observe(edge, { box: 'border-box' });
  if (saved?.wave) { newGame(saved); mode = 'pause'; menu('Pause', 'Das Spiel wurde aktualisiert. Deine Runde beginnt neu.', 'Weiter'); }
  else for (let i = 0; i < 8; i++) { const a = rnd(0, TAU); rocks.push(makeRock(i % 3, rnd(0, W), i % 2 ? rnd(0, H * .25) : rnd(H * .75, H), Math.cos(a) * 25, Math.sin(a) * 25)); }
  requestAnimationFrame(frame);
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => mode === 'play' || mode === 'pause' ? { score, wave: bossOver ? wave + 1 : wave, lives: Math.max(1, lives), gems, boss: iso && !bossOver, practice } : {});
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
}
