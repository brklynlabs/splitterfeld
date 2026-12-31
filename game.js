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
  guardTime: 7, guardCharge: 30, guardRadius: 32, // Schild: Wirkdauer und Ladezeit in Sekunden
  lives: 3, extraLife: 10000, shieldTime: 2.5,
  yard: { boss: 2, keeper: 2, gems: 20, cost: [1, 2, 3] }, // Kerne je Endgegner und Wächter, überzählige Kristalle je Kern, Preis je Stufe
  droneFromWave: 3, droneSpeed: 105, dronePoints: 250,
  gunnerFromWave: 2, gunnerSpeed: 85, gunnerHits: 3, gunnerPoints: 500, gunnerRange: 260,
  gunnerDelay: [1.8, 3], gunnerAim: 0.65, gunnerSpread: 0.07, enemyShotSpeed: 235, enemyShotLife: 2.6,
  worldArea: 620000,
  canyon: { // Schluchtflug nach der Landung. Längen in Schluchteinheiten: 540 = Breite der Ansicht
    landTime: 0.9, landing: 1.5, speed: 180, speedUp: 6, length: 8200, growth: 0.12,
    hull: 3, grace: 1.3, hitRadius: 9, scrape: 0.45, // Treffer bis zum Verlust, Schonzeit, Trefferradius, erlaubtes Streifen
    shipSpeed: 360, dragSpeed: 1100, dragGain: 1.25, boltSpeed: 950, foeShot: 242, waveHits: 6,
    chainStep: 12, maxMult: 3, bossHits: 260, bossPoints: 2000, helpers: [6.5, 5], // Kern des Wächters; Nachschub alle … Sekunden, davor und nachdem der Kern offen liegt
    segments: { gun: { r: 27, hp: 60 }, plate: { r: 25, hp: 75 }, hatch: { r: 23, hp: 45 } }, segPoints: 200, cleanPoints: 1000,
    foes: { swarm: { r: 14, hp: 2, points: 10 }, turret: { r: 22, hp: 5, points: 40, wall: true }, hunter: { r: 26, hp: 14, points: 60, big: true }, drill: { r: 20, hp: 5, points: 50 }, mine: { r: 17, hp: 3, points: 30 },
      shroom: { r: 22, hp: 5, points: 40, wall: true }, jelly: { r: 27, hp: 12, points: 60, big: true }, puff: { r: 19, hp: 3, points: 30 }, spore: { r: 9, hp: 1, points: 10, small: true },
      lens: { r: 20, hp: 5, points: 50, wall: true }, prism: { r: 26, hp: 9, points: 70, big: true }, boulder: { r: 32, hp: 7, points: 30 }, chunk: { r: 17, hp: 2, points: 10, small: true },
      snapper: { r: 19, hp: 5, points: 50, wall: true }, crawler: { r: 16, hp: 2, points: 20, small: true }, pod: { r: 17, hp: 3, points: 30 } }
  }
};

const EXTRAS = {
  multi: { name: 'Mehrfachschuss', color: '#fff1da' },
  giant: { name: 'Riesenfelsen ×2', color: '#ee9a68' },
  slow: { name: 'Zeitlupe', color: '#7fe3d6' },
  pierce: { name: 'Durchschlag', color: '#d8f25a' },
  shield: { name: 'Schutzschild', color: '#8fc7ff' }
};
// Werft: Werte je Stufe I bis III. Ohne Ausbau gilt der gleichnamige Wert aus T
const MODS = {
  guard: { name: 'Schild', color: '#8fc7ff', steps: ['Lädt in 25 statt 30 s', 'Hält 9 statt 7 s', 'Lädt in 20 s, rammt Felsen'], guardCharge: [25, 25, 20], guardTime: [7, 9, 9] },
  drive: { name: 'Antrieb', color: '#ff8a70', steps: ['Tempo +8 %, mehr Schub', 'Tempo +16 %, mehr Schub', 'Tempo +24 %, mehr Schub'], thrust: [480, 530, 580], maxSpeed: [465, 500, 535] },
  guns: { name: 'Waffen', color: '#ee9a68', steps: ['Feuert schneller', 'Doppellauf', 'Durchschlägt einen Felsen'], fireDelay: [.145, .2, .2], canyonPower: [2, 2, 3] },
  // Der Doppellauf feuert langsamer als Stufe I, bringt aber rund die Hälfte mehr Schüsse. Mit voller Kadenz halbierte er jeden Endgegner
  damper: { name: 'Dämpfer', color: '#7fe3d6', steps: ['Bremst ohne Schub doppelt so schnell', 'Bremst ohne Schub dreimal so schnell', 'Steht ohne Schub fast sofort'], coast: [1.1, 1.8, 2.8] } // T.drag gilt weiter unter Schub, sonst sänke das Höchsttempo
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
const cv = $('c'), TAU = Math.PI * 2;
let g = cv.getContext('2d');
const rnd = (a, b) => a + Math.random() * (b - a);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let W = 800, H = 800, S = 1, stars = [];
let mode = 'menu', score = 0, wave = 0, lives = T.lives, gems = 0, nextLife = T.extraLife;
let ship, rocks = [], shots = [], crystals = [], drones = [], gunners = [], enemyShots = [], pickups = [], fx = {}, bits = [], rings = [], notes = [];
let shake = 0, pauseWave = 0, droneTimer = 0, gunnerTimer = 0, respawn = 0, chain = 0, chainOn = false;
let cores = 0, spare = 0, mods = {}, damperOn = true, yard = null; // Werft: Kerne, überzählige Kristalle, Stufe je Modul, offener Besuch
const gear = (mod, key) => mods[mod] ? MODS[mod][key][mods[mod] - 1] : T[key];
let guard = 0, guardLoad = 1; // Schild: Restzeit und Ladestand (0 bis 1)
let iso = false, tilt = 0, q = 0, M = [1, 0, 0, 1], boss = null, bossOver = 0, practice = false, reached = 1, clock = 0;
const levelOf = w => Math.max(1, Math.ceil(w / T.roundsPerLevel));

// Ruckelt es, sinkt die Auflösung stufenweise. Bringt das nichts (etwa im Stromsparmodus), gilt wieder die alte.
let quality = 1, probe = { t: 0, n: 0, before: 0, old: 1, done: false };
function tune(ms) {
  if (probe.done || mode !== 'play' || ms > 250) { probe.t = probe.n = 0; return; }
  probe.t += ms; if (++probe.n < 90) return;
  const avg = probe.t / probe.n; probe.t = probe.n = 0;
  if (probe.before && avg > probe.before * .9) { quality = probe.old; probe.done = true; return resize(); }
  probe.before = 0;
  if (avg > 24 && quality > .5) { probe.old = quality; probe.before = avg; quality -= .25; resize(); }
}
let stale = true; // im Pausenbild nur neu zeichnen, wenn sich etwas ändert
let safe = { l: 0, r: 0, t: 0, b: 0 }; // Aussparungen (Kamera, Home-Balken) in Bildschirmpixeln
function resize() {
  const e = getComputedStyle($('safe')), px = k => parseFloat(e['padding' + k]) || 0;
  safe = { l: px('Left'), r: px('Right'), t: px('Top'), b: px('Bottom') };
  const w = $('stage').clientWidth || 400, h = $('stage').clientHeight || 700, d = Math.min(devicePixelRatio || 1, 2) * quality;
  const oldW = W, oldH = H;
  S = Math.sqrt(w * h / T.worldArea); W = w / S; H = h / S;
  cv.width = w * d; cv.height = h * d; S *= d;
  if (iso) { // Isometrie ist um die Bildmitte gebaut: verschieben statt strecken
    for (const o of [...shots, ...crystals, ...enemyShots, ...pickups, ...rings, ...(boss ? [boss, ...boss.parts] : []), ship]) { o.x += (W - oldW) / 2; o.y += (H - oldH) / 2; }
  } else for (const list of [rocks, shots, crystals, drones, gunners, enemyShots, pickups, port ? [port] : [], ship ? [ship] : []])
    for (const o of list) { o.x *= W / oldW; o.y *= H / oldH; }
  stale = true;
  if (W === oldW && H === oldH && stars.length) return; // nur die Auflösung hat sich geändert
  if (boss) boss.goal = fromScreenFull(.5, .4);
  for (const n of notes) if (n.big || n.fixed) n.x = W / 2;
  stars = Array.from({ length: 90 }, () => ({ x: rnd(0, W), y: rnd(0, H), r: rnd(.6, 2.2) }));
}

// ---------- Ton ----------
// Gespeicherte Werte können fehlen oder verfälscht sein: nur ganze Zahlen im erlaubten Bereich übernehmen
const int = (v, min, max) => { const n = Math.floor(Number(v)); return n >= min ? Math.min(n, max) : min; };
let ac = null, out = null, muted = false, best = 0;
try { best = int(localStorage.getItem('splitter-best'), 0, 1e9); muted = localStorage.getItem('splitter-mute') === '1'; reached = int(localStorage.getItem('splitter-level'), 1, 999); } catch {}
let born = 0, buzz = null;
function sound(type, from, to, len, vol) {
  if (muted || !ac) return;
  // Unterbrochener Ton (Anruf, Sperrbildschirm): wieder anstossen und nichts aufstauen, sonst knallt beim Aufwachen alles gleichzeitig los
  // Nur direkt nach dem allerersten Start dürfen Töne warten, bis die Ausgabe läuft
  if (ac.state !== 'running' && performance.now() - born > 300) return wakeAudio();
  const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime;
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(v).connect(out); o.start(); o.stop(t + len);
}
// Dauerton für den Laser: ein einziger Ton, der weich ein- und ausblendet. pitch 0 schaltet ihn ab
function hum(pitch) {
  if (!ac || !buzz && (!pitch || muted)) return;
  if (!buzz) { const o = ac.createOscillator(), v = ac.createGain(); o.type = 'sawtooth'; v.gain.value = 0; o.connect(v).connect(out); o.start(); buzz = { o, v, level: 0, pitch: 0 }; }
  const level = pitch && !muted ? .02 : 0, now = ac.currentTime;
  if (pitch && pitch !== buzz.pitch) { buzz.pitch = pitch; buzz.o.frequency.setTargetAtTime(pitch, now, .02); }
  if (level !== buzz.level) { buzz.level = level; buzz.v.gain.setTargetAtTime(level, now, .02); }
}
function wakeAudio() {
  try {
    if (!ac) {
      born = performance.now();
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
  if ((wave - 1) % T.roundsPerLevel === 0) makePort(); // ein Landeplatz je Level, bleibt bis zum Endgegner
  for (let i = 0; i < Math.min(3 + wave, 11); i++) {
    let p; do p = { x: rnd(0, W), y: rnd(0, H) }; while (delta(p, ship).d < 210);
    const a = rnd(0, TAU), v = T.rockSpeed[2] * (1 + wave * .06);
    rocks.push(makeRock(2, p.x, p.y, Math.cos(a) * v, Math.sin(a) * v));
  }
  if (!practice && levelOf(wave) > reached) { reached = levelOf(wave); try { localStorage.setItem('splitter-level', reached); } catch {} }
  notes.push({ x: W / 2, y: H * .3, text: `Level ${levelOf(wave)} · Runde ${(wave - 1) % T.roundsPerLevel + 1}`, t: 1.6, big: true });
}
function newGame(from) {
  iso = false; setTilt(0); if (!from?.practice) tour++;
  boss = null; bossOver = 0; dive = null; port = null; practice = ['canyon', 'keeper'].includes(from?.practice) ? from.practice : !!from?.practice;
  score = int(from?.score, 0, 1e9); wave = int(from?.wave, 1, 2997) - 1; lives = int(from?.lives ?? T.lives, 1, 99);
  gems = int(from?.gems, 0, T.gemsForPulse); nextLife = (Math.floor(score / T.extraLife) + 1) * T.extraLife;
  rocks = []; shots = []; crystals = []; drones = []; gunners = []; enemyShots = []; pickups = []; fx = {}; bits = []; rings = []; notes = [];
  cores = int(from?.cores, 0, 999); spare = int(from?.spare, 0, T.yard.gems - 1); mods = {}; yard = null;
  for (const k in MODS) mods[k] = int(from?.mods?.[k], 0, 3);
  respawn = 0; pauseWave = 0; chain = 0; chainOn = false; guard = 0; guardLoad = 1; ship = newShip();
  if (inCanyon()) { wave++; site = int(from.site ?? (practice === 'keeper' ? site + 1 : 0), 0, 99) % SITES.length; startDive(); } else if (from?.boss) { wave++; startBoss(); } else startWave();
}

// ---------- Endgegner ----------
function startBoss() {
  const level = levelOf(wave), kind = (level - 1) % 3, grow = 1 + (level - 1) * T.bossGrowth;
  iso = true; pauseWave = 0; port = null;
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
    earn(T.yard.boss, H * .3 + 72);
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

// ---------- Schlucht: Landung auf einem Asteroiden ----------
// Eigene Welt in Schluchtkoordinaten: u läuft in Flugrichtung, v quer dazu (0 bis 540).
// Im Hochformat zeigt u nach oben, im Querformat nach rechts. Die Regeln bleiben gleich.
const ACROSS = 540;
// Waffen der Schlucht. delay: Sekunden zwischen zwei Salven. Stufe 1 bis 4 verstärkt jede auf ihre Art.
const WEAPONS = {
  pulse: { name: 'Puls', color: '#d8f25a', delay: .22 },
  scatter: { name: 'Streuer', color: '#ffb066', delay: .42 },      // enger Kugelfächer, aus der Nähe am stärksten
  laser: { name: 'Laser', color: '#7fe3d6', delay: .06 },          // Dauerstrahl, brennt stärker, je länger er auf dem Ziel bleibt
  rocket: { name: 'Raketen', color: '#c9a2ff', delay: .75 },       // lenken nur auf Ziele, die beim Abschuss vor dem Schiff liegen
  arc: { name: 'Blitz', color: '#8fc7ff', delay: .5 },            // braucht ein Ziel in der Schusslinie, springt dann weiter
  bounce: { name: 'Abpraller', color: '#fff1da', delay: .38 }       // schwere Sägeblätter, prallen von den Wänden ab
};
const inCanyon = () => practice === 'canyon' || practice === 'keeper'; // Übungsflug, auf Wunsch direkt zum Wächter
let port = null, dive = null; // Landeplatz im All und laufender Schluchtflug
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const hash = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- Die vier Schluchten ----------
// Jede hat eigenes Gelände, eigene Farben, Pflanzen und Gegner. bend: Verlauf der Mitte, half: halbe Breite (s = Zufallswert des Flugs),
// knot: Länge einer Felskante, jag: Zacken, pool: [ab welchem Anteil der Strecke, Gegner], wall: Gegner an der Wand, gap: Abstand dazwischen.
// rock: Grund, Sims tief/hoch, Wand im Schatten/Licht, Fels, Fels oben, Krater, Ader
const tri = x => Math.asin(Math.sin(x)) * 2 / Math.PI, chamber = (u, s) => ease(.5 - .5 * Math.cos(u / 1150 * TAU + s));
const SITES = [
  { // zackig, zwei lange Felsinseln, Steinbögen
    name: 'Dornenkluft', knot: 52, jag: 19, flat: .8, dust: '#fff1da', foe: '#ff5c7a',
    rock: ['#1c0a12', '#331420', '#4c1f28', '#5f2a28', '#a04a3a', '#d9744a', '#ee9a68', '#b85a40', '#d8f25a'],
    bend: (u, s) => 62 * tri(u / 430 + s) + 20 * tri(u / 170 + s * 2), half: (u, s) => 190 + 20 * tri(u / 300 + s * 3),
    isles: C => [.36, .72].map(k => ({ u: C.length * k + rnd(-200, 200), len: 640, w: 46, off: 0, lead: 260, room: 42 })),
    wall: 'turret', gap: [300, 460], help: ['drill', 'mines'], pool: [[0, 'swarm'], [0, 'swarm'], [.08, 'hunter'], [.08, 'mines'], [.22, 'drill'], [.22, 'hunter'], [.22, 'pincer'], [.5, 'pincer'], [.5, 'drill']]
  },
  { // runde Kammern mit Säulen, dazwischen Engstellen
    name: 'Pilzgrotte', knot: 23, jag: 5, flat: 0, dust: '#5ff0d0', foe: '#ff8f4d',
    rock: ['#0d0820', '#1c1238', '#2e1d55', '#3b2468', '#6d3f9c', '#8f5cc4', '#b184e0', '#7449a6', '#5ff0d0'],
    bend: (u, s) => 74 * Math.sin(u / 480 + s * 2) * (1 - chamber(u, s)), half: (u, s) => 150 + 94 * chamber(u, s),
    isles: (C, s) => { const list = []; for (let k = 0; k < 90; k++) { const u = 1150 * (k + .5 - s / TAU); if (u > 1300 && u < C.length - 300) list.push({ u: u - 125, len: 250, w: 54, off: 0, lead: 110, room: 0, form: 'rund' }); } return list; },
    wall: 'shroom', gap: [340, 520], help: ['puff', 'puff'], pool: [[0, 'swarm'], [0, 'swarm'], [.06, 'puff'], [.12, 'jelly'], [.3, 'puff'], [.3, 'jelly'], [.5, 'swarm'], [.5, 'jelly']]
  },
  { // lange Geraden mit scharfen Knicken, versetzte Eispfeiler
    name: 'Frostspalte', knot: 92, jag: 24, flat: 0, dust: '#e9fbff', foe: '#c58bff',
    rock: ['#061426', '#0d2743', '#1a4468', '#2b6390', '#6fb4d6', '#a6d6ea', '#d3eff7', '#7fbbd8', '#9a8cff'],
    bend: (u, s) => 78 * tri(u / 520 + s), half: (u, s) => 188 + (hash(Math.floor(u / 736), 9 + Math.floor(s)) < .5 ? -16 : 16),
    isles: C => { const list = []; for (let u = 1500 + rnd(0, 300), q = 1; u < C.length - 300; u += rnd(800, 1050)) { list.push({ u, len: 210, w: 38, off: q * rnd(34, 58), lead: 130, room: 26, form: 'spitz' }); q = -q; } return list; },
    wall: 'lens', gap: [430, 640], help: ['boulder', 'boulder'], pool: [[0, 'swarm'], [0, 'swarm'], [.05, 'boulder'], [.1, 'prism'], [.1, 'prism'], [.3, 'boulder'], [.3, 'prism'], [.5, 'boulder']]
  },
  { // enge Schlangenlinie, Bauminseln, umgestürzte Stämme
    name: 'Lianental', knot: 30, jag: 9, flat: .7, dust: '#ffe98a', foe: '#ffd84a',
    rock: ['#07150f', '#10281a', '#1c3f25', '#33301c', '#6a6230', '#5f8a3a', '#84ad4c', '#4a7030', '#ffd75e'],
    bend: (u, s) => 80 * Math.sin(u / 172 + s) + 12 * Math.sin(u / 61 + s * 2), half: (u, s) => 192 + 16 * Math.sin(u / 260 + s * 3),
    isles: C => [.27, .53, .8].map((k, i) => ({ u: C.length * k + rnd(-150, 150), len: 460, w: 42, off: i % 2 ? 22 : -22, lead: 200, room: 40 })),
    wall: 'snapper', gap: [420, 600], help: ['pods', 'swarm'], pool: [[0, 'swarm'], [0, 'swarm'], [.06, 'pods'], [.12, 'crawler'], [.3, 'pods'], [.3, 'crawler'], [.5, 'swarm'], [.5, 'crawler']]
  }
];
let site = 0, tour = Math.floor(Math.random() * SITES.length); // aktuelle Schlucht; jedes neue Spiel beginnt mit der nächsten
const here = () => SITES[site], rockTones = () => here().rock;

function makePort() {
  site = (tour + levelOf(wave) - 1) % SITES.length;
  let p, n = 0; do p = { x: rnd(W * .18, W * .82), y: rnd(H * .22, H * .78) }; while (delta(p, ship).d < 200 && ++n < 60);
  const a = rnd(0, TAU);
  port = {
    ...p, vx: Math.cos(a) * 14, vy: Math.sin(a) * 14, r: 78, a: rnd(0, TAU), hold: 0,
    pts: Array.from({ length: 17 }, (_, i) => { const k = rnd(.88, 1.08), w = i / 17 * TAU; return [Math.cos(w) * k, Math.sin(w) * k]; })
  };
}
// Landen: über den Landeplatz fliegen und den Schub loslassen, dann bremst das Schiff von selbst
function stepPort(dt, wd) {
  if (!port) return;
  move(port, wd); port.a += wd * .08;
  const d = delta(ship, port); port.near = !respawn && d.d < port.r * .95;
  if (port.near && !ship.burn) {
    const k = Math.min(1, dt * 5);
    ship.vx += (port.vx + d.x * 2.5 - ship.vx) * k; ship.vy += (port.vy + d.y * 2.5 - ship.vy) * k;
    port.hold += dt / T.canyon.landTime;
    if (port.hold >= 1) startDive();
  } else port.hold = Math.max(0, port.hold - dt * 2);
}

function startDive() {
  const C = T.canyon, lvl = levelOf(wave), events = [], P = here(), seed = rnd(0, 500), isles = P.isles(C, seed);
  release(); enemyShots = []; shots = []; notes = [];
  let n = 0;
  for (let at = 60; at < C.length - 500; at += rnd(235, 315) * Math.max(.65, 1.03 - lvl * .03)) {
    const p = at / C.length, pool = P.pool.filter(e => p >= e[0]).map(e => e[1]);
    events.push({ at, kind: n++ ? pool[Math.floor(Math.random() * pool.length)] : 'swarm' });
  }
  for (let u = 1900, side = 1; u < C.length + 300; u += rnd(...P.gap)) if (!isles.some(i => u > i.u - 60 && u < i.u + i.len + 60)) { events.push({ at: u - 2000, kind: 'wall', u, side }); side = Math.random() < .7 ? -side : side; }
  for (const i of isles) if (i.len > 220) events.push({ at: i.u - 2000, kind: 'wall', u: i.u + (i.len > 300 ? 64 : i.len / 2), side: 0 });
  events.sort((a, b) => a.at - b.at);
  dive = {
    phase: practice ? 'in' : 'land', t: 0, seed, lvl, grow: 1 + (Math.min(lvl, 10) - 1) * C.growth, cam: 0, speed: C.speed + Math.min(lvl, 10) * C.speedUp,
    events, isles, foes: [], bolts: [], shots: [], drops: [], bits: [], blasts: [], swarms: {}, boss: null, clean: true, dragX: 0, dragY: 0,
    hull: C.hull, weapon: 'pulse', power: mods.guns ? gear('guns', 'canyonPower') : 1, bag: [], arcs: [], beam: null, muzzle: 0, inv: 0, heat: 0, chain: 0, cool: 0, u: 0, v: ACROSS / 2, du: 0, dv: 0, roll: 0
  };
  dive.u = view().L * .3;
  sound('sine', 700, 160, 1.1, .16);
  if (practice === 'keeper') { // direkt vor den Kessel, ausgerüstet wie nach einem ordentlichen Anflug
    const all = Object.keys(WEAPONS); Object.assign(dive, { cam: C.length - 300, events: [], weapon: all[Math.floor(Math.random() * all.length)], power: 3 });
    dive.u = dive.cam + view().L * .3; gems = T.gemsForPulse;
  }
  if (practice) enterCanyon();
}
function enterCanyon() {
  dive.phase = 'in'; dive.t = 0;
  notes.push({ x: W / 2, y: H * .34, text: practice === 'keeper' ? 'Wächter' : here().name, t: practice === 'keeper' ? 1.2 : 1.9, big: true }, { x: W / 2, y: H * .34 + 34, text: $('pads').hidden ? 'Pfeile fliegen, Leertaste feuert' : 'Ziehen zum Fliegen, Feuer läuft von selbst', t: practice === 'keeper' ? 1.2 : 2.6, fixed: true });
}
const flying = () => dive && (dive.phase === 'in' || dive.phase === 'run' || dive.phase === 'boss');

// ---------- Gelände ----------
const smooth = (x, a, b) => ease(part01(x, a, b));
const arena = u => smooth(u, T.canyon.length + 350, T.canyon.length + 900); // Kessel des Wächters
const isleAt = u => dive.isles.find(i => u > i.u && u < i.u + i.len);
const isleBump = (u, key) => { let k = 0; for (const i of dive.isles) if (u > i.u - i.lead && u < i.u + i.len + i.lead) k = Math.max(k, smooth(u, i.u - i.lead, i.u + 60) * (1 - smooth(u, i.u + i.len - 60, i.u + i.len + i.lead)) * (key ? i[key] : 1)); return k; };
const mid = u => { const s = dive.seed, open = Math.max(arena(u), here().flat ? isleBump(u) * here().flat : 0, 1 - smooth(u, 200, 900)); return ACROSS / 2 + (open < 1 ? here().bend(u, s) * (1 - open) : 0); };
const half = u => { const h = here().half(u, dive.seed) + isleBump(u, 'room'); return h + (232 - h) * arena(u); };
const rim = (i, side, inset, salt, jag) => { const k = here().knot; return clamp(mid(i * k) + side * (half(i * k) - inset) + (hash(i * 2 + (side > 0 ? 1 : 0), salt + Math.floor(dive.seed)) - .5) * 2 * jag, 16 - (inset < 0 ? 200 : 0), ACROSS - 16 + (inset < 0 ? 200 : 0)); };
const wall = (u, side) => { const { knot, jag } = here(), i = Math.floor(u / knot), f = u / knot - i; return rim(i, side, 0, 0, jag) * (1 - f) + rim(i + 1, side, 0, 0, jag) * f; };
// Felsinseln: Mitte (off verschiebt sie zur Seite) und halbe Breite. form: rund, spitz oder länglich
const isleMid = u => { const i = isleAt(u); return mid(u) + (i ? i.off : 0); };
const isleKnot = (i, isle) => { const x = (i * 23 - isle.u) / isle.len; return x <= 0 || x >= 1 ? 0 : isle.w * (isle.form === 'rund' ? Math.sqrt(1 - (2 * x - 1) ** 2) : isle.form === 'spitz' ? 1 - Math.abs(2 * x - 1) ** 1.4 : Math.sin(x * Math.PI) ** .6 * (.86 + hash(i, 7) * .28)); };
const isleHalf = u => { const isle = isleAt(u); if (!isle) return 0; const i = Math.floor(u / 23), f = u / 23 - i; return isleKnot(i, isle) * (1 - f) + isleKnot(i + 1, isle) * f; };
const solid = (u, v, pad = 0) => { if (v < wall(u, -1) + pad || v > wall(u, 1) - pad) return true; const h = isleHalf(u); return h > 0 && Math.abs(v - isleMid(u)) < h + pad; };
// Gegner folgen einer Spur f (-1 bis 1) durch die Windungen und bleiben neben Felsinseln auf ihrer Seite
function lane(e, u, f, pad = 34) {
  const lo = wall(u, -1) + pad, hi = wall(u, 1) - pad, near = dive.isles.find(i => u > i.u - i.lead && u < i.u + i.len + i.lead);
  let v = clamp(mid(u) + f * (half(u) - pad), lo, hi);
  if (near && isleBump(u) > .5) { const m = mid(u) + near.off, h = isleHalf(u); e.lock ||= v < m ? -1 : 1; v = e.lock < 0 ? Math.min(v, m - h - pad * .8) : Math.max(v, m + h + pad * .8); } else e.lock = 0;
  return clamp(v, lo, hi);
}
// Ansicht: k Massstab, L sichtbare Länge
function view() {
  const tall = H >= W, u = W / (cv.clientWidth || W), top = tall ? 0 : (40 + safe.t) * u, k = tall ? W / ACROSS : (H - top) / ACROSS;
  return { tall, k, top, L: (tall ? H : W) / k, low: tall ? (118 + safe.b) * u / k : (safe.l + 40) * u / k };
}
const onScreen = (u, v) => { const w = view(), a = (u - dive.cam) * w.k; return w.tall ? [v * w.k, H - a] : [a, w.top + v * w.k]; };

// ---------- Ablauf in der Schlucht ----------
function puff(u, v, color, n, speed) {
  for (let i = 0; i < n && dive.bits.length < 300; i++) { const a = rnd(0, TAU), q = rnd(.15, 1) * speed; dive.bits.push({ u, v, vu: Math.cos(a) * q, vv: Math.sin(a) * q, t: rnd(.25, .8), r: rnd(1.5, 5), color }); }
}
const blast = (u, v, r) => dive.blasts.push({ u, v, r, t: 0 });
const say = (u, v, text) => { const [x, y] = onScreen(u, v); notes.push({ x: clamp(x, 60, W - 60), y, text, t: .9 }); };
const mult = () => Math.min(T.canyon.maxMult, 1 + Math.floor(dive.chain / T.canyon.chainStep));
function foeShot(u, v, a, speed = 1) { const q = T.canyon.foeShot * speed * (1 + Math.min(dive.lvl, 10) * .03); dive.shots.push({ u, v, vu: Math.cos(a) * q, vv: Math.sin(a) * q, t: 6, age: 0 }); }
function hurt() {
  if (dive.inv > 0 || guard > 0 || dive.phase !== 'run' && dive.phase !== 'boss') return;
  dive.hull--; dive.power = Math.max(1, dive.power - 1); dive.chain = 0; dive.clean = false; dive.inv = T.canyon.grace; dive.heat = 0;
  shake = 12; puff(dive.u, dive.v, '#fff1da', 20, 260); sound('sawtooth', 200, 40, .4, .2);
  if (dive.hull > 0) return;
  dive.phase = 'dead'; dive.t = 0; lives--; fx = {}; shake = 20; blast(dive.u, dive.v, 120);
  for (const c of ['#fff1da', '#d9744a', '#ff5c7a', '#7fe3d6']) puff(dive.u, dive.v, c, 22, 340);
  sound('sawtooth', 140, 25, .9, .25);
}
function hitFoe(e, damage, quiet, force) {
  if (e.dead) return;
  if (e.kind === 'prism' && e.gape < .35 && !force) { if (e.ping <= 0) { e.ping = .16; sound('square', 1400, 900, .05, .04); } return; } // Panzer zu
  e.hp -= damage; if (e.flash < -.09) e.flash = .05;
  if (e.hp > 0) { if (!quiet) sound('square', 260, 160, .05, .035); return; }
  e.dead = true;
  const F = T.canyon.foes[e.kind], before = mult(), n = F.points * before, light = e.kind === 'swarm' || F.small; dive.chain++;
  addScore(n); say(e.u, e.v, '+' + n);
  puff(e.u, e.v, here().foe, light ? 10 : 20, 240); puff(e.u, e.v, '#fff1da', 6, 160); blast(e.u, e.v, F.r * 2.2);
  sound('square', light ? 520 : 320, 50, .28, .09); shake = Math.max(shake, light ? 2 : 6);
  if (mult() > before) { const [x, y] = onScreen(dive.u + 70, dive.v); notes.push({ x: clamp(x, 80, W - 80), y, text: `Serie ×${mult()}`, t: 1.2 }); sound('sine', 500, 1000, .2, .1); }
  if (e.kind === 'swarm') { // Schwarm bis auf einen erledigt: Waffenmodul
    const s = dive.swarms[e.id]; if (++s.killed === s.size - 1) dropModule(e.u, e.v); else if (Math.random() < .25) dive.drops.push({ u: e.u, v: e.v, kind: 'gem', a: 0 });
  } else if (e.kind === 'crawler') { const s = dive.swarms[e.id]; if (++s.killed === s.size) dropModule(e.u, e.v); else if (Math.random() < .25) dive.drops.push({ u: e.u, v: e.v, kind: 'gem', a: 0 }); }
  else if (F.big && Math.random() < .5) dropModule(e.u, e.v);
  else if (!F.small && e.kind !== 'mine' && e.kind !== 'pod' && e.kind !== 'puff') {
    const repair = !F.wall && dive.hull < T.canyon.hull && Math.random() < .22;
    dive.drops.push({ u: e.u, v: e.v, kind: repair ? 'hull' : 'gem', a: 0 });
  }
  if (e.kind === 'puff') burstPuff(e);
  if (e.kind === 'boulder') for (const q of [-1, 1]) dive.foes.push({ kind: 'chunk', r: T.canyon.foes.chunk.r, hp: T.canyon.foes.chunk.hp, t: 0, a: 0, flash: -1, aim: 0, u: e.u, v: e.v + q * 14, vv: q * rnd(90, 140), q: e.q + 40, seed: q });
}
// Abwechselnd neue Waffe und Verstärkung. Der Beutel sorgt dafür, dass jede Waffe drankommt, bevor sich eine wiederholt.
function dropModule(u, v) {
  if (dive.modules = (dive.modules || 0) + 1, dive.modules % 2 === 0 && dive.power < 4) return dive.drops.push({ u, v, kind: 'power', a: 0 });
  if (!dive.bag.length) dive.bag = Object.keys(WEAPONS).filter(k => k !== dive.weapon).map(k => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map(e => e[1]);
  let weapon = dive.bag.pop(); if (weapon === dive.weapon) weapon = dive.bag.pop() || 'pulse';
  dive.drops.push({ u, v, kind: 'weapon', weapon, a: 0 });
}
function spawn(o) {
  const F = T.canyon.foes, w = view(), top = dive.cam + w.L, make = (kind, x) => dive.foes.push({ kind, r: F[kind].r, hp: kind === 'swarm' ? F[kind].hp : Math.round(F[kind].hp * dive.grow), t: 0, a: Math.PI, flash: -1, aim: 0, v: ACROSS / 2, ...x });
  const many = k => dive.foes.filter(e => e.kind === k && !e.dead).length;
  if (o.kind === 'crawler' && many('crawler') || ['jelly', 'prism'].includes(o.kind) && many(o.kind) > 1) o = { kind: 'swarm' }; // davon nie zu viele zugleich
  if (o.kind === 'swarm' && site) { // Falter, Eiskeil, Wespen
    const id = Math.random(), size = [0, 6, 5, 5][site], fire = Math.floor(rnd(0, size)), f = rnd(-.6, .6); dive.swarms[id] = { size, killed: 0 };
    for (let i = 0; i < size; i++) { const row = Math.ceil(i / 2); make('swarm', { id, i, way: site, u: top + 40, t: site === 1 ? -i * .22 : 0, s: w.L + 40 + (site === 2 ? row * 34 : i * 24), ph: rnd(0, TAU), f: site === 1 ? -.8 + 1.6 * ((i * 3) % size) / (size - 1) : f, side: row * (i % 2 ? 1 : -1), q: 0, fire: i === fire || (site === 2 || dive.lvl > 2) && i === (fire + 2) % size }); }
  } else if (o.kind === 'swarm' || o.kind === 'pincer') for (let side = 0, base = rnd(0, TAU), wide = o.kind === 'pincer' ? .9 : rnd(.65, .98); side < (o.kind === 'pincer' ? 2 : 1); side++) { // Zange: zwei gegenläufige Schwärme
    const id = Math.random(), size = o.kind === 'pincer' ? 5 : 6, ph = base + side * Math.PI, fire = Math.floor(rnd(1, 4)); dive.swarms[id] = { size, killed: 0 };
    for (let i = 0; i < size; i++) make('swarm', { id, i, u: top + 40, t: -i * .24, ph, wide, fire: i === fire || dive.lvl > 2 && i === fire + 1 });
  }
  if (o.kind === 'pods') { const gap = Math.floor(rnd(0, 4)), u = top + 60; let lead = true; for (let i = 0; i < 4; i++) if (i !== gap) { make('pod', { u, v: lane({}, u, -.85 + i * .57, 26), fuse: 0, lead }); lead = false; } } // an einer Ranke quer durch die Schlucht
  if (o.kind === 'puff') for (let i = 0, f = rnd(-.8, .2); i < 2; i++) make('puff', { u: top + 40, s: w.L + 40 + i * 90, f: f + i * .7, ph: rnd(0, TAU), fuse: 0 });
  if (o.kind === 'jelly') make('jelly', { u: top + 60, s: w.L + 60, ph: rnd(0, TAU), cool: rnd(.3, .9) });
  if (o.kind === 'prism') make('prism', { u: top + 60, s: w.L + 60, goal: rnd(.66, .8), ph: rnd(0, TAU), cool: rnd(.6, 1.1), open: 0, gape: 0, ping: 0 });
  if (o.kind === 'boulder') for (const q of Math.random() < .3 ? [-1, 1] : [-1, 0, 1]) { const u = top + 50 + (q + 1) * 60; make('boulder', { u, s: u - dive.cam, v: mid(u) + q * 70, vv: rnd(80, 140) * (Math.random() < .5 ? -1 : 1), q: rnd(95, 150), seed: rnd(0, 99) }); }
  if (o.kind === 'crawler') { const id = Math.random(), ph = rnd(0, TAU); dive.swarms[id] = { size: 8, killed: 0 }; for (let i = 0; i < 8; i++) make('crawler', { id, i, u: top + 40, p: 0, ph, cool: 1.2 }); }
  if (o.kind === 'wall') { // sitzt am Fels, side 0 auf einer Felsinsel
    const kind = here().wall, u = o.u, m = o.side ? 0 : isleMid(u), q = o.side || (Math.random() < .5 ? -1 : 1), edge = o.side ? wall(u, q) - q * 6 : m, x = { u, side: o.side, v: edge, cool: rnd(.6, 1.6) };
    if (kind === 'lens') { const way = o.side ? -q : q; let end = edge + way * 24; while (!solid(u, end) && end > 0 && end < ACROSS) end += way * 6; x.end = end; x.beam = 0; }
    if (kind === 'snapper') { const way = o.side ? q : -q; Object.assign(x, { bu: u, bv: o.side ? wall(u, q) : m - way * isleHalf(u), side: way, k: 0 }); x.v = x.bv - way * 26; }
    make(kind, x);
  }
  if (o.kind === 'mines') { const gap = Math.floor(rnd(0, 4)); for (let i = 0; i < 4; i++) if (i !== gap) { const u = top + 50 + rnd(0, 60), e = {}; make('mine', { u, v: lane(e, u, -.85 + i * .57, 24), fuse: 0 }); } } // Sperre mit einer Lücke
  if (o.kind === 'hunter' && dive.foes.filter(e => e.kind === 'hunter').length < 2) make('hunter', { u: top + 60, s: w.L + 60, goal: rnd(.66, .8), ph: rnd(0, TAU), cool: rnd(.9, 1.5), burst: 0 });
  if (o.kind === 'drill') make('drill', { u: top + 30, s: w.L + 30, f: null, dash: 0 });
}
function stepFoe(e, dt, w) {
  e.t += dt; e.flash -= dt;
  const aimAt = () => Math.atan2(dive.v - e.v, dive.u - e.u), glide = (v, q) => e.v += clamp(v - e.v, -q * dt, q * dt);
  if (e.kind === 'swarm') {
    if (e.t < 0) { e.u = dive.cam + w.L + 40; return; }
    if (e.way) stepPack(e, dt, w, glide); else {
    e.u = dive.cam + w.L + 40 - e.t * 235; const old = e.v, v = lane(e, e.u, clamp(Math.sin(e.t * 1.35 + e.ph) * 3.2, -1, 1) * e.wide, 24);
    if (!e.seen) { e.seen = true; e.v = v; } else glide(v, 480);
    e.a = Math.PI - clamp((e.v - old) / Math.max(dt, .001) / 420, -.7, .7); }
    if (e.fire && e.t > (e.way > 1 ? 1.75 : 1.3)) { e.fire = false; foeShot(e.u, e.v, aimAt()); }
  }
  if (e.kind === 'turret') {
    const s = e.u - dive.cam; let turn = aimAt() - e.a; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    if (!(e.aim > 0)) e.a += clamp(turn, -2.6 * dt, 2.6 * dt);
    if (s < w.L - 20 && e.u > dive.u + 40) {
      if (e.aim > 0) { if ((e.aim -= dt) <= 0) { foeShot(e.u + Math.cos(e.a) * 28, e.v + Math.sin(e.a) * 28, e.a); e.cool = e.twin ? rnd(1.4, 2) / (1 + Math.min(dive.lvl, 10) * .05) : .2; e.twin = !e.twin; sound('sawtooth', 380, 130, .12, .05); } }
      else if ((e.cool -= dt) <= 0) e.aim = .45;
    } else e.aim = 0;
  }
  if (e.kind === 'hunter') {
    const goal = e.t > 9 ? w.L + 90 : w.L * e.goal; e.s += clamp(goal - e.s, -300 * dt, 220 * dt); e.u = dive.cam + e.s;
    if (Math.abs(e.v - dive.v) < 46 && e.t > .8) e.ph += dt * 1.7; // schert aus der Schusslinie aus
    glide(lane(e, e.u, Math.sin(e.t * 1.3 + e.ph) * .85, 40), e.t < .1 ? 9999 : 260);
    if (e.t > 9 && e.s > w.L + 70) e.dead = true;
    if (e.aim > 0) { if ((e.aim -= dt) <= 0) { e.burst = 3; e.next = 0; } }
    else if (e.burst > 0) { if ((e.next -= dt) <= 0) { e.burst--; e.next = .16; for (const q of [-13, 13]) foeShot(e.u - 24, e.v + q, aimAt(), 1.1); sound('sawtooth', 460, 160, .1, .05); if (!e.burst) e.cool = 1.8; } }
    else if (e.t < 8.5 && (e.cool -= dt) <= 0) e.aim = .5;
  }
  if (e.kind === 'drill') { // peilt an, zeigt die Bahn, rast dann der Schlucht entlang
    if (!e.dash) {
      e.s += (w.L - 60 - e.s) * Math.min(1, dt * 4); e.u = dive.cam + e.s;
      if (e.t < .75) { e.f = clamp((dive.v - mid(dive.u)) / (half(dive.u) - 26), -1, 1); glide(lane(e, e.u, e.f, 26), 380); }
      else { glide(lane(e, e.u, e.f, 26), 700); if (e.t > 1.35) { e.dash = 200; sound('sawtooth', 120, 700, .5, .1); } }
    } else { e.dash = Math.min(860, e.dash + 1500 * dt); e.u += (dive.speed - e.dash) * dt; glide(lane(e, e.u, e.f, 26), 700); if (Math.random() < .5) puff(e.u + 26, e.v, '#ee9a68', 1, 50); }
  }
  if (e.kind === 'mine') { // steht still, zündet in der Nähe des Schiffs und streut Splitter
    if (!e.fuse && Math.hypot(e.u - dive.u, e.v - dive.v) < 135) { e.fuse = .55; sound('square', 880, 880, .08, .05); }
    if (e.fuse && (e.fuse -= dt) <= 0) { e.dead = true; blast(e.u, e.v, 70); puff(e.u, e.v, '#ffb066', 14, 240); shake = Math.max(shake, 5); sound('triangle', 160, 35, .35, .16); for (let i = 0; i < 8; i++) foeShot(e.u, e.v, e.a + i / 8 * TAU, .75); }
  }
  stepNative(e, dt, w, glide, aimAt);
  if (e.u < dive.cam - 60 && !e.bu) e.dead = true;
}
// ---------- Gegner der Pilzgrotte, der Frostspalte und des Lianentals ----------
const seesShip = e => e.u < dive.cam + view().L - 20 && e.u > dive.u + 40;
// Schwärme fliegen je Schlucht anders: 1 Falter flattern lose, 2 Eiskeil sammelt sich und stösst vor, 3 Wespen kreisen und stechen einzeln
function stepPack(e, dt, w, glide) {
  const old = e.v; let v;
  if (e.way === 1) { e.s = w.L + 40 - e.t * 185 + Math.sin(e.t * 3.1 + e.ph) * 24; e.u = dive.cam + e.s; v = lane(e, e.u, clamp(e.f + Math.sin(e.t * 1.9 + e.ph) * .5, -1, 1), 24); }
  if (e.way === 2) {
    if (e.t < 1.7) e.f = clamp((dive.v - mid(dive.u)) / (half(dive.u) - 26), -.8, .8); else if (!e.go) { e.go = 1; if (!e.i) sound('sawtooth', 200, 620, .35, .07); }
    e.q = e.t < .9 ? 330 : e.t < 1.7 ? Math.max(20, e.q - 700 * dt) : Math.min(640, e.q + 1100 * dt); e.s -= e.q * dt; e.u = dive.cam + e.s;
    v = clamp(lane(e, e.u, e.f, 26) + e.side * 25, wall(e.u, -1) + 20, wall(e.u, 1) - 20);
  }
  if (e.way === 3) {
    const wait = 1.5 + e.i * .42, a = e.t * 4.2 + e.i * TAU / 5;
    if (e.t < wait) { const goal = w.L * .7 + Math.cos(a) * 46; e.s += clamp(goal - e.s, -520 * dt, 300 * dt); e.u = dive.cam + e.s; v = lane(e, e.u, e.f, 40) + Math.sin(a) * 46; }
    else { if (!e.go) { e.go = 1; e.f = clamp((dive.v - mid(dive.u)) / (half(dive.u) - 24), -1, 1); e.q = -60; sound('sawtooth', 640, 420, .16, .04); } e.q = Math.min(560, e.q + 1300 * dt); e.s -= e.q * dt; e.u = dive.cam + e.s; v = lane(e, e.u, e.f, 22); }
  }
  if (!e.seen) { e.seen = true; e.v = v; } else glide(v, e.way === 1 ? 300 : 460);
  e.a = Math.PI - clamp((e.v - old) / Math.max(dt, .001) / 420, -.7, .7);
}
const burstPuff = e => { for (let i = 0; i < 3; i++) dive.foes.push({ kind: 'spore', r: T.canyon.foes.spore.r, hp: 1, t: 0, a: Math.PI, flash: -1, aim: 0, u: e.u, v: e.v, kick: (i - 1) * 260 }); puff(e.u, e.v, '#ffc49a', 12, 200); };
function stepNative(e, dt, w, glide, aimAt) {
  if (e.kind === 'shroom') { // Pilzwerfer: schwillt an und wirft eine langsame Sporenwolke
    if (!seesShip(e)) { e.aim = 0; return; }
    if (e.aim > 0) { if ((e.aim -= dt) <= 0) { const a = aimAt(); for (let i = 0; i < 5; i++) foeShot(e.u, e.v, a + (i - 2) * .27, i % 2 ? .82 : .6); e.cool = rnd(1.7, 2.4) / (1 + Math.min(dive.lvl, 10) * .05); puff(e.u, e.v, '#ffc49a', 6, 120); sound('triangle', 260, 90, .2, .09); } }
    else if ((e.cool -= dt) <= 0) e.aim = .6;
  }
  if (e.kind === 'jelly') { // Qualle: treibt heran und stösst Ringe aus, durch die man hindurch muss
    e.s -= (e.s > w.L * .82 ? 270 : 78) * dt; e.u = dive.cam + e.s; glide(lane(e, e.u, Math.sin(e.t * .75 + e.ph) * .7, 44), e.t < .1 ? 9999 : 130);
    if (e.aim > 0) { if ((e.aim -= dt) <= 0) { e.turn = (e.turn || 0) + 1; for (let i = 0; i < 9; i++) foeShot(e.u, e.v, (i + e.turn * .5) / 9 * TAU, .62); e.cool = 2; sound('sine', 420, 190, .3, .1); } }
    else if (seesShip(e) && (e.cool -= dt) <= 0) e.aim = .5;
  }
  if (e.kind === 'puff') { // Blähspore: platzt beim Treffer oder in der Nähe des Schiffs in drei Sporen
    e.s -= 88 * dt; e.u = dive.cam + e.s; glide(lane(e, e.u, clamp(e.f + Math.sin(e.t * 1.1 + e.ph) * .3, -1, 1), 30), e.t < .1 ? 9999 : 90);
    if (!e.fuse && Math.hypot(e.u - dive.u, e.v - dive.v) < 130) { e.fuse = .5; sound('sine', 300, 700, .4, .06); }
    if (e.fuse && (e.fuse -= dt) <= 0) { e.dead = true; blast(e.u, e.v, 50); burstPuff(e); sound('triangle', 300, 70, .25, .1); }
  }
  if (e.kind === 'spore') { // peilt das Schiff an, aber träge
    e.u += (dive.speed - 60 - Math.min(150, e.t * 170)) * dt; if (e.t < .4) e.v += e.kick * (1 - e.t / .4) * dt; else glide(dive.v, 85);
    const lo = wall(e.u, -1) + 10, hi = wall(e.u, 1) - 10; e.v = clamp(e.v, lo, hi); if (solid(e.u, e.v)) { e.dead = true; puff(e.u, e.v, '#ffc49a', 5, 90); }
  }
  if (e.kind === 'prism') { // Prisma: der Panzer hält alles ab, offen ist es nur zum Feuern
    e.ping -= dt; const goal = e.t > 11 ? w.L + 90 : w.L * e.goal; e.s += clamp(goal - e.s, -300 * dt, 220 * dt); e.u = dive.cam + e.s;
    const f = clamp((dive.v - mid(dive.u)) / (half(dive.u) - 40), -1, 1); glide(lane(e, e.u, clamp(f * .8 + Math.sin(e.t * 1.1 + e.ph) * .25, -1, 1), 40), e.t < .1 ? 9999 : e.open > 0 ? 45 : 170);
    if (e.t > 11 && e.s > w.L + 70) e.dead = true;
    if (e.open > 0) { e.open -= dt; if (e.shots && (e.next -= dt) <= 0) { e.shots--; e.next = .2; const a = Math.PI + clamp(Math.atan2(dive.v - e.v, e.u - dive.u), -.3, .3) * -1; for (const q of [-17, 17]) foeShot(e.u - 26, e.v + q, a, 1.5); if (e.shots % 2) for (const q of [-.42, .42]) foeShot(e.u - 26, e.v, Math.PI + q, 1.1); sound('square', 1100, 500, .09, .05); } if (e.open <= 0) e.cool = 1.4; }
    else if (e.t < 10 && (e.cool -= dt) <= 0) { e.open = 1.9; e.shots = 4; e.next = .65; sound('triangle', 500, 900, .2, .06); }
    e.gape += ((e.open > 0 ? 1 : 0) - e.gape) * Math.min(1, dt * 9);
  }
  if (e.kind === 'boulder' || e.kind === 'chunk') { // Eisbrocken: rollt von Wand zu Wand, zerbricht in zwei Stücke
    const pad = e.r + 5; e.u += (dive.speed - e.q) * dt; e.s = e.u - dive.cam; e.a += e.vv * dt * .02; e.v += e.vv * dt;
    const free = lane(e, e.u, clamp((e.v - mid(e.u)) / Math.max(1, half(e.u) - pad), -1, 1), pad); if (Math.abs(free - e.v) > .5) { if ((free - e.v) * e.vv < 0) { e.vv *= -1; if (e.r > 20 && e.s < w.L) { puff(e.u, e.v, '#d3eff7', 4, 110); sound('triangle', 130, 70, .1, .05); } } glide(free, 400); }
  }
  if (e.kind === 'lens') { // Frostlinse: Strahl quer durch die Schlucht, immer nur kurz
    if (e.u > dive.cam + w.L - 20) return;
    if (e.beam > 0) { if ((e.beam -= dt) <= 0) e.cool = 1.7; else if (flying() && Math.abs(dive.u - e.u) < 13 && (dive.v - e.v) * (dive.v - e.end) < 0) hurt(); }
    else if (e.aim > 0) { if ((e.aim -= dt) <= 0) { e.beam = .8; if (seesShip(e)) sound('sawtooth', 900, 300, .4, .05); } }
    else if ((e.cool -= dt) <= 0) e.aim = .8;
  }
  if (e.kind === 'snapper') { // Schnapper: lauert am Rand, reisst das Maul auf und stösst einmal zu
    const ru = e.bu - 8 + Math.sin(e.t * 1.7) * 5, rv = e.bv + e.side * -26, d = Math.hypot(dive.u + 60 - e.bu, dive.v - e.bv);
    if (e.k > 0) { e.k += dt; const p = e.k < .2 ? ease(e.k / .2) : e.k < .32 ? 1 : 1 - ease(part01(e.k, .32, 1)); e.u = ru + (e.tu - ru) * p; e.v = rv + (e.tv - rv) * p; if (e.k >= 1) { e.k = 0; e.cool = rnd(.7, 1.2); } }
    else {
      e.u = ru; e.v = rv; e.a = aimAt();
      if (e.aim > 0) { if ((e.aim -= dt) <= 0) { const u = dive.u + dive.speed * .2, l = Math.hypot(u - ru, dive.v - rv) || 1, q = Math.min(205, l) / l; e.tu = ru + (u - ru) * q; e.tv = rv + (dive.v - rv) * q; e.a = Math.atan2(e.tv - rv, e.tu - ru); e.k = .001; sound('sawtooth', 150, 480, .16, .1); } }
      else if ((e.cool -= dt) <= 0 && d < 265 && e.bu > dive.u - 60) { e.aim = .5; sound('square', 240, 330, .12, .04); }
    }
    if (e.bu < dive.cam - 60) e.dead = true;
  }
  if (e.kind === 'crawler') { // Raupe: windet sich durch die Schlucht und wird mit jedem verlorenen Glied schneller
    const team = dive.foes.filter(o => o.id === e.id && !o.dead); e.head = !team.some(o => o.i < e.i);
    e.p += (112 + (8 - team.length) * 13) * dt; const p = e.p - e.i * 21; e.s = w.L + 40 - p; e.u = dive.cam + e.s; const u0 = e.u, v0 = e.v;
    glide(lane(e, e.u, clamp(Math.sin(p / 125 + e.ph) * 1.5, -1, 1) * .92, 24), p < 5 ? 9999 : 400);
    e.a = Math.atan2(e.v - v0, -110 * dt); if (e.head && seesShip(e) && (e.cool -= dt) <= 0) { e.cool = 1.8; foeShot(e.u, e.v, aimAt(), .95); sound('square', 300, 170, .1, .05); }
  }
  if (e.kind === 'pod') { // Samenkapsel: springt in der Nähe des Schiffs auf und spuckt einen Fächer
    if (!e.fuse && Math.hypot(e.u - dive.u, e.v - dive.v) < 150) { e.fuse = .55; sound('square', 620, 620, .08, .05); }
    if (e.fuse && (e.fuse -= dt) <= 0) { e.dead = true; blast(e.u, e.v, 55); puff(e.u, e.v, '#ffd84a', 14, 220); sound('triangle', 220, 60, .3, .14); const a = aimAt(); for (let i = 0; i < 6; i++) foeShot(e.u, e.v, a + (i - 2.5) * .24, .95); }
  }
}
// ---------- Wächter am Ende der Schlucht ----------
// Sechs Segmente schützen den Kern: Geschütze feuern, Platten halten Schüsse ab, Brutkammern setzen Gegner aus.
// Erst wenn alle zerstört sind, ist der Kern verwundbar. Dann greift der Wächter selbst an, auch mit Rammstössen.
const segsLeft = type => dive.boss.segs.filter(p => p.hp > 0 && (!type || p.type === type));
function stepKeeper(dt, w) {
  const b = dive.boss, open = !segsLeft().length, hard = open && b.hp < b.max * .5, c = b.act, home = w.L * .75;
  b.t += dt; b.flash -= dt; b.ping -= dt; for (const p of b.segs) p.flash -= dt;
  b.open = clamp(b.open + (open ? dt * 1.5 : 0), 0, 1);
  // Takt und Vorstoss ändern sich gleitend, damit der Wächter nie springt
  const ram = c?.kind === 'ram'; b.pace += ((ram ? 0 : hard ? 1.35 : open ? 1.1 : .75) - b.pace) * Math.min(1, dt * (ram ? 6 : 1.5));
  if (ram && c.aim <= 0 && !c.back) { c.v = Math.min(820, (c.v || 0) + 1900 * dt); b.s -= c.v * dt; if (b.s < w.low + 80) { c.back = true; shake = 12; sound('triangle', 120, 32, .5, .22); puff(b.u - 60, b.v, '#ffb066', 18, 260); for (let i = 0; i < 12; i++) foeShot(b.u, b.v, i / 12 * TAU, .8); } }
  else b.s += clamp(home - b.s, -170 * dt, (ram ? 330 : 170) * dt);
  if (ram && c.back && b.s > home - 5) { b.act = null; b.cool = .5; }
  b.sway += b.pace * dt; b.u = dive.cam + b.s; b.v = ACROSS / 2 + Math.sin(b.sway) * 78;
  for (const p of b.segs) { p.u = b.u + p.du; p.v = b.v + p.dv; p.a = Math.atan2(dive.v - p.v, dive.u - p.u); }
  if (b.t < 2.2) return;
  // Nachschub: kleine Gegner fliegen während des ganzen Kampfs ein
  if ((b.help -= dt) <= 0) {
    b.help = T.canyon.helpers[open ? 1 : 0] * rnd(.85, 1.15) * Math.max(.6, 1 - dive.lvl * .04); b.helped = (b.helped || 0) + 1;
    if (dive.foes.filter(e => !e.dead).length < 14) spawn({ kind: b.helped % 3 === 0 ? here().help[0] : b.helped % 4 === 0 ? here().help[1] : 'swarm' });
  }
  if (b.act && !ram) {
    if ((c.aim -= dt) > 0) return;
    if ((c.next -= dt) <= 0) {
      const n = c.n++, guns = segsLeft('gun');
      if (c.kind === 'fan') { c.next += .42; for (let i = 0; i < 9; i++) foeShot(b.u - 82, b.v, Math.PI + (i - 4 + (n % 2 ? .5 : 0)) * .19, .9); if (n >= (hard ? 3 : 2)) b.act = null; }
      if (c.kind === 'guns') { c.next += .24; for (const p of guns) foeShot(p.u + Math.cos(p.a) * 40, p.v + Math.sin(p.a) * 40, p.a, 1.15); if (n >= 3 || !guns.length) b.act = null; }
      if (c.kind === 'spiral') { // jeder Wächter hat hier sein eigenes Muster
        c.next += hard ? .07 : .085; if (n >= 30) b.act = null;
        if (site === 0) for (const q of [-1, 1]) foeShot(b.u - 50, b.v, Math.PI + q * Math.sin(n * .23) * 1.15, .85);
        if (site === 1 && n % 9 === 0) for (let i = 0; i < 18; i++) foeShot(b.u, b.v, (i + (n / 9 % 2) * .5) / 18 * TAU, .6); // Ringe, versetzt
        if (site === 2 && n % 8 === 0) { const gap = Math.floor(rnd(0, 6)); for (let i = 0; i < 8; i++) if (i !== gap && i !== gap + 1) foeShot(b.u - 40, ACROSS / 2 + (i - 3.5) * 56, Math.PI, 1.05); } // Gitter mit einer Lücke
        if (site === 3 && n % 2 === 0) for (const q of [-.16, 0, .16]) foeShot(b.u - 50, b.v, Math.PI + Math.sin(n * .2 + b.turn) * .95 + q, .95); // Peitsche
      }
      if (c.kind === 'brood') { c.next += .3; for (const p of segsLeft('hatch')) hatch(p, w); if (n >= 2 || !segsLeft('hatch').length) b.act = null; }
      if (c.kind === 'guns' || n % 3 === 0) sound('sawtooth', 340, 120, .12, .06);
      if (!b.act) b.cool = hard ? .4 : open ? .55 : .8;
    }
  } else if (ram) { if (c.aim > 0 && (c.aim -= dt) <= 0) sound('sawtooth', 90, 520, .5, .16); }
  else if ((b.cool -= dt) <= 0) {
    const list = open ? ['spiral', 'ram', 'fan'] : [segsLeft('gun').length ? 'guns' : 'spiral', 'fan', segsLeft('hatch').length ? 'brood' : segsLeft('gun').length ? 'guns' : 'fan'], kind = list[b.turn++ % 3];
    b.act = { kind, aim: kind === 'ram' ? .95 : .6, next: 0, n: 0 }; if (kind === 'ram') sound('square', 420, 420, .5, .07);
  }
}
// Brutkammer setzt ein kleines Schiff aus, das wie ein Schwarmgegner weiterfliegt
function hatch(p, w) {
  const F = T.canyon.foes.swarm, u = p.u - dive.cam; dive.swarms.brood = { size: 1e9, killed: 0 };
  dive.foes.push({ kind: 'swarm', id: 'brood', i: 0, r: F.r, hp: F.hp, t: (w.L + 40 - u) / 235, ph: rnd(0, TAU), wide: rnd(.5, .95), seen: true, u: p.u, v: p.v, a: Math.PI, flash: -1, aim: 0 });
  puff(p.u - 14, p.v, '#ffb066', 5, 120); sound('square', 300, 620, .12, .05);
}
function hitKeeper(part, damage, quiet) {
  const b = dive.boss;
  if (b.dead || part.hp <= 0) return;
  if (part === b && segsLeft().length) { if (b.ping <= 0) { b.ping = .16; sound('square', 1400, 900, .05, .04); } return; } // Kern noch geschützt
  part.hp -= damage; if (part.flash < -.09) part.flash = .05; if (!quiet) sound('square', 220, 130, .05, .035);
  if (part.hp > 0) return;
  if (part !== b) {
    const left = segsLeft().length, n = T.canyon.segPoints; puff(part.u, part.v, '#ff5c7a', 26, 260); puff(part.u, part.v, '#fff1da', 10, 160); blast(part.u, part.v, 80); shake = 10; addScore(n); say(part.u, part.v, '+' + n); sound('sawtooth', 260, 35, .45, .16);
    if (left % 2) dive.drops.push({ u: part.u, v: part.v, kind: 'gem', a: 0 }); else if (left === 2) dive.drops.push({ u: part.u, v: part.v, kind: dive.hull < T.canyon.hull ? 'hull' : 'power', a: 0 }); else dropModule(part.u, part.v);
    if (!left) { if (dive.hull < T.canyon.hull) dive.drops.push({ u: b.u - 90, v: b.v, kind: 'hull', a: 0 }); b.act = null; b.cool = 1.3; b.turn = 0; shake = 16; blast(b.u, b.v, 130); notes.push({ x: W / 2, y: H * .42, text: 'Kern offen', t: 1.6, big: true }); sound('sine', 330, 990, .5, .16); }
    return;
  }
  b.dead = true; b.flash = -1; for (const e of dive.foes) if (!e.dead && !(e.t < 0)) { e.dead = true; blast(e.u, e.v, 40); puff(e.u, e.v, '#ff5c7a', 8, 200); }
  dive.foes = [];
  dive.phase = 'won'; dive.t = 0; dive.shots = []; shake = 20; lastBang = 0;
  const n = T.canyon.bossPoints * dive.lvl; addScore(n); gems = T.gemsForPulse;
  if (dive.clean) addScore(T.canyon.cleanPoints);
  notes = [{ x: W / 2, y: H * .3, text: 'Schlucht geräumt', t: 2.6, big: true }, { x: W / 2, y: H * .3 + 34, text: `+${n} und volle Druckwelle`, t: 2.6, fixed: true }];
  if (dive.clean) notes.push({ x: W / 2, y: H * .3 + 62, text: `Ohne Treffer +${T.canyon.cleanPoints}`, t: 2.6, fixed: true });
  earn(T.yard.keeper, H * .3 + (dive.clean ? 90 : 62));
  sound('triangle', 220, 880, 1, .2);
}
let lastBang = 0;

// Alles, was gerade getroffen werden kann
function targets() { const t = dive.foes.filter(e => !e.dead && !(e.t < 0)); return dive.phase === 'boss' ? [...t, ...[...dive.boss.segs, dive.boss].filter(p => p.hp > 0)] : t; }
const strike = (o, damage, quiet) => o.kind ? hitFoe(o, damage, quiet) : hitKeeper(o, damage, quiet);
function boom(u, v, damage, r) {
  blast(u, v, r * 1.2); puff(u, v, '#c9a2ff', 7, 200); sound('triangle', 190, 50, .2, .08);
  for (const o of targets()) if (Math.hypot(o.u - u, o.v - v) < r + o.r * .6) strike(o, damage, true);
}
function fireWeapon() {
  const p = dive.power, C = T.canyon, k = dive.weapon, span = 1 - Math.abs(dive.roll) * .25;
  const add = (dv, a = 0, du = 26, o = {}) => { const q = o.speed || C.boltSpeed; dive.bolts.push({ kind: k, u: dive.u + du, v: dive.v + dv, vu: Math.cos(a) * q, vv: Math.sin(a) * q, a, life: 3, damage: 1, r: 2, ...o }); };
  dive.muzzle = .04;
  if (k === 'pulse') {
    const damage = [1.4, 1.9, 1.9, 2.6][p - 1]; // höhere Stufen treffen härter, nicht breiter
    add(-6 * span, 0, 34, { damage }); add(6 * span, 0, 34, { damage }); if (p >= 3) add(0, 0, 44, { damage });
    sound('square', 820, 260, .07, .03);
  }
  if (k === 'scatter') { const n = 6 + p; for (let i = 0; i < n; i++) add(0, (i / (n - 1) - .5) * .3 + rnd(-.02, .02), 34, { speed: rnd(860, 1040), life: rnd(.58, .68), damage: 1.6, r: 2 }); sound('sawtooth', 300, 70, .14, .07); }
  if (k === 'rocket') { const lock = ahead(12), n = [2, 2, 3, 4][p - 1]; for (let i = 0; i < n; i++) { const o = i - (n - 1) / 2; add(o * 12, 0, 6, { speed: 300, life: 2.2, damage: p > 1 ? 5.5 : 4.5, r: 3, lock }); } sound('sawtooth', 130, 420, .25, .06); }
  if (k === 'bounce') { for (const a of [[0], [-.07, .07], [-.07, .07], [-.12, 0, .12]][p - 1]) add(a * 90, a, 30, { speed: 760, bounces: p > 3 ? 2 : 1, damage: p > 2 ? 4.4 : 3.6, r: 4 }); sound('triangle', 700, 420, .1, .07); }
  if (k === 'arc') fireArc(p);
}
// Nächster Gegner in der Schusslinie, seitlich höchstens wide neben dem Schiff
function ahead(wide) { let best = null; for (const o of targets()) if (o.u > dive.u + 10 && o.u < dive.cam + view().L && Math.abs(o.v - dive.v) < o.r + wide && (!best || o.u < best.u)) best = o; return best; }
// Blitz: Das erste Ziel muss in der Schusslinie liegen, danach springt er weiter
function fireArc(p) {
  const clear = (a, b) => { for (let i = 1; i < 8; i++) if (solid(a.u + (b.u - a.u) * i / 8, a.v + (b.v - a.v) * i / 8, -8)) return false; return true; };
  const list = targets().filter(o => o.u < dive.cam + view().L), hit = new Set(), pts = [[dive.u + 34, dive.v]]; let from = { u: dive.u + 34, v: dive.v }, reach = 560;
  for (let i = 0; i <= Math.ceil(p / 2); i++) {
    let best = null, d0 = reach; for (const o of list) { const d = Math.hypot(o.u - from.u, o.v - from.v) - o.r; if (!hit.has(o) && d < d0 && (i || o.u > dive.u + 10 && Math.abs(o.v - dive.v) < o.r + 1) && clear(from, o)) { d0 = d; best = o; } }
    if (!best) break;
    hit.add(best); pts.push([best.u, best.v]); from = best; reach = 130;
  }
  if (!hit.size) { pts.push([dive.u + 170, dive.v + rnd(-14, 14)]); }
  dive.arcs.push({ pts, t: .13, seed: Math.random() * 99 }); sound('square', rnd(900, 1300), 180, .1, .045);
  const first = [...hit][0];
  for (const o of hit) { puff(o.u, o.v, '#8fc7ff', 3, 150); strike(o, (4.6 + p * 1.6) * (o === first ? 1 : .35), true); }
}
function fireLaser() {
  const p = dive.power, w = view(), wide = p; let end = dive.u + 36; const top = dive.cam + w.L; while (end < top && !solid(end, dive.v)) end += 12;
  dive.beam = { u: Math.min(end, top), wide };
  if (dive.cool > 0) return;
  dive.cool = WEAPONS.laser.delay;
  if (end < top) puff(end, dive.v, '#7fe3d6', 1, 120);
  for (const o of targets()) if (o.u > dive.u && o.u - o.r < dive.beam.u && Math.abs(o.v - dive.v) < o.r + wide) { puff(o.u - o.r * .6, dive.v, '#d8fffa', 1, 130); o.burn = dive.t - (o.burnt ?? -9) < .16 ? Math.min(1, o.burn + .11) : 0; o.burnt = dive.t; strike(o, (6 + (18 + p * 6) * o.burn) * WEAPONS.laser.delay, true); }
}
function stepBolts(dt, w) {
  const d = dive;
  for (const s of d.bolts) {
    if (s.kind === 'rocket') { // lenkt nur auf das beim Abschuss erfasste Ziel, sonst geradeaus
      const best = s.lock && !s.lock.dead && s.lock.hp > 0 && s.lock.u > s.u ? s.lock : null;
      if (best) { let q = Math.atan2(best.v - s.v, best.u - s.u) - s.a; q = Math.atan2(Math.sin(q), Math.cos(q)); s.a += clamp(q, -2.6 * dt, 2.6 * dt); }
      const q = Math.min(760, Math.hypot(s.vu, s.vv) + 900 * dt); s.vu = Math.cos(s.a) * q; s.vv = Math.sin(s.a) * q;
      if (Math.random() < .5) puff(s.u - Math.cos(s.a) * 14, s.v - Math.sin(s.a) * 14, Math.random() < .5 ? '#fff1da' : '#c9a2ff', 1, 30);
    }
    s.u += (s.vu + d.speed) * dt; s.v += s.vv * dt;
    if ((s.life -= dt) <= 0 || s.u > d.cam + w.L + 20 || s.u < d.cam - 20) { s.dead = true; continue; }
    for (const o of targets()) if (Math.hypot(o.u - s.u, o.v - s.v) < o.r + s.r) {
      s.dead = true; if (s.kind === 'rocket') boom(s.u, s.v, s.damage, 32); else { puff(s.u, s.v, WEAPONS[s.kind].color, 2, 110); strike(o, s.kind === 'scatter' ? s.damage * Math.min(1, .25 + s.life * 1.3) : s.damage); } // Streuer verliert mit der Distanz an Wirkung
      break;
    }
    if (s.dead || !solid(s.u, s.v)) continue;
    if (s.bounces-- > 0) { s.damage *= .45; // prallt ab, weg von der getroffenen Wand oder Insel
      const m = isleMid(s.u), h = isleHalf(s.u), lo = wall(s.u, -1), hi = wall(s.u, 1);
      if (h > 0 && Math.abs(s.v - m) < h) { const q = s.v < m ? -1 : 1; s.vv = q * Math.max(120, Math.abs(s.vv)); s.v = m + q * (h + 3); }
      else if (s.v < lo) { s.vv = Math.max(120, Math.abs(s.vv)); s.v = lo + 3; } else { s.vv = -Math.max(120, Math.abs(s.vv)); s.v = hi - 3; }
      s.a = Math.atan2(s.vv, s.vu); puff(s.u, s.v, '#ffe45c', 3, 160); sound('triangle', 1500, 1100, .04, .03); continue;
    }
    s.dead = true; if (s.kind === 'rocket') boom(s.u, s.v, s.damage, 32); else puff(s.u, s.v, rockTones()[6], 2, 90);
  }
  for (const a of d.arcs) a.t -= dt; d.arcs = d.arcs.filter(a => a.t > 0); d.muzzle -= dt;
}
function stepDiveShip(dt, w) {
  const x = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), y = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
  const l = Math.hypot(x, y) || 1, C = T.canyon, turn = (a, b) => w.tall ? [-b, a] : [a, b], [ku, kv] = turn(x / l, y / l), soft = Math.min(1, dt * 16);
  dive.du += (ku * C.shipSpeed - dive.du) * soft; dive.dv += (kv * C.shipSpeed - dive.dv) * soft;
  let mu = dive.du * dt, mv = dive.dv * dt;
  // Finger: das Schiff folgt der Bewegung direkt, begrenzt auf eine Höchstgeschwindigkeit
  const [pu, pv] = turn(dive.dragX, dive.dragY), far = Math.hypot(pu, pv);
  if (far > .01) { const k = Math.min(1, C.dragSpeed * dt / far); mu += pu * k; mv += pv * k; dive.dragX *= 1 - k; dive.dragY *= 1 - k; }
  dive.u += dive.speed * dt + mu; dive.v += mv;
  dive.push = clamp(mu / Math.max(dt, .001) / C.shipSpeed, -1, 1);
  dive.roll += (clamp(mv / Math.max(dt, .001) / C.shipSpeed, -1, 1) - dive.roll) * Math.min(1, dt * 9);
  const lo = dive.cam + w.low, hi = dive.cam + w.L * .82; if (dive.u < lo || dive.u > hi) { dive.u = clamp(dive.u, lo, hi); w.tall ? dive.dragY = 0 : dive.dragX = 0; }
  // Felswand: kurzes Streifen kostet nichts, längeres Schleifen eine Hülle
  const R = 15, us = [dive.u - 14, dive.u, dive.u + 16], a = Math.max(...us.map(u => wall(u, -1))) + R, b = Math.min(...us.map(u => wall(u, 1))) - R;
  let touch = 0;
  if (dive.v < a) { dive.v = a; touch = -1; } else if (dive.v > b) { dive.v = b; touch = 1; }
  const m = isleMid(us.find(isleAt) ?? dive.u), h = Math.max(...us.map(isleHalf));
  if (h > 0 && Math.abs(dive.v - m) < h + R) { touch = dive.v < m ? 1 : -1; dive.v = m - touch * (h + R); }
  if (touch) {
    w.tall ? dive.dragX = 0 : dive.dragY = 0;
    puff(dive.u + rnd(-14, 14), dive.v + touch * 15, Math.random() < .5 ? '#fff1da' : '#ffb066', 1, 150);
    if (dive.inv <= 0 && !guard && (dive.heat += dt) > C.scrape) hurt();
  } else dive.heat = Math.max(0, dive.heat - dt * 1.5);
  dive.cool -= dt; dive.beam = null;
  if (keys.Space || stick.id !== null || !$('pads').hidden) if (dive.phase !== 'in') {
    if (dive.weapon === 'laser') fireLaser(); else if (dive.cool <= 0) { dive.cool = WEAPONS[dive.weapon].delay; fireWeapon(); }
  }
}
function stepDive(dt) {
  const d = dive, C = T.canyon; d.t += dt;
  if (d.phase === 'land') {
    const to = delta(ship, port), k = Math.min(1, dt * 6); ship.x += to.x * k; ship.y += to.y * k; ship.vx = ship.vy = 0; ship.burn = false; wrap(ship);
    if (d.t > C.landing) enterCanyon();
    return;
  }
  if (d.phase === 'lift') { if (d.t > .9) leaveCanyon(); return; }
  const w = view();
  stepGuard(dt); d.inv -= dt; d.cam += d.speed * dt;
  if (flying()) stepDiveShip(dt, w);
  else if (d.phase === 'won') {
    d.u += (d.speed + (d.t > 1.7 ? (d.t - 1.7) * 1500 : 0)) * dt; if (d.t < 1.7) d.v += (mid(d.u) - d.v) * dt; d.roll *= .9; d.push = d.t > 1.7 ? 1 : 0;
    const b = d.boss; b.u += d.speed * dt;
    if (d.t < 1.4 && d.t - lastBang > .11) { lastBang = d.t; const u = b.u + rnd(-60, 60), v = b.v + rnd(-100, 100); blast(u, v, rnd(40, 90)); puff(u, v, ['#ff5c7a', '#d8f25a', '#fff1da'][Math.floor(rnd(0, 3))], 12, 300); shake = Math.max(shake, 8); sound('triangle', rnd(90, 160), 35, .3, .14); }
    if (d.t > 2.75) toSpace();
  } else if (d.phase === 'dead' && d.t > 1.6) toSpace();
  if (!dive || d.phase === 'lift') return;
  if (d.phase === 'in' && d.t > 1.3) { d.phase = 'run'; d.t = 0; }

  if (d.phase === 'run') {
    while (d.events.length && d.events[0].at < d.cam) spawn(d.events.shift());
    if (d.cam > C.length) {
      d.phase = 'boss'; const hp = Math.round(C.bossHits * d.grow), seg = (type, side, du, dv) => { const hp = Math.round(C.segments[type].hp * d.grow); return { type, side, du, dv: dv * side, r: C.segments[type].r, hp, max: hp, flash: -1, a: Math.PI, u: 0, v: 0 }; };
      d.boss = { r: 46, hp, max: hp, s: w.L + 150, u: dive.cam + w.L + 150, v: ACROSS / 2, t: 0, sway: 0, pace: .75, cool: 0, turn: 0, flash: -1, ping: 0, open: 0, help: 4, segs: [-1, 1].flatMap(side => [seg('plate', side, -58, 38), seg('gun', side, -12, 104), seg('hatch', side, 46, 64)]) };
      notes.push({ x: W / 2, y: H * .4, text: 'WARNUNG', t: 1.8, big: true }, { x: W / 2, y: H * .4 + 34, text: 'Zuerst die sechs Segmente', t: 2.6, fixed: true }); for (const f of [520, 470]) sound('square', f, 390, .5, .07);
    }
  }
  if (d.phase === 'boss') stepKeeper(dt, w);
  for (const e of d.foes) if (!e.dead) stepFoe(e, dt, w);

  const near = (a, b, r) => (a.u - b.u) ** 2 + (a.v - b.v) ** 2 < r * r;
  stepBolts(dt, w); if (!flying()) d.beam = null;
  const safeR = guard > 0 ? T.guardRadius * 1.35 : C.hitRadius;
  for (const s of d.shots) {
    s.u += (s.vu + d.speed) * dt; s.v += s.vv * dt; s.t -= dt; s.age += dt;
    if (s.t <= 0 || s.u < d.cam - 20 || s.u > d.cam + w.L + 40) s.dead = true;
    else if (s.age > .28 && solid(s.u, s.v)) { s.dead = true; puff(s.u, s.v, '#ff5c7a', 3, 80); }
    else if (flying() && near(s, d, safeR + 6)) { s.dead = true; if (guard > 0) { puff(s.u, s.v, '#8fc7ff', 6, 130); sound('square', 900, 500, .06, .05); } else hurt(); }
  }
  for (const r of d.blasts) {
    r.t += dt / (r.wave ? .8 : .35);
    if (r.wave) { // Druckwelle: räumt Schüsse ab und trifft jeden Gegner einmal
      r.u += d.speed * dt; const R = r.r * Math.sqrt(Math.min(1, r.t));
      for (const s of d.shots) if (near(s, r, R)) s.dead = true;
      for (const e of d.foes) if (!e.dead && !(e.t < 0) && !r.hit.has(e) && near(e, r, R)) { r.hit.add(e); hitFoe(e, C.waveHits, false, true); }
      if (d.phase === 'boss') for (const p of [...d.boss.segs, d.boss]) if (d.phase === 'boss' && p.hp > 0 && !r.hit.has(p) && near(p, r, R)) { r.hit.add(p); hitKeeper(p, C.waveHits * 2); }
    }
  }
  if (flying()) {
    for (const e of d.foes) if (!e.dead && !(e.t < 0) && near(e, d, e.r + (guard > 0 ? 24 : 9))) { if (guard > 0) hitFoe(e, 9, false, true); else if (d.inv <= 0) { if (!C.foes[e.kind].wall) hitFoe(e, 9, false, true); hurt(); } }
    if (d.phase === 'boss' && [...d.boss.segs, d.boss].some(p => p.hp > 0 && near(p, d, p.r + 10))) hurt();
    for (const c of d.drops) {
      c.a += dt; const du = d.u - c.u, dv = d.v - c.v, l = Math.hypot(du, dv) || 1;
      if (l < 120) { const q = (520 - l * 2) * dt; c.u += du / l * q + d.speed * dt * .8; c.v += dv / l * q; }
      if (l < 30) { c.dead = true; takeDrop(c); }
    }
  }
  for (const b of d.bits) { b.u += (b.vu + d.speed * .35) * dt; b.v += b.vv * dt; b.t -= dt; }
  const alive = o => !o.dead; d.foes = d.foes.filter(alive); d.bolts = d.bolts.filter(alive); d.shots = d.shots.filter(alive);
  d.drops = d.drops.filter(c => !c.dead && c.u > d.cam - 30); d.bits = d.bits.filter(b => b.t > 0); d.blasts = d.blasts.filter(r => r.t < 1);
}
function takeDrop(c) {
  if (c.kind === 'gem') return takeGem(...onScreen(dive.u, dive.v));
  if (c.kind === 'weapon') { dive.weapon = c.weapon; dive.cool = 0; say(dive.u + 50, dive.v, WEAPONS[c.weapon].name); }
  else if (c.kind === 'hull') { dive.hull = Math.min(T.canyon.hull, dive.hull + 1); say(dive.u + 50, dive.v, 'Hülle repariert'); }
  else if (dive.power < 4) { dive.power++; say(dive.u + 50, dive.v, `${WEAPONS[dive.weapon].name} Stufe ${dive.power}`); }
  else { addScore(100); say(dive.u + 50, dive.v, '+100'); }
  puff(dive.u, dive.v, c.kind === 'hull' ? '#7fe3d6' : c.kind === 'weapon' ? WEAPONS[c.weapon].color : '#d8f25a', 14, 170); sound('triangle', 440, 1320, .28, .14);
}
// Zurück ins All: im Übungsflug direkt ins Menü, sonst Kamerafahrt zurück
function toSpace() {
  const won = dive.phase === 'won';
  if (practice || lives <= 0) { dive = null; port = null; return gameOver(won); }
  dive.phase = 'lift'; dive.t = 0; release(); respawn = 0;
  ship = { ...newShip(), x: port.x, y: port.y, shield: 9 };
}
function leaveCanyon() {
  burst(port.x, port.y, rockTones()[5], 40, 260); burst(port.x, port.y, rockTones()[8], 14, 200); shake = Math.max(shake, 9); sound('triangle', 120, 35, .5, .2);
  ship.shield = Math.max(T.shieldTime, guard, fx.shield || 0); dive = null; port = null;
}

// ---------- Schlucht zeichnen ----------
// Eine Felsschicht. depth: wie weit sie nach aussen reicht, bevor die nächste sie verdeckt (spart Füllfläche)
function strata(w, inset, salt, jag, scale, top, shade, lit, drop, depth, shadow = true) {
  const cu = dive.cam + w.L / 2, cv0 = ACROSS / 2, K = here().knot, reach = w.L / 2 / scale + K * 2, i0 = Math.floor((cu - reach) / K), i1 = Math.ceil((cu + reach) / K);
  const X = u => cu + (u - cu) * scale, Y = v => cv0 + (v - cv0) * scale, sh = w.tall ? [-15, 12] : [12, 15];
  const sides = [-1, 1].map(side => {
    const line = []; for (let i = i0; i <= i1; i++) line.push([X(i * K), Y(rim(i, side, inset, salt, jag))]);
    return line;
  }), band = (line, side, depth) => [...line, ...line.map(([u, v]) => [u, v + side * depth]).reverse()];
  const isles = [];
  for (const isle of dive.isles) if (isle.u < cu + reach && isle.u + isle.len > cu - reach && inset >= 0) {
    const a = [], b = []; for (let i = Math.floor(isle.u / 23); i <= Math.ceil((isle.u + isle.len) / 23); i++) { const h = isleKnot(i, isle), m = mid(i * 23) + isle.off, q = h ? h + inset * .7 : 0; a.push([X(i * 23), Y(m - q)]); b.unshift([X(i * 23), Y(m + q)]); }
    isles.push([...a, ...b]);
  }
  const at = (pts, du, dv) => pts.map(([u, v]) => [u + du, v + dv]), bands = sides.map((line, i) => band(line, i ? 1 : -1, 46));
  if (shadow) { g.globalAlpha = .32; for (const p of [...bands, ...isles]) shape(at(p, sh[0] * 1.5, sh[1] * 1.5), '#000'); g.globalAlpha = 1; }
  shape(at(bands[0], 0, drop), shade); shape(at(bands[1], 0, -drop), lit); for (const p of isles) { shape(at(p, 0, drop), shade); shape(at(p, 0, -drop), lit); }
  sides.forEach((line, i) => shape(band(line, i ? 1 : -1, depth), top)); for (const p of isles) shape(p, top);
}
// ---------- Pflanzen ----------
// Von oben gezeichnet, Licht von links oben. Jede wird einmal gemalt und danach als fertiges Bild gesetzt, das spart Rechenzeit.
const PLANT = 48;
function leaf(a, from, to, wide, light, dark, at = .45) {
  const x = Math.cos(a), y = Math.sin(a), p = (l, w) => [x * l - y * w, y * l + x * w], m = from + (to - from) * at, lit = -y * -.6 + x * -.8 > 0;
  shape([p(from, 0), p(m, wide), p(to, 0)], lit ? light : dark); shape([p(from, 0), p(m, -wide), p(to, 0)], lit ? dark : light);
}
const ring = (n, fn, turn = 0) => { for (let i = 0; i < n; i++) fn(i / n * TAU + turn, i); };
const starry = (n, R, r, color, turn = 0) => shape(Array.from({ length: n * 2 }, (_, i) => { const a = i / n / 2 * TAU + turn, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; }), color);
const twig = (points, wide, color) => { g.strokeStyle = color; g.lineWidth = wide; g.lineCap = g.lineJoin = 'round'; g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
const under = (x, y, r) => { g.globalAlpha = .3; disc(x + 5, y + 7, r, '#000'); g.globalAlpha = 1; };
function toadstool(x, y, r, dark, mid, light, dots) {
  under(x, y, r); disc(x, y, r, dark); disc(x - r * .06, y - r * .08, r * .9, mid); disc(x - r * .22, y - r * .26, r * .56, light);
  ring(6, (a, i) => disc(x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62, r * (i % 2 ? .1 : .15), dots), r); disc(x - r * .1, y - r * .1, r * .17, dots);
}
const PLANTS = [
  [ // Dornenkluft: Agave, Kugelkaktus, Säulenkakteen, Dornbusch
    () => { under(0, 0, 30); ring(11, a => leaf(a, 0, 40, 6.5, '#7fae8c', '#3f6f5c')); ring(8, a => leaf(a, 0, 27, 6, '#a9cfa0', '#5b8d6e'), .3); ring(5, a => leaf(a, 0, 14, 4, '#d2e8b4', '#83b083'), .1); },
    () => { under(0, 0, 27); disc(0, 0, 27, '#2f5a4a'); ring(12, a => leaf(a, 4, 28, 5.5, '#8dbb84', '#55886a', .6)); ring(12, a => twig([[Math.cos(a) * 25, Math.sin(a) * 25], [Math.cos(a) * 33, Math.sin(a) * 33]], 1.6, '#f3dfb4')); ring(7, a => leaf(a, 0, 12, 4, '#ff9ec0', '#e2558a')); disc(0, 0, 3.5, '#ffe45c'); },
    () => { for (const [x, y, r] of [[13, 13, 14], [-15, 9, 16], [3, -12, 20]]) { under(x, y, r); disc(x, y, r, '#2f5a4a'); disc(x - 1, y - 1, r * .88, '#55886a'); g.save(); g.translate(x, y); ring(9, a => leaf(a, 2, r * .92, r * .15, '#a9cfa0', '#7aa87b')); g.restore(); disc(x, y, r * .2, '#f3dfb4'); } },
    () => { ring(7, (a, i) => { const p = (l, b) => [Math.cos(a + b) * l, Math.sin(a + b) * l]; twig([[0, 0], p(16, .25), p(26, -.1), p(38, .16)], 3, '#4a2320'); twig([p(16, .25), p(27, .6)], 2.2, '#4a2320'); twig([p(26, -.1), p(34, -.42)], 2, '#7a4434'); disc(...p(27, .6), 4, '#a9b86a'); disc(...p(38, .16), 3.4, i % 2 ? '#d8f25a' : '#8a9c52'); disc(...p(20, -.2), 3.4, '#8a9c52'); }); }
  ],
  [ // Pilzgrotte: Leuchthut, Hexenring, Trichterling, Fühlerkoralle
    () => { g.globalAlpha = .16; disc(0, 0, 46, '#5ff0d0'); g.globalAlpha = 1; toadstool(0, 0, 32, '#0f6f78', '#1fa7a4', '#5ff0d0', '#eafff6'); },
    () => { for (const [x, y, r] of [[-20, -14, 13], [12, -21, 11], [24, 6, 14], [4, 24, 12], [-22, 14, 10], [0, 0, 9]]) toadstool(x, y, r, '#96255f', '#d9458c', '#ff8fbd', '#fff1da'); },
    () => { under(0, 0, 30); starry(14, 34, 30, '#c9a2ff'); disc(0, 0, 29, '#9a6ad8'); ring(22, a => twig([[Math.cos(a) * 11, Math.sin(a) * 11], [Math.cos(a) * 28, Math.sin(a) * 28]], 1.8, '#6a3fa8')); disc(1, 2, 13, '#2a1450'); g.globalAlpha = .7; disc(1, 3, 6, '#5ff0d0'); g.globalAlpha = 1; },
    () => { ring(9, (a, i) => { const l = 28 + i % 3 * 6, p = (q, b) => [Math.cos(a + b) * q, Math.sin(a + b) * q], tip = p(l, .5); twig([[0, 0], p(l * .5, .1), tip], 5, '#4d2b86'); twig([[0, 0], p(l * .5, .1), tip], 2.4, '#8f5cc4'); g.globalAlpha = .25; disc(...tip, 8, '#ff8fbd'); g.globalAlpha = 1; disc(...tip, 4, '#ffd0e2'); }); }
  ],
  [ // Frostspalte: Schneetanne, Eisfarn, Frostblume, Kristallbusch
    () => { under(0, 0, 32); starry(11, 40, 27, '#1d5668'); starry(11, 33, 21, '#2f7f8c', .2); starry(10, 25, 15, '#5fb3b8', .1); starry(9, 17, 10, '#b9e8ec', .3); starry(7, 9, 5, '#ffffff'); },
    () => { ring(6, a => { const p = (l, w) => [Math.cos(a) * l - Math.sin(a) * w, Math.sin(a) * l + Math.cos(a) * w]; for (const [w, c] of [[5, '#3a78a8'], [2.4, '#f2fdff']]) { twig([[0, 0], p(40, 0)], w, c); for (const l of [12, 21, 30]) for (const s of [-1, 1]) twig([p(l, 0), p(l + 9, s * (15 - l * .28))], w * .8, c); } }); disc(0, 0, 5, '#ffffff'); },
    () => { under(0, 0, 24); ring(8, a => leaf(a, 2, 34, 9, '#d9ccff', '#8f7fe0', .6)); ring(8, a => leaf(a, 0, 20, 6, '#ffffff', '#c3b4ff', .6), TAU / 16); disc(0, 0, 6.5, '#3a2f8a'); disc(-1, -1, 3.5, '#ffd6f2'); },
    () => { under(0, 2, 24); ring(9, (a, i) => leaf(a, 0, i % 2 ? 38 : 27, 7, '#e9fbff', '#5aa3cc', .7), .2); ring(5, a => leaf(a, 0, 19, 6, '#ffffff', '#8fcbe6', .7)); }
  ],
  [ // Lianental: Palme, Farn, Trichterblüte, Riesenblatt
    () => { under(0, 0, 34); ring(9, (a, i) => { const l = i % 2 ? 45 : 39; for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { const q = 10 + k * 5.6, x = Math.cos(a), y = Math.sin(a), w = s * (11 - k * 1.1); shape([[x * q, y * q], [x * (q + 9) - y * w, y * (q + 9) + x * w], [x * (q + 5), y * (q + 5)]], s * (x * -.8 + y * .6) > 0 ? '#9fce54' : '#3f7a34'); } twig([[0, 0], [Math.cos(a) * l, Math.sin(a) * l]], 2.2, '#d5e58a'); }); disc(0, 0, 6, '#7a5a2c'); for (const [x, y] of [[-4, 3], [4, 4], [1, -5]]) disc(x, y, 4, '#b5823c'); },
    () => { under(0, 0, 28); ring(8, a => leaf(a, 0, 42, 8, '#7cc04a', '#2f6b35', .4)); ring(8, a => { for (const q of [13, 20, 27, 33]) twig([[Math.cos(a + .1) * q, Math.sin(a + .1) * q], [Math.cos(a) * (q + 4), Math.sin(a) * (q + 4)], [Math.cos(a - .1) * q, Math.sin(a - .1) * q]], 1.4, '#1f4d2a'); }); ring(6, a => leaf(a, 0, 19, 5, '#c3e86a', '#66a63e'), .4); },
    () => { under(0, 0, 26); ring(9, a => leaf(a, 0, 38, 7, '#5aa845', '#24592f')); ring(8, a => leaf(a, 0, 24, 6.5, '#ff7fa8', '#d3336f'), .2); ring(6, a => leaf(a, 0, 13, 4.5, '#ffc2d4', '#ff7fa8')); disc(0, 0, 4, '#ffe45c'); },
    () => { ring(5, (a, i) => { const l = 26, x = Math.cos(a) * l, y = Math.sin(a) * l, r = i % 2 ? 17 : 20; under(x * .9, y * .9, r); disc(x, y, r, '#2f6b35'); disc(x - 2, y - 2, r * .86, i % 2 ? '#4f9440' : '#66a63e'); twig([[x * .3, y * .3], [x * 1.6, y * 1.6]], 2, '#a9d46a'); for (const s of [-1, 1]) twig([[x * .95, y * .95], [x * 1.25 - y * .32 * s, y * 1.25 + x * .32 * s]], 1.4, '#a9d46a'); }); disc(0, 0, 5, '#c3e86a'); }
  ]
];
const art = new Map();
function plantArt(n) {
  const fine = clamp(Math.ceil(view().k * S * 4) / 4, .5, 2.5), key = [site, n, fine].join();
  if (!art.has(key)) {
    if (art.size > 23) art.clear();
    const c = document.createElement('canvas'), old = g; c.width = c.height = Math.ceil(PLANT * 2 * fine);
    g = c.getContext('2d'); g.scale(fine, fine); g.translate(PLANT, PLANT);
    try { PLANTS[site][n](); } finally { g = old; }
    art.set(key, c);
  }
  return art.get(key);
}
function grow(u, v, n, size, tall) { // steht immer aufrecht zum Licht und wiegt sich leicht
  g.save(); g.translate(u, v); g.rotate((tall ? TAU / 4 : 0) + (calm || site === 2 ? 0 : Math.sin(clock * 1.3 + u * .7) * .05));
  g.drawImage(plantArt(n), -PLANT * size, -PLANT * size, PLANT * 2 * size, PLANT * 2 * size); g.restore();
}
// Der Grund der Schlucht: Erzader, Pilzgeflecht, gefrorener Fluss oder Urwaldbach
function drawGround(w, c, cells) {
  g.lineJoin = site === 1 || site === 3 ? 'round' : 'bevel'; g.lineCap = 'butt';
  const flow = (wide, color, alpha, wave, size = 58) => { g.lineWidth = wide; g.strokeStyle = color; g.globalAlpha = alpha; g.beginPath(); let first = true; cells(size, .8, (i, u) => { const v = mid(u) + wave(i, u); first ? g.moveTo(u, v) : g.lineTo(u, v); first = false; }); g.stroke(); g.globalAlpha = 1; };
  if (site === 0) for (const [lw, a] of [[30, .1], [5, .6]]) flow(lw, c[8], a, i => (hash(i, 3) - .5) * 92);
  if (site === 1) {
    cells(210, .8, (i, u) => { const v = mid(u) + (hash(i, 23) - .5) * 190, r = 26 + hash(i, 24) * 34; for (const [k, a] of [[1.5, .08], [1, .16], [.6, .3]]) { g.globalAlpha = a; disc(u, v, r * k, c[8]); } g.globalAlpha = 1; });
    for (const [q, lw] of [[0, 4], [1, 2.5], [2, 2.5]]) flow(lw, c[8], q ? .3 : .5, i => (hash(i, 3 + q) - .5) * 70 + [0, -72, 72][q], 42);
  }
  if (site === 2) {
    flow(150, '#1d5c8a', .55, () => 0, 92); flow(96, '#3f92bf', .4, () => 0, 92);
    for (const q of [-1, 1]) flow(3, '#d3eff7', .45, i => q * 26 + (hash(i, 5 + q) - .5) * 64, 46);
    cells(140, .8, (i, u) => { const v = mid(u) + (hash(i, 25) - .5) * 80, l = 30 + hash(i, 26) * 30, a = hash(i, 27) * TAU; g.globalAlpha = .4; twig([[u, v], [u + Math.cos(a) * l, v + Math.sin(a) * l * .7]], 2, '#e9fbff'); g.globalAlpha = 1; });
  }
  if (site === 3) {
    const bend = (i, u) => Math.sin(u / 90) * 16; flow(138, '#0f4a4a', .9, bend, 34); flow(104, '#1a7a72', .8, bend, 34);
    const run = calm ? 0 : clock * 70;
    cells(74, .8, (i, u) => { const q = (hash(i, 25) - .5) * 80, x = u - run % 74, v = mid(x) + bend(0, x) + q, l = 18 + hash(i, 26) * 26; g.globalAlpha = .5; twig([[x, v], [x + l, mid(x + l) + bend(0, x + l) + q]], 3, '#7fe3c4'); g.globalAlpha = 1; });
    cells(190, .8, (i, u) => { const q = hash(i, 28) < .5 ? -1 : 1, v = mid(u) + bend(i, u) + q * (34 + hash(i, 29) * 22), r = 9 + hash(i, 30) * 7; disc(u, v, r, '#3f7a34'); disc(u - 1.5, v - 1.5, r * .8, '#66a63e'); shape([[u, v], [u - r * 1.3, v - r * .45], [u - r * 1.3, v + r * .45]], '#1a7a72'); if (hash(i, 27) < .5) disc(u + 2, v, 3.6, '#ff9ec0'); });
  }
}
// Was die Schlucht tief unter dem Schiff überspannt: Steinbogen, Pilzfäden, geborstene Eisbrücke, Baumstamm
function drawBridge(i, u, c) {
  const a = wall(u, -1), b = wall(u, 1), t = 20 + hash(i, 32) * 16, m = mid(u), dark = fn => { g.save(); g.globalAlpha = .35; g.translate(-18, 8); fn('#000', '#000', '#000'); g.restore(); };
  if (site === 0) { const arch = (x, y) => { shape([[u - t, a], [u - t * .5, m + 10], [u - t, b], [u + t, b], [u + t * .5, m - 8], [u + t, a]], x); shape([[u + t * .4, a], [u + t * .2, m], [u + t * .4, b], [u + t, b], [u + t * .5, m - 8], [u + t, a]], y); }; dark(arch); arch(c[2], c[3]); }
  if (site === 1) { const net = (x, y) => { for (const [q, lw] of [[-t * 1.4, 7], [0, 11], [t * 1.5, 6]]) twig([[u + q * 1.5, a], [u + q * .4 + 8, m - 30], [u - q * .3, m + 40], [u + q * 1.3, b]], lw, x); for (const q of [-60, 5, 66]) disc(u + q * .1, m + q, 6, y); }; dark(net); net(c[3], c[8]); }
  if (site === 2) { const slab = (x, y) => { shape([[u - t * 1.6, a], [u + t * 1.5, a], [u + t * .5, m - 34], [u + 2, m - 58], [u - t * .4, m - 26]], x); shape([[u + t * .3, a], [u + t * 1.5, a], [u + t * .5, m - 34], [u + 2, m - 58]], y); shape([[u - t * 1.3, b], [u + t * 1.7, b], [u + t * .3, m + 40], [u - 4, m + 62], [u - t * .5, m + 30]], x); shape([[u + t * .3, b], [u + t * 1.7, b], [u + t * .3, m + 40], [u - 4, m + 62]], y); }; dark(slab); slab(c[3], c[4]); }
  if (site === 3) { const k = (hash(i, 34) - .5) * 150, trunk = (x, y, z) => { twig([[u - k, a - 10], [u + k, b + 10]], t * 1.5, x); twig([[u - k + 5, a - 10], [u + k + 5, b + 10]], t * .7, y); for (const q of [.2, .42, .71]) for (const [x, y, r] of [[-6, -9, .34], [-2, 2, .46], [-7, 12, .3], [3, 9, .24]]) disc(u - k + 2 * k * q + x, a + (b - a) * q + y, t * r, z); }; dark(trunk); trunk('#3d2c17', '#5f4522', '#3f7a34'); }
}
// Was vom Rand in die Schlucht hängt: Kristalle, Leuchtfäden, Eiszapfen, Lianen
function drawFringe(i, u, side, c) {
  const v = wall(u, side) + side * 4;
  if (site === 0) for (const [q, l, x] of [[-11, 17, -8], [9, 15, 9], [0, 27, 2]]) { const tip = [u + q + x, v - side * l]; shape([[u + q - 6, v], tip, [u + q + 6, v]], c[8]); shape([[u + q + 1, v], tip, [u + q + 6, v]], c[7]); }
  if (site === 1) for (const [q, l] of [[-14, 15], [0, 25], [13, 18]]) { const x = u + q + (calm ? 0 : Math.sin(clock * 1.6 + i + q) * 4), y = wall(u + q, side) - side * l; twig([[u + q, wall(u + q, side) + side * 4], [u + q, y + side * l * .5], [x, y]], 2.4, '#8f5cc4'); g.globalAlpha = .28; disc(x, y, 8, c[8]); g.globalAlpha = 1; disc(x, y, 3.6, '#c9fff0'); }
  if (site === 2) for (const [q, l] of [[-24, 14], [-12, 25], [0, 17], [11, 28], [23, 13]]) { const y = wall(u + q, side) + side * 3; shape([[u + q - 6, y], [u + q - 1, y - side * l], [u + q + 6, y]], '#e9fbff'); shape([[u + q, y], [u + q - 1, y - side * l], [u + q + 6, y]], '#6fb4d6'); }
  if (site === 3) for (const [q, l] of [[-18, 20], [-3, 30], [14, 22]]) { const y = wall(u + q, side) + side * 5, s = calm ? 0 : Math.sin(clock * 1.2 + i + q) * 4; twig([[u + q, y], [u + q + s * .4, y - side * l * .6], [u + q + s, y - side * l]], 2.6, '#2f6b35'); for (const k of [.45, .75, 1]) { disc(u + q + s * k + 3, y - side * l * k, 3.8, '#66a63e'); disc(u + q + s * k - 3, y - side * l * (k - .12), 3.2, '#9fce54'); } }
}
function drawCanyon(w) {
  const c = rockTones(), cu = dive.cam + w.L / 2, par = (s, fn) => { g.save(); g.translate(cu, ACROSS / 2); g.scale(s, s); g.translate(-cu, -ACROSS / 2); fn(); g.restore(); };
  const cells = (size, s, fn) => { const r = w.L / 2 / s + size; for (let i = Math.floor((cu - r) / size); i <= (cu + r) / size; i++) fn(i, i * size); };
  const salt = Math.floor(dive.seed), pick = k => Math.floor(hash(k, 73 + salt) * 4);
  g.fillStyle = c[0]; g.fillRect(dive.cam - 200, -900, w.L + 400, 2400);
  par(.8, () => drawGround(w, c, cells));
  strata(w, 74, 21, here().jag * 1.3, .86, c[1], c[0], c[2], 9, 170, false);
  par(.86, () => { g.globalAlpha = .5; cells(96, .86, (i, u) => { for (const side of [-1, 1]) { const k = i * 2 + side; if (hash(k, 81 + salt) < .5) { const x = u + hash(k, 82) * 60; grow(x, wall(x, side) - side * (28 + hash(k, 83) * 16), pick(k + 900), .5 + hash(k, 84) * .3, w.tall); } } }); g.globalAlpha = 1; });
  par(.92, () => cells(430, .92, (i, u) => { if (hash(i, 31) > .45 && u > 700) drawBridge(i, u, c); }));
  strata(w, 34, 11, here().jag, .94, c[2], c[1], c[3], 9, 150);
  strata(w, 0, 0, here().jag, 1, c[5], c[3], c[4], 13, 260);
  cells([150, 104, 118, 92][site], 1, (i, u) => { if (hash(i, 41) > .4) drawFringe(i, u, hash(i, 42) < .5 ? -1 : 1, c); });
  if (site !== 1) cells(104, 1, (i, u) => { for (const side of [-1, 1]) { // Krater, Schneeflecken oder Moos auf dem Fels
    const k = i * 2 + side, r = 6 + hash(k, 51) * 15, x = u + hash(k, 53) * 60, v = wall(x, side) + side * (r + 14 + hash(k, 52) * 70);
    if (v < -90 - r || v > ACROSS + 90 + r) continue;
    if (site) { disc(x, v, r * 1.2, c[6]); disc(x + r, v + r * .5, r * .8, c[6]); continue; }
    disc(x, v, r, c[7]); disc(x + r * (w.tall ? -.2 : .2), v + r * .2, r * .74, c[4]);
  } });
  cells(56, 1, (i, u) => { for (const side of [-1, 1]) { // Pflanzen am Schluchtrand
    const k = i * 2 + side; if (hash(k, 71 + salt) > .62) continue;
    const size = .5 + hash(k, 72) * .42, x = u + hash(k, 74) * 40, v = wall(x, side) + side * (size * 40 - 6 + hash(k, 75) * 46);
    if (v > -PLANT && v < ACROSS + PLANT) grow(x, v, pick(k), size, w.tall);
  } });
  for (const isle of dive.isles) if (isle.u < dive.cam + w.L + 60 && isle.u + isle.len > dive.cam - 60) for (let u = isle.u + 30, i = 0; u < isle.u + isle.len - 20; u += 44, i++) { const h = isleHalf(u); if (h > 17) grow(u, isleMid(u) + (hash(i, 77 + salt) - .5) * h * .5, pick(i + 300 + Math.floor(isle.u)), Math.min(.95, h / 44), w.tall); }
  strata(w, -62, 5, here().jag * 1.4, 1.07, c[6], c[7], c[5], 9, 1500);
  par(1.07, () => cells(118, 1.07, (i, u) => { for (const side of [-1, 1]) { const k = i * 2 + side + 5000, x = u + hash(k, 85) * 50; if (hash(k, 86 + salt) < .7) { const v = wall(x, side) + side * (112 + hash(k, 87) * 60); if (v > -60 && v < ACROSS + 60) grow(x, v, pick(k), 1 + hash(k, 88) * .4, w.tall); } } }));
}
// Was in der Luft liegt und das Tempo zeigt: Staub, Sporen, Schnee, Pollen
function drawAir(w) {
  if (calm) return;
  const d = dive; g.strokeStyle = g.fillStyle = here().dust;
  for (let i = 0; i < (site ? 22 : 12); i++) {
    const q = w.L + 200, u = d.cam + q - (d.cam * (1.1 + hash(i, 61) * .8) + hash(i, 62) * q) % q - 100, v = hash(i, 63) * ACROSS + (site ? Math.sin(clock * (.6 + hash(i, 64)) + i) * 30 : 0), r = 1.5 + hash(i, 65) * 2.5;
    if (!site) { g.globalAlpha = .16; g.lineWidth = 2; g.beginPath(); g.moveTo(u, v); g.lineTo(u + 46, v); g.stroke(); continue; }
    if (site === 1) { g.globalAlpha = .14; disc(u, v, r * 3, here().dust); }
    g.globalAlpha = site === 2 ? .6 : .5; disc(u, v, r, here().dust);
  }
  g.globalAlpha = 1;
}
const dart = (pts, side) => pts.map(([x, y]) => [x, y * side]);
// Der Schluchtjäger, Nase zeigt nach +x. roll kippt ihn, open klappt die Flügel aus.
function drawFighter(roll, open, push, power) {
  const wing = s => (1 - Math.abs(roll) * .3 + s * roll * .1) * (.35 + .65 * open), f = calm ? .5 : Math.random();
  const both = (pts, a, b) => { for (const s of [-1, 1]) shape(dart(pts, s * wing(s)), s * roll > .15 ? b || a : a); };
  for (const s of [-1, 1]) { const y = 7.5 * s, l = 24 + f * 9 + push * 14; shape([[-23, y - 4.5], [-23 - l, y], [-23, y + 4.5]], '#ff5c7a'); shape([[-23, y - 2.6], [-23 - l * .62, y], [-23, y + 2.6]], '#d8f25a'); }
  both([[-12, 5], [-31, 17], [-35, 15], [-27, 4]], '#7c3530', '#96443a');                       // Heckflossen
  both([[14, 6], [-2, 30], [-19, 37], [-15, 20], [-23, 7]], '#96443a', '#b85a40');               // Flügel unten
  both([[14, 6], [-2, 30], [-14, 34], [-10, 17], [-17, 7]], '#d9744a', '#ee9a68');
  both([[14, 6], [-2, 30], [-6, 31], [6, 7]], '#ee9a68', '#ffc39a');                              // Vorderkante
  both([[-4, 15], [-8, 25], [-11.5, 26], [-8.5, 14]], '#fff1da');                                  // Streifen
  const glow = WEAPONS[dive.weapon].color; both([[8, 21], [8, 21.8 + power * .8], [-10, 22 + power * .8], [-10, 20.5]], glow); // Farbe zeigt die Waffe, Breite die Stufe
  both([[14, 30], [14, 33], [-20, 34], [-20, 29]], '#3a2630'); both([[4, 30.4], [4, 32], [-20, 32.6], [-20, 30]], '#d3bfa3'); // Bordkanonen
  both([[24, 3], [13, 14], [8, 14], [11, 4]], '#d9744a', '#ee9a68');                              // Entenflügel
  both([[6, 7], [2, 11.5], [-18, 12], [-24, 6]], '#5f2a28'); both([[4, 7], [0, 10], [-18, 10.4], [-22, 6]], '#d3bfa3');
  const body = (a, b) => { g.beginPath(); g.moveTo(38, 0); g.quadraticCurveTo(18, a * 9, -4, a * 8.5); g.lineTo(-25, a * 5.5); g.lineTo(-25, b * 5.5); g.lineTo(-4, b * 8.5); g.quadraticCurveTo(18, b * 9, 38, 0); g.fill(); };
  g.fillStyle = '#fff1da'; body(-1, 1); g.fillStyle = '#d3bfa3'; body(0, 1);
  shape([[38, 0], [27, -3.6], [24, 0], [27, 3.6]], glow);
  shape([[-6, -2.4], [-24, -3.4], [-24, 3.4], [-6, 2.4]], '#0f444b'); shape([[-8, -1], [-22, -1.4], [-22, 1.4], [-8, 1]], '#7fe3d6');
  g.save(); g.translate(0, -roll * 1.5); g.fillStyle = '#083238'; g.beginPath(); g.ellipse(9, 0, 10.5, 4.7, 0, 0, TAU); g.fill(); g.fillStyle = '#1c9aa0'; g.beginPath(); g.ellipse(9.6, 0, 8.6, 3.4, 0, 0, TAU); g.fill(); g.fillStyle = '#d8fffa'; g.beginPath(); g.ellipse(12, -1.4, 4, 1, 0, 0, TAU); g.fill(); g.restore();
  for (const s of [-1, 1]) { g.fillStyle = '#3a2630'; g.fillRect(-27, 7.5 * s - 4, 6, 8); g.fillStyle = '#ffb066'; g.fillRect(-27, 7.5 * s - 2.5, 2, 5); }
}
function eyeball(x, y, r, a, iris = '#0f6a70') { disc(x, y + 1.5, r * 1.06, '#4f152a'); disc(x, y, r, '#fff1da'); disc(x + Math.cos(a) * r * .36, y + Math.sin(a) * r * .36, r * .55, iris); disc(x + Math.cos(a) * r * .45, y + Math.sin(a) * r * .45, r * .27, '#1b0a12'); }
function drawFoe(e) {
  const hot = e.flash > 0, col = c => hot ? '#fff1da' : c, both = (pts, a, b = a) => { shape(dart(pts, -1), col(a)); shape(dart(pts, 1), col(b)); };
  if (e.kind === 'turret') {
    const oct = r => Array.from({ length: 8 }, (_, i) => [Math.cos((i + .5) / 8 * TAU) * r, Math.sin((i + .5) / 8 * TAU) * r]);
    shape(oct(25), '#3a1220'); shape(oct(21), col('#7d2440')); shape(oct(16), col('#c43e5f')); g.rotate(e.a);
    g.fillStyle = '#4f152a'; g.fillRect(6, -6, 24, 12); g.fillStyle = col('#fff1da'); g.fillRect(6, -4, 22, 8); g.fillStyle = col('#b59c80'); g.fillRect(6, 0, 22, 4);
    disc(0, 0, 11, col('#ff5c7a')); disc(-2, -2, 6, col('#ff8fa4')); if (e.aim > 0) disc(31, 0, 3 + 7 * (1 - e.aim / .45), '#ffd0d9');
    return;
  }
  if (!['swarm', 'hunter', 'drill', 'mine'].includes(e.kind)) return drawNative(e, col, both);
  const look = Math.atan2(dive.v - e.v, dive.u - e.u) - (e.kind === 'swarm' ? e.a : Math.PI); g.rotate(e.kind === 'swarm' ? e.a : Math.PI);
  if (e.kind === 'swarm' && site) return drawPack(e, col, both, look);
  if (e.kind === 'swarm') {
    const f = Math.sin(e.t * 22 + e.i) * 3; both([[4, 5], [-9, 19 + f], [-17, 17 + f], [-8, 4]], '#a62f4d', '#7d2440'); shape([[-10, -4], [-22 - f, 0], [-10, 4]], '#ffb066');
    shape([[17, 0], [5, -9], [-10, -7], [-14, 0], [-10, 7], [5, 9]], col('#c43e5f')); shape([[17, 0], [5, -9], [-10, -7], [-14, 0]], col('#ff5c7a')); eyeball(3, 0, 5.4, look);
  }
  if (e.kind === 'hunter') {
    const f = calm ? 5 : rnd(0, 9); for (const s of [-1, 1]) shape([[-22, s * 12 - 4], [-36 - f, s * 12], [-22, s * 12 + 4]], '#ffb066');
    both([[12, 8], [2, 36], [-16, 42], [-20, 30], [-14, 8]], '#7d2440', '#5c1a30'); both([[12, 8], [2, 36], [-9, 38], [-6, 8]], '#c43e5f', '#a62f4d'); both([[20, 34], [20, 39], [-14, 41], [-14, 33]], '#fff1da', '#b59c80');
    both([[22, 10], [22, 16], [-20, 18], [-24, 8]], '#4f152a'); shape([[32, 0], [16, -13], [-16, -12], [-26, 0], [-16, 12], [16, 13]], col('#a62f4d')); shape([[32, 0], [16, -13], [-16, -12], [-26, 0]], col('#ff5c7a')); shape([[-4, -5], [-20, -4], [-20, 4], [-4, 5]], col('#7d2440'));
    eyeball(9, 0, 8, look); if (e.aim > 0) for (const s of [-1, 1]) disc(26, 13 * s, 3 + 6 * (1 - e.aim / .5), '#ffd0d9');
  }
  if (e.kind === 'mine') {
    const lit = e.fuse > 0 && e.fuse * 14 % 1 > .4, R = e.fuse > 0 ? 1.12 : 1; g.scale(R, R); g.rotate(e.t * .8 + e.u);
    for (let i = 0; i < 8; i++) { g.rotate(TAU / 8); shape([[11, -4.5], [22, 0], [11, 4.5]], col(i % 2 ? '#d3bfa3' : '#fff1da')); }
    disc(0, 0, 14, col('#5c1a30')); disc(-1.5, -1.5, 11.5, col('#a62f4d')); disc(0, 0, 6, lit ? '#fff1da' : '#ffb066'); return;
  }
  if (e.kind === 'drill') {
    both([[-4, 10], [-14, 24], [-26, 22], [-22, 8]], '#7d2440', '#5c1a30'); shape([[-20, -7], [-34 - (e.dash ? rnd(10, 26) : 4), 0], [-20, 7]], '#ffb066');
    shape([[8, -14], [-20, -12], [-24, 0], [-20, 12], [8, 14]], col('#a62f4d')); shape([[8, -14], [-20, -12], [-24, 0], [8, 0]], col('#ff5c7a')); eyeball(-7, 0, 6.5, look);
    shape([[36, 0], [8, -15], [8, 15]], col('#d3bfa3')); shape([[36, 0], [8, -15], [8, 0]], col('#fff1da'));
    g.strokeStyle = '#7c5a48'; g.lineWidth = 2.5; g.beginPath(); const q = calm ? 0 : e.t * (e.dash ? 9 : 3) % 1; for (let i = 0; i < 4; i++) { const x = 8 + (i + q) * 7, h = 15 * (1 - (x - 8) / 28); if (h > 0) { g.moveTo(x, -h); g.lineTo(Math.min(36, x + 5), Math.max(0, h - 3)); } } g.stroke();
  }
}
// ---------- Gegner der übrigen Schluchten zeichnen ----------
const oval = (x, y, a, b, c, turn = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, turn, 0, TAU); g.fill(); };
function drawPack(e, col, both, look) { // Schwarmgegner je Schlucht, Nase zeigt nach +x
  const f = calm ? .5 : Math.sin(e.t * (site === 3 ? 60 : 15) + e.i);
  if (site === 1) { // Sporenfalter
    for (const s of [-1, 1]) { oval(-5, s * 13, 10, 7 + f * 2.5, '#7a3118', s * -.5); oval(3, s * 14, 11, 9 + f * 3, col('#e06a2c'), s * .5); oval(4, s * 15, 6, 4.5 + f * 1.5, col('#ffc49a'), s * .5); disc(4, s * 15, 2, '#552012'); }
    twig([[13, -2], [21, -8]], 1.6, '#ffc49a'); twig([[13, 2], [21, 8]], 1.6, '#ffc49a'); oval(0, 0, 14, 5.5, col('#552012')); eyeball(8, 0, 5, look, '#6a3fa8');
  }
  if (site === 2) { // Eisdolch
    both([[6, 3], [-8, 19], [-16, 16], [-10, 2]], '#7440b8', '#4c2a80'); if (e.go) shape([[-12, -4], [-30 - f * 6, 0], [-12, 4]], '#ffffff');
    shape([[23, 0], [3, -8], [-14, 0], [3, 8]], col('#9a5ce0')); shape([[23, 0], [3, -8], [-14, 0]], col('#e2c4ff')); eyeball(1, 0, 4.6, look, '#ff5c7a');
  }
  if (site === 3) { // Wespe
    g.globalAlpha = .55; for (const s of [-1, 1]) oval(-1, s * (11 + f * 2), 7, 12, '#f4ffe0', s * .45); g.globalAlpha = 1;
    shape([[-13, -3], [-25, 0], [-13, 3]], '#fff1da'); oval(-7, 0, 11, 7.5, col('#ffd84a')); for (const x of [-12, -5]) { g.fillStyle = col('#33240c'); g.fillRect(x, -6.6, 3.6, 13.2); } disc(5, 0, 6.5, col('#33240c')); disc(11, 0, 6, col('#ffd84a')); for (const s of [-1, 1]) twig([[15, s * 2], [21, s * 6]], 1.6, '#33240c'); eyeball(12, 0, 4.6, look, '#d3336f');
  }
}
function drawNative(e, col, both) {
  const look = Math.atan2(dive.v - e.v, dive.u - e.u), t = e.t, beat = calm ? 0 : Math.sin(t * 3.4);
  if (e.kind === 'shroom') {
    const k = e.aim > 0 ? 1 + .22 * (1 - e.aim / .6) : 1; ring(9, a => disc(Math.cos(a) * 21, Math.sin(a) * 21, 7, '#42180f')); g.scale(k, k);
    disc(0, 0, 22, '#7a3118'); disc(-1, -1, 19.5, col('#e06a2c')); disc(-4, -4, 12, col('#ff8f4d')); ring(5, a => disc(Math.cos(a) * 13, Math.sin(a) * 13, 4, col('#ffe9c9')), .4); disc(0, 0, 7.5, '#42180f'); disc(0, 0, 5.5, e.aim > 0 ? '#ffd0d9' : '#963d1a');
  }
  if (e.kind === 'jelly') {
    g.rotate(Math.PI); const R = 27 + beat * 2.5; for (const y of [-18, -10, -3, 5, 12, 19]) { const s = calm ? 0 : Math.sin(t * 4 + y) * 6; twig([[-10, y * .9], [-32, y + s], [-50 + Math.abs(y) * .6, y - s]], 3.4, '#b84d1f'); disc(-50 + Math.abs(y) * .6, y - s, 3, '#ffc49a'); }
    g.globalAlpha = .3; disc(0, 0, R + 7, '#ff8f4d'); g.globalAlpha = 1; oval(0, 0, R * .92, R, col('#963d1a')); oval(2, 0, R * .78, R * .86, col('#e06a2c')); oval(5, 0, R * .5, R * .6, col('#ff8f4d'));
    ring(8, a => oval(Math.cos(a) * R * .66 + 1, Math.sin(a) * R * .74, 3.4, 3.4, '#ffe9c9')); eyeball(8, 0, 9.5, look - Math.PI, '#6a3fa8');
    if (e.aim > 0) { g.globalAlpha = .9; g.strokeStyle = '#ffd0d9'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, R + 14 * (e.aim / .5), 0, TAU); g.stroke(); g.globalAlpha = 1; }
  }
  if (e.kind === 'puff') {
    const lit = e.fuse > 0 && e.fuse * 14 % 1 > .4, k = (e.fuse > 0 ? 1.35 - e.fuse * .6 : 1) + beat * .04; g.scale(k, k); g.rotate(Math.sin(t) * .3); ring(10, a => leaf(a, 12, 27, 4, '#ffe9c9', '#cdaa7c'));
    disc(0, 0, 19, '#7a3118'); disc(-1.5, -1.5, 16.5, col(lit ? '#fff1da' : '#ff8f4d')); disc(-5, -5, 8, col('#ffc49a')); for (const [x, y, r] of [[7, 3, 3.6], [-3, 9, 3], [6, -8, 2.6]]) disc(x, y, r, '#963d1a');
  }
  if (e.kind === 'spore') { g.rotate(Math.PI); shape([[-6, -5], [-20 - beat * 3, 0], [-6, 5]], '#b84d1f'); disc(0, 0, 9.5, '#7a3118'); disc(-.5, -.5, 7.6, col('#ff8f4d')); disc(1, 0, 3.4, '#fff1da'); }
  if (e.kind === 'prism') {
    g.rotate(Math.PI); const k = e.gape; both([[-4, 12], [-20, 32], [-32, 26], [-20, 8]], '#5d3399', '#361d5e');
    ring(6, (a, i) => shape([[0, 0], [Math.cos(a) * 25, Math.sin(a) * 25], [Math.cos(a + TAU / 6) * 25, Math.sin(a + TAU / 6) * 25]], col(['#7440b8', '#5d3399', '#7440b8', '#9a5ce0', '#c58bff', '#9a5ce0'][i]))); eyeball(4, 0, 10, look - Math.PI, '#ff5c7a');
    for (const s of [-1, 1]) { const y = s * k * 24, x = -k * 6; shape([[x + 33, y], [x + 26, y + s * 25], [x + 6, y + s * 34], [x + 12, y + s * 14], [x + 16, y]], '#2f7f8c'); shape([[x + 33, y], [x + 26, y + s * 25], [x + 6, y + s * 34], [x + 19, y + s * 13], [x + 22, y]], e.ping > 0 ? '#ffffff' : s < 0 ? '#e9fbff' : '#a6d6ea'); }
    if (e.shots && e.open > 0) for (const s of [-1, 1]) disc(28, s * 17, 3 + 6 * Math.min(1, (1.9 - e.open) / .65), '#ffd0d9');
  }
  if (e.kind === 'boulder' || e.kind === 'chunk') {
    g.rotate(e.a); const R = e.r * 1.12, p = i => { const a = i / 9 * TAU, q = R * (.86 + hash(i % 9, e.seed) * .24); return [Math.cos(a) * q, Math.sin(a) * q]; };
    for (let i = 0; i < 9; i++) shape([[0, 0], p(i), p(i + 1)], col(['#5d3399', '#7440b8', '#9a5ce0', '#c58bff', '#e2c4ff', '#c58bff', '#9a5ce0', '#7440b8', '#4c2a80'][i])); shape(Array.from({ length: 9 }, (_, i) => p(i).map(q => q * .52)), col('#e9fbff'));
    twig([[-R * .5, R * .05], [-R * .22, -R * .1], [-R * .3, -R * .34], [-R * .05, -R * .5]], 2, '#9a5ce0'); twig([[R * .12, R * .5], [R * .2, R * .22], [R * .46, R * .16]], 2, '#9a5ce0');
  }
  if (e.kind === 'lens') {
    const s = Math.sign(e.end - e.v), charge = e.aim > 0 ? 1 - e.aim / .8 : e.beam > 0 ? 1 : 0; ring(8, a => leaf(a, 8, 27, 7, '#4c2a80', '#2a174a')); shape([[-19, -s * 12], [19, -s * 12], [12, s * 16], [-12, s * 16]], col('#5d3399')); shape([[-19, -s * 12], [0, -s * 12], [0, s * 16], [-12, s * 16]], col('#7440b8'));
    disc(0, s * 9, 12, '#e2c4ff'); disc(0, s * 9, 9, charge ? '#ff5c7a' : '#4c2a80'); disc(0, s * 9, 9 * charge, '#fff1da');
  }
  if (e.kind === 'snapper') {
    g.rotate(e.a); const o = e.aim > 0 ? .9 * (1 - e.aim / .5) : e.k > 0 ? e.k < .2 ? 1 : .12 : .25 + beat * .06;
    disc(-9, 0, 12, '#24592f'); ring(5, a => leaf(a, 0, 23, 6, '#66a63e', '#2f6b35'), Math.PI * .75);
    for (const s of [-1, 1]) { g.save(); g.translate(-8, 0); g.rotate(s * o * .75); shape([[0, 0], [2, s * 16], [22, s * 17], [38, s * 5], [36, 0]], col('#a8234f')); shape([[2, s * 3], [6, s * 12], [21, s * 13], [33, s * 4], [31, 0]], col('#ff5c8f')); for (const x of [10, 17, 24, 31]) shape([[x - 3, s * 1], [x + 3, s * 1], [x + 1, -s * 7]], '#fff1da'); g.restore(); }
    disc(-6, 0, 7, col('#66a63e'));
  }
  if (e.kind === 'crawler') {
    g.rotate(e.a); const s = calm ? 0 : Math.sin(t * 13 + e.i * 1.4) * 4; for (const q of [-1, 1]) for (const x of [-6, 5]) twig([[x, q * 11], [x + s * q, q * 21]], 3, '#33240c');
    disc(0, 0, 16, '#46310f'); disc(-1, -1, 14, col(e.i % 2 ? '#d9a928' : '#ffd84a')); disc(-3, -3, 8, col('#ffeb9c')); ring(3, a => disc(Math.cos(a) * 9, Math.sin(a) * 9, 2.4, '#d3336f'), .5);
    if (e.head) { for (const q of [-1, 1]) { shape([[10, q * 4], [25, q * 13], [23, q * 2]], '#fff1da'); twig([[6, q * 9], [15, q * 21]], 2, '#33240c'); disc(15, q * 21, 3, '#d3336f'); } eyeball(5, -6, 5.5, look - e.a, '#d3336f'); eyeball(5, 6, 5.5, look - e.a, '#d3336f'); }
  }
  if (e.kind === 'pod') {
    const lit = e.fuse > 0 && e.fuse * 14 % 1 > .4, k = e.fuse > 0 ? 1.15 : 1; g.scale(k, k); g.rotate(e.u + beat * .08); ring(6, a => leaf(a, 6, 26, 6.5, '#66a63e', '#24592f'));
    disc(0, 0, 14.5, '#7a1740'); disc(-1, -1, 12.5, col('#d3336f')); ring(6, a => leaf(a, 2, 12, 2.6, '#ff7fa8', '#a8234f')); disc(0, 0, 5, lit ? '#fff1da' : '#ffd84a');
  }
}
// Zubehör unter den Gegnern: Strahl der Frostlinse, Hals des Schnappers, Ranke der Samenkapseln
function drawRigs() {
  for (const e of dive.foes) {
    if (e.kind === 'lens') {
      const y = e.v + Math.sign(e.end - e.v) * 20, line = (lw, c, a) => { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(e.u, y); g.lineTo(e.u, e.end); g.stroke(); };
      if (e.beam > 0) { const f = calm ? 1 : rnd(.85, 1.15); line(26 * f, '#ff5c7a', .25); line(13 * f, '#ff5c7a', .8); line(5, '#fff1da', 1); g.globalAlpha = .7; disc(e.u, e.end, 12 * f, '#ffd0d9'); }
      else if (e.aim > 0) { g.setLineDash([10, 12]); line(3, '#ff5c7a', .35 + .55 * (1 - e.aim / .8)); g.setLineDash([]); }
      g.globalAlpha = 1;
    }
    if (e.kind === 'snapper') { const m = [(e.bu + e.u) / 2 + 12 * e.side, (e.bv + e.v) / 2]; twig([[e.bu, e.bv + e.side * 14], m, [e.u, e.v]], 13, '#1f4d2a'); twig([[e.bu, e.bv + e.side * 14], m, [e.u, e.v]], 8, '#4f9440'); g.save(); g.translate(e.bu, e.bv); ring(8, a => leaf(a, 0, 32, 8, '#66a63e', '#24592f')); g.restore(); }
    if (e.kind === 'pod' && e.lead) { const a = wall(e.u, -1), b = wall(e.u, 1), p = []; for (let i = 0; i <= 12; i++) p.push([e.u + Math.sin(i * 1.3 + e.u) * 7, a + (b - a) * i / 12]); g.globalAlpha = .9; twig(p, 5, '#24592f'); twig(p, 2.4, '#66a63e'); g.globalAlpha = 1; }
  }
}
// Farben des Wächters je Schlucht, ausgehend vom Rot der Dornenkluft
const RED = ['#ff5c7a', '#c43e5f', '#a62f4d', '#862540', '#7d2440', '#5c1a30', '#4f152a', '#3a1220', '#ff8fa4'];
const SKINS = [null, ['#ff8f4d', '#e06a2c', '#b84d1f', '#963d1a', '#7a3118', '#552012', '#42180f', '#2c100a', '#ffc49a'], ['#c58bff', '#9a5ce0', '#7440b8', '#5d3399', '#4c2a80', '#361d5e', '#2a174a', '#1c0f33', '#e2c4ff'], ['#ffd84a', '#d9a928', '#a97c1c', '#8a6416', '#6b4c14', '#463110', '#33240c', '#221808', '#ffeb9c']].map(list => list && Object.fromEntries(RED.map((c, i) => [c, list[i]])));
function drawGrowth(t) { // was auf seinem Panzer wächst
  for (const s of [-1, 1]) for (const [x, y, r] of [[-38, 26, 9], [-20, 34, 11], [-50, 12, 7]]) { g.save(); g.translate(x, y * s);
    if (site === 1) { disc(0, 0, r, '#0f6f78'); disc(-1, -1, r * .82, '#5ff0d0'); disc(-r * .3, -r * .2, r * .24, '#eafff6'); disc(r * .3, r * .2, r * .18, '#eafff6'); }
    if (site === 2) ring(5, a => leaf(a, 0, r * 1.9, r * .5, '#e9fbff', '#6fb4d6', .5), x);
    if (site === 3) ring(6, a => leaf(a, 0, r * 1.9, r * .55, '#7cc04a', '#2f6b35'), x + (calm ? 0 : Math.sin(t * 2) * .1)); g.restore(); }
}
function drawKeeper(b) {
  const col = (c, p = b) => p.flash > 0 ? '#fff1da' : c, both = (pts, a, c = a) => { shape(dart(pts, -1), col(a)); shape(dart(pts, 1), col(c)); }, closed = b.segs.some(p => p.hp > 0), hard = !closed && b.hp < b.max * .5, wob = Math.sin(b.t * 3), c = b.act;
  const oct = (R, color) => shape(Array.from({ length: 8 }, (_, i) => [Math.cos((i + .5) / 8 * TAU) * R, Math.sin((i + .5) / 8 * TAU) * R]), color);
  if (c?.kind === 'ram' && c.aim > 0) { // Bahn des Rammstosses
    g.globalAlpha = .16 + .1 * Math.sin(b.t * 20); g.fillStyle = '#ff5c7a'; g.fillRect(dive.cam, b.v - 46, b.u - dive.cam, 92); g.globalAlpha = .85; g.strokeStyle = '#ff5c7a'; g.lineWidth = 4; g.setLineDash([14, 14]);
    g.beginPath(); for (const q of [-46, 46]) { g.moveTo(b.u, b.v + q); g.lineTo(dive.cam, b.v + q); } g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
  }
  g.save(); g.translate(b.u, b.v); g.rotate(Math.PI); // lokale Koordinaten: +x zeigt zum Schiff
  const push = c?.kind === 'ram' && c.aim <= 0 && !c.back ? 60 : 0;
  for (const s of [-1, 1]) { const f = (calm ? 8 : rnd(4, 20)) + push; shape([[-58, s * 22 - 9], [-84 - f, s * 22], [-58, s * 22 + 9]], '#ff5c7a'); shape([[-58, s * 22 - 5], [-72 - f * .6, s * 22], [-58, s * 22 + 5]], '#ffb066'); }
  for (const p of b.segs) if (p.type !== 'plate') { // Träger zu Geschützen und Brutkammern, nach der Zerstörung glühende Stümpfe
    const x = -p.du, y = -p.dv, k = p.hp > 0 ? 1 : .55; g.lineCap = 'round';
    for (const [lw, t] of [[20, '#4f152a'], [10, '#7d2440']]) { g.strokeStyle = tone(t); g.lineWidth = lw; g.beginPath(); g.moveTo(-10, Math.sign(y) * 26); if (p.type === 'gun') g.lineTo(-10 - 12 * k, Math.sign(y) * (26 + 46 * k)); if (k === 1) g.lineTo(x, y); else if (p.type === 'hatch') g.lineTo(-30, Math.sign(y) * 44); g.stroke(); }
    if (k < 1) disc(p.type === 'gun' ? -17 : -30, Math.sign(y) * (p.type === 'gun' ? 52 : 45), 6 + wob, '#ffb066');
  }
  for (let i = 0; i < 3; i++) both([[30 - i * 26, 34], [44 - i * 26 + wob * 2, 62 - i * 3], [18 - i * 26, 40]], '#fff1da', '#d3bfa3'); // Dornen
  both([[64, 6], [52, 30], [22, 48], [-28, 52], [-60, 34], [-66, 0], [0, 0], [40, 0]], '#7d2440', '#5c1a30');
  both([[50, 4], [40, 24], [16, 38], [-24, 41], [-48, 26], [-52, 0], [0, 0]], closed ? '#a62f4d' : '#ff5c7a', closed ? '#862540' : '#c43e5f');
  both([[8, 38], [-4, 40], [-14, 0], [-2, 0]], '#7d2440', '#5c1a30'); both([[-26, 41], [-34, 34], [-40, 0], [-30, 0]], '#7d2440', '#5c1a30');
  drawGrowth(b.t);
  if (!closed) for (const s of [-1, 1]) { g.strokeStyle = '#ffb066'; g.lineWidth = 3 + wob * .6; g.beginPath(); g.moveTo(-6, s * 4); g.lineTo(-16, s * 14); g.lineTo(-11, s * 24); g.lineTo(-22, s * 34); g.stroke(); } // Risse
  both([[58, 12], [78 + wob * 2, 22], [84 + wob * 2, 8], [66, 2]], '#fff1da', '#d3bfa3'); // Kiefer
  if (c && ['fan', 'spiral'].includes(c.kind)) { g.globalAlpha = .55; disc(62, 0, 8 + 18 * (c.aim > 0 ? 1 - c.aim / .6 : .6), '#ffd0d9'); g.globalAlpha = 1; }
  eyeball(20, 0, 20, Math.atan2(dive.v - b.v, dive.u - b.u) - Math.PI, closed ? '#0f6a70' : '#ff5c7a');
  if (hard) { g.globalAlpha = .25 + .2 * wob; disc(20, 0, 27, '#ff5c7a'); g.globalAlpha = 1; }
  if (b.open < 1 && !b.dead) { // Schutzkuppel, zerplatzt mit dem letzten Segment
    const R = 66 + b.open * 80, k = 1 - b.open, hit = b.ping > 0; g.globalAlpha = (hit ? .32 : .13) * k; disc(0, 0, R, '#7fe3d6'); g.globalAlpha = (hit ? 1 : .6) * k; g.strokeStyle = '#7fe3d6'; g.lineWidth = hit ? 6 : 3; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke(); g.globalAlpha = 1;
  }
  g.restore();
  for (const p of b.segs) if (p.hp > 0) {
    const C = x => col(x, p); g.save(); g.translate(p.u, p.v);
    if (p.type === 'gun') {
      oct(31, '#4f152a'); disc(0, 0, 25, C('#c43e5f')); g.rotate(p.a);
      for (const s of [-1, 1]) { g.fillStyle = tone('#4f152a'); g.fillRect(8, s * 9 - 6, 34, 12); g.fillStyle = C('#fff1da'); g.fillRect(8, s * 9 - 4, 32, 8); } disc(0, 0, 17, C('#ff5c7a')); disc(-3, -3, 9, C('#ff8fa4'));
      if (c?.kind === 'guns' && c.aim > 0) disc(44, 0, 4 + 10 * (1 - c.aim / .6), '#ffd0d9');
    } else {
      g.rotate(Math.PI); const y = -p.side; // +y zeigt nach aussen
      if (p.type === 'plate') { shape(dart([[26, -26], [30, 6], [14, 30], [-14, 28], [-22, -22]], y), '#3a1220'); shape(dart([[21, -21], [25, 5], [11, 25], [-10, 23], [-16, -18]], y), C('#d3bfa3')); shape(dart([[21, -21], [25, 5], [11, 25], [6, 4], [8, -20]], y), C('#fff1da')); for (const [a, q] of [[0, -11], [-3, 12]]) disc(a, q * y, 3, '#7d2440'); }
      else { const gape = c?.kind === 'brood' ? .55 + .45 * Math.abs(Math.sin(b.t * 9)) : .3 + .08 * wob; oct(26, '#4f152a'); disc(0, 0, 22, C('#a62f4d')); disc(-2, -3, 17, C('#c43e5f')); g.fillStyle = '#1b0a12'; g.beginPath(); g.ellipse(6, 0, 12 * gape + 3, 13, 0, 0, TAU); g.fill(); g.fillStyle = '#ffb066'; g.beginPath(); g.ellipse(6, 0, 7 * gape + 1, 8, 0, 0, TAU); g.fill(); }
    }
    g.restore();
    if (p.hp < p.max) { g.fillStyle = '#0009'; const k = p.hp / p.max, tall = view().tall; if (tall) { g.fillRect(p.u + 33, p.v - 18, 5, 36); g.fillStyle = '#d8f25a'; g.fillRect(p.u + 33, p.v - 18, 5, 36 * k); } else { g.fillRect(p.u - 18, p.v - 38, 36, 5); g.fillStyle = '#d8f25a'; g.fillRect(p.u - 18, p.v - 38, 36 * k, 5); } }
  }
}
function drawDrop(c) {
  const [x, y] = [0, 0]; if (view().tall) g.rotate(Math.PI / 2);
  if (c.kind === 'gem') { shape([[0, -11], [7, 0], [0, 11], [-7, 0]], '#9db52f'); shape([[0, -11], [0, 11], [-7, 0]], '#d8f25a'); shape([[0, -11], [0, 0], [-7, 0]], '#f4ffb8'); return; }
  const k = c.kind === 'hull' ? '#7fe3d6' : c.kind === 'weapon' ? WEAPONS[c.weapon].color : '#d8f25a'; g.globalAlpha = .22; disc(x, y, 26 + Math.sin(c.a * 6) * 3, k); g.globalAlpha = 1; disc(x, y, 18, k); disc(x, y, 14.5, '#0a3b41');
  g.strokeStyle = k; g.lineWidth = 3.6; g.lineCap = g.lineJoin = 'round'; g.beginPath();
  if (c.kind === 'weapon') {
    g.lineWidth = 2.8; const line = (...p) => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); }, k2 = c.weapon;
    if (k2 === 'pulse') { line(-4, 7, -4, -7); line(4, 7, 4, -7); }
    if (k2 === 'scatter') for (const a of [-.8, -.4, 0, .4, .8]) line(Math.sin(a) * 5, 8 - Math.cos(a) * 5, Math.sin(a) * 15, 8 - Math.cos(a) * 15);
    if (k2 === 'laser') { line(0, 9, 0, -9); line(-5, 5, -5, 9); line(5, 5, 5, 9); }
    if (k2 === 'rocket') line(0, -9, 4, -3, 4, 5, 7, 9, -7, 9, -4, 5, -4, -3, 0, -9);
    if (k2 === 'arc') line(3, -9, -4, 1, 3, 1, -3, 9);
    if (k2 === 'bounce') { line(-7, 8, 5, 1, -5, -8); line(-5, -8, -5, -3); line(-5, -8, 0, -7); }
  } else if (c.kind === 'hull') { g.moveTo(-7, 0); g.lineTo(7, 0); g.moveTo(0, -7); g.lineTo(0, 7); } else for (const q of [-2, 5]) { g.moveTo(-6, q + 2); g.lineTo(0, q - 4); g.lineTo(6, q + 2); }
  g.stroke();
}
function drawBolts() {
  const d = dive, ray = (u0, v0, u1, v1, wide, color, alpha = 1) => { g.globalAlpha = alpha; g.strokeStyle = color; g.lineWidth = wide; g.beginPath(); g.moveTo(u0, v0); g.lineTo(u1, v1); g.stroke(); };
  if (d.beam && flying()) {
    const f = calm ? 1 : rnd(.85, 1.15), b = d.beam, u = d.u + 36;
    for (const [k, c, a] of [[3.4, '#7fe3d6', .16], [2, '#7fe3d6', .5], [.9, '#eafffb', 1]]) ray(u, d.v, b.u, d.v, (b.wide + 3) * k * f, c, a);
    g.globalAlpha = .8; disc(b.u, d.v, b.wide * 1.7 * f, '#d8fffa'); disc(u, d.v, b.wide * 1.2 * f, '#d8fffa');
  }
  for (const s of d.bolts) {
    const x = Math.cos(s.a), y = Math.sin(s.a), c = WEAPONS[s.kind].color;
    if (s.kind === 'pulse') { ray(s.u, s.v, s.u - x * 24, s.v - y * 24, 6, c, .45); ray(s.u, s.v, s.u - x * 15, s.v - y * 15, 3, '#fffbe8'); }
    if (s.kind === 'scatter') { const k = Math.min(1, s.life * 9); ray(s.u, s.v, s.u - x * 13, s.v - y * 13, 7 * k, c, .5); g.globalAlpha = 1; disc(s.u, s.v, 3.6 * k, '#fff1da'); }
    if (s.kind === 'rocket') { g.globalAlpha = 1; g.save(); g.translate(s.u, s.v); g.rotate(s.a); shape([[-10, -3], [-20 - rnd(0, 9), 0], [-10, 3]], '#ffb066'); shape([[-6, -4], [-12, -8], [-11, 0], [-12, 8], [-6, 4]], '#7d5db4'); shape([[13, 0], [6, -4.5], [-10, -4.5], [-10, 4.5], [6, 4.5]], '#fff1da'); shape([[13, 0], [6, -4.5], [6, 4.5]], c); g.restore(); }
    if (s.kind === 'bounce') { g.globalAlpha = .3; ray(s.u, s.v, s.u - x * 34, s.v - y * 34, 8, '#ffe45c', .3); g.globalAlpha = 1; g.save(); g.translate(s.u, s.v); g.rotate(s.life * 26); shape(Array.from({ length: 16 }, (_, i) => { const w = i / 16 * TAU + (i % 2 ? .22 : 0), q = i % 2 ? 7.5 : 12; return [Math.cos(w) * q, Math.sin(w) * q]; }), c); disc(0, 0, 4, '#96443a'); g.restore(); }
  }
  g.lineJoin = 'round';
  for (const a of d.arcs) for (const [wide, c, al] of [[11, '#8fc7ff', .3], [5, '#8fc7ff', .85], [2.2, '#ffffff', 1]]) { // gezackte Linie, bei jedem Bild anders
    g.globalAlpha = al * Math.min(1, a.t * 14); g.strokeStyle = c; g.lineWidth = wide; g.beginPath(); g.moveTo(...a.pts[0]);
    for (let i = 1; i < a.pts.length; i++) { const [u0, v0] = a.pts[i - 1], [u1, v1] = a.pts[i], n = Math.max(2, Math.round(Math.hypot(u1 - u0, v1 - v0) / 26)), step = Math.floor(a.t * 40); for (let k = 1; k <= n; k++) { const o = k < n ? (hash(k + i * 31 + step * 7, a.seed) - .5) * 30 : 0, q = k / n; g.lineTo(u0 + (u1 - u0) * q + o * .5, v0 + (v1 - v0) * q + o); } }
    g.stroke();
  }
  g.globalAlpha = 1;
}
function drawDive() {
  const d = dive, F = T.canyon.foes, w = view(), at = (o, fn) => { g.save(); g.translate(o.u, o.v); fn(); g.restore(); }, sh = w.tall ? [-34, 24] : [24, 34];
  g.save(); if (w.tall) { g.translate(0, H); g.rotate(-Math.PI / 2); } else g.translate(0, w.top); g.scale(w.k, w.k); g.translate(-d.cam, 0);
  drawCanyon(w);
  const drop = d.phase === 'in' ? 1 - ease(part01(d.t, .1, 1.15)) : 0, shown = d.phase !== 'dead';
  g.globalAlpha = .3; for (const e of d.foes) if (!F[e.kind].wall && !(e.t < 0)) disc(e.u + sh[0] * .8, e.v + sh[1] * .8, e.r * .85, '#000');
  if (d.boss && !d.boss.dead) { disc(d.boss.u + sh[0], d.boss.v + sh[1], 58, '#000'); for (const a of d.boss.segs) if (a.hp > 0) disc(a.u + sh[0], a.v + sh[1], 26, '#000'); }
  if (shown) { g.save(); g.translate(d.u + sh[0] * (1 + drop * 4), d.v + sh[1] * (1 + drop * 4)); g.scale(.8, .8); shape([[36, 0], [10, 8], [-2, 30], [-18, 36], [-24, 8], [-24, -8], [-18, -36], [-2, -30], [10, -8]], '#000'); g.restore(); }
  g.globalAlpha = 1;
  drawRigs();
  for (const e of d.foes) if (F[e.kind].wall) at(e, () => drawFoe(e));
  for (const e of d.foes) if (e.kind === 'drill' && !e.dash && e.t > .3) { // angekündigte Bahn
    g.strokeStyle = '#ff5c7a'; g.globalAlpha = e.t > .75 ? .85 : .4; g.lineWidth = 4; g.setLineDash([12, 14]); g.beginPath(); const ghost = { lock: e.lock };
    for (let u = e.u - 30; u > d.cam - 20; u -= 24) g.lineTo(u, lane(ghost, u, e.f, 26)); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
  }
  for (const c of d.drops) at(c, () => drawDrop(c));
  for (const e of [...d.foes].reverse()) if (!F[e.kind].wall && !(e.t < 0)) at(e, () => drawFoe(e));
  if (d.boss && !(d.boss.dead && d.t > 1.4)) { skin = SKINS[site]; try { drawKeeper(d.boss); } finally { skin = null; } }
  g.lineCap = 'round';
  drawBolts();
  for (const r of d.blasts) {
    const q = Math.sqrt(Math.min(1, r.t)); g.globalAlpha = 1 - r.t;
    if (r.wave) { g.strokeStyle = '#d8f25a'; g.lineWidth = 22 * (1 - r.t) + 3; g.beginPath(); g.arc(r.u, r.v, r.r * q, 0, TAU); g.stroke(); g.globalAlpha = .12 * (1 - r.t); disc(r.u, r.v, r.r * q, '#d8f25a'); }
    else { disc(r.u, r.v, r.r * q * .8, r.t < .3 ? '#fff1da' : '#ffb066'); g.strokeStyle = '#fff1da'; g.lineWidth = 4 * (1 - r.t); g.beginPath(); g.arc(r.u, r.v, r.r * q, 0, TAU); g.stroke(); }
  }
  g.globalAlpha = 1;
  if (shown && (d.inv <= 0 || d.inv * 9 % 1 > .35)) at(d, () => {
    g.scale(1 + drop * 1.8, 1 + drop * 1.8); drawFighter(d.roll, d.phase === 'in' ? spring(part01(d.t, .5, 1.1)) : 1, d.push || 0, d.power);
    if (d.muzzle > 0) { const c = WEAPONS[d.weapon].color; if (d.weapon === 'pulse') for (const y of [-6, 6]) disc(34, y * (1 - Math.abs(d.roll) * .25), 4.5, '#f4ffb8'); else { disc(38, 0, 9, c); disc(38, 0, 5, '#ffffff'); } }
    g.scale(1.35, 1.35); drawGuard();
  });
  if (d.heat > .05 && flying()) { g.strokeStyle = '#ffb066'; g.lineWidth = 4; g.beginPath(); g.arc(d.u, d.v, 46, 0, TAU * Math.min(1, d.heat / T.canyon.scrape)); g.stroke(); }
  for (const s of d.shots) at(s, () => { disc(0, 0, 9.5, '#a62f4d'); disc(0, 0, 7.2, '#ff5c7a'); disc(0, 0, 3.6, '#fff1da'); });
  for (const b of d.bits) { g.globalAlpha = Math.min(1, b.t * 2.5); disc(b.u, b.v, b.r, b.color); }
  drawAir(w);
  g.globalAlpha = 1; g.restore();
}
// Zwei Texte über dem Balken. Rechts steht die längste Fassung, die neben dem linken noch Platz hat
function barText(left, rights, x, w, y, used = g.measureText(left).width) {
  g.textAlign = 'left'; g.fillText(left, x, y);
  const text = rights.find(r => g.measureText(r).width <= w - used - 12); if (text) { g.textAlign = 'right'; g.fillText(text, x + w, y); }
}
// Anzeige oben: Hülle, Serie und Weg bis zum Wächter, in Bildschirmpixeln
function drawDiveHud() {
  const d = cv.width / (cv.clientWidth || 1), cw = cv.clientWidth, flat = cv.clientHeight < 521 && W > H, shade = (flat ? 64 : 124) + safe.t; g.setTransform(d, 0, 0, d, 0, 0);
  const fade = g.createLinearGradient(0, 0, 0, shade); fade.addColorStop(0, '#0a0408d9'); fade.addColorStop(.6, '#0a040899'); fade.addColorStop(1, '#0a040800'); g.fillStyle = fade; g.fillRect(0, 0, cw, shade);
  if (dive.phase === 'in') return;
  const wd = flat ? bar.w : Math.min(cw - 32, 420), x = flat ? bar.x : (cw - wd) / 2, y = (flat ? 34 : 90) + safe.t, b = dive.boss;
  const sum = k => [b, ...b.segs].reduce((n, p) => n + Math.max(0, p[k]), 0), left = b ? segsLeft().length : 0;
  const full = b ? b.hp <= 0 ? 0 : sum('hp') / sum('max') : Math.min(1, dive.cam / T.canyon.length);
  g.fillStyle = '#0009'; g.fillRect(x, y, wd, 8); g.fillStyle = b ? '#ff5c7a' : rockTones()[8]; g.fillRect(x, y, wd * full, 8);
  g.font = '600 14px Rubik,sans-serif'; g.fillStyle = '#fff1da'; 
  for (let i = 0; i < T.canyon.hull; i++) { const a = x + 44 + i * 19, on = i < dive.hull; shape([[a + 4, y - 18], [a + 17, y - 18], [a + 13, y - 7], [a, y - 7]], on ? dive.hull === 1 ? '#ff5c7a' : '#7fe3d6' : '#ffffff30'); }
  const gun = `${WEAPONS[dive.weapon].name} ${dive.power}`, state = b ? left ? `noch ${left} ${left === 1 ? 'Segment' : 'Segmente'}` : 'Kern offen' : mult() > 1 ? `Serie ×${mult()}` : '';
  g.fillStyle = '#fff1da'; barText('Hülle', state ? [`${gun} · ${state}`, b ? state : gun, b && left ? `noch ${left}` : ''] : [gun], x, wd, y - 7, 44 + T.canyon.hull * 19);
}
// Landeplatz im All
function drawPort() {
  if (!port) return;
  around(port, port.r * 1.5, () => {
    const c = rockTones(), p = port, r = p.r, cs = Math.cos(p.a), sn = Math.sin(p.a), turn = ([x, y]) => [(x * cs - y * sn) * r, (x * sn + y * cs) * r];
    g.save(); shape(p.pts.map(turn), c[3]); g.clip(); disc(-r * .22, -r * .24, r, c[5]); disc(-r * .46, -r * .5, r * .6, c[6]);
    for (const [x, y, q] of [[-.6, .3, .14], [.55, -.45, .17], [.5, .55, .11], [-.35, -.65, .1]]) { const [a, b] = turn([x, y]); disc(a, b, q * r, c[3]); disc(a + 3, b + 3, q * r * .74, c[7]); }
    const crack = (k, color) => { const top = [], low = []; for (let i = 0; i <= 10; i++) { const x = -1.1 + i * .22, m = Math.sin(i * 1.3) * .13, h = (.09 + hash(i, 5) * .08) * k; top.push(turn([x, m - h])); low.unshift(turn([x, m + h])); } shape([...top, ...low], color); };
    crack(1.5, c[3]); crack(1.05, c[1]); crack(.28, c[8]);
    for (const [x, y, q, n] of [[-.42, -.34, .42, 0], [.3, -.5, .34, 1], [.62, .3, .36, 2], [-.12, .56, .4, 3], [-.72, .34, .3, 1], [.1, -.78, .26, 2]]) { g.save(); g.translate(...turn([x, y])); g.scale(q * r / PLANT * 1.15, q * r / PLANT * 1.15); PLANTS[site][n](); g.restore(); }
    g.restore();
    if (dive) return;
    const pulse = calm ? .5 : (clock * .8) % 1; g.strokeStyle = '#7fe3d6'; g.globalAlpha = .7 * (1 - pulse); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r * (.75 + pulse * .55), 0, TAU); g.stroke();
    g.globalAlpha = 1; g.lineWidth = 3; g.setLineDash([14, 10]); g.lineDashOffset = calm ? 0 : -clock * 14; g.beginPath(); g.arc(0, 0, r * 1.18, 0, TAU); g.stroke(); g.setLineDash([]);
    if (p.hold > 0) { g.strokeStyle = '#d8f25a'; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, r * 1.18, -TAU / 4, -TAU / 4 + TAU * Math.min(1, p.hold)); g.stroke(); }
    { g.font = '600 17px Rubik,sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#06282d'; const text = p.near && ship.burn ? 'Schub loslassen' : p.hold > 0 ? 'Landung' : 'Landeplatz'; g.strokeText(text, 0, r * 1.18 + 22); g.fillStyle = '#7fe3d6'; g.fillText(text, 0, r * 1.18 + 22); }
  });
}
// Kamerafahrt zum Asteroiden hin (Landung) und zurück (Start)
const diveZoom = () => dive.phase === 'land' ? part01(dive.t, 0, T.canyon.landing) ** 2.2 : 1 - ease(part01(dive.t, 0, .9));
function portCamera() {
  if (calm) return; const k = diveZoom(), z = 1 + k * 9;
  g.translate(W / 2 + (port.x - W / 2) * (1 - k), H / 2 + (port.y - H / 2) * (1 - k)); g.scale(z, z); g.translate(-port.x, -port.y);
}
const landScale = () => dive ? (1 - .5 * diveZoom()) / (calm ? 1 : 1 + diveZoom() * 9) : 1;
// Kreisblende zwischen All und Schlucht
function drawIris() {
  const t = dive.t, open = dive.phase === 'land' ? 1 - ease(part01(t, T.canyon.landing - .45, T.canyon.landing - .03)) : dive.phase === 'in' ? ease(part01(t, 0, .5)) : dive.phase === 'won' ? 1 - ease(part01(t, 2.3, 2.7)) : dive.phase === 'dead' ? 1 - ease(part01(t, 1.1, 1.55)) : dive.phase === 'lift' ? ease(part01(t, 0, .45)) : 1;
  if (open >= 1) return; g.setTransform(S, 0, 0, S, 0, 0); g.fillStyle = rockTones()[0];
  if (calm) { g.globalAlpha = 1 - open; g.fillRect(0, 0, W, H); g.globalAlpha = 1; return; }
  g.beginPath(); g.rect(0, 0, W, H); g.arc(W / 2, H / 2, Math.hypot(W, H) / 2 * open, 0, TAU, true); g.fill();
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
  if (mode !== 'play' || boss?.scene || respawn || guard > 0 || guardLoad < 1 || dive && !flying()) return;
  guard = gear('guard', 'guardTime'); guardLoad = 0; ship.shield = Math.max(ship.shield, guard);
  if (dive) puff(dive.u, dive.v, '#8fc7ff', 16, 220); else burst(ship.x, ship.y, '#8fc7ff', 16, 200);
  sound('sine', 260, 780, .35, .16);
}
// Lädt erst, wenn der Schild erloschen ist. Während Pause und Auftritt steht die Uhr.
function stepGuard(dt) {
  if (guard > 0) {
    guard = Math.max(0, guard - dt);
    if (!guard) sound('sine', 520, 180, .3, .12);
  } else if (guardLoad < 1) {
    guardLoad = Math.min(1, guardLoad + dt / gear('guard', 'guardCharge'));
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
  if (mode !== 'play' || boss?.scene || respawn || gems < T.gemsForPulse || dive && !flying()) return;
  gems = 0; shake = 9;
  if (dive) { dive.blasts.push({ u: dive.u, v: dive.v, r: 760, t: 0, wave: true, hit: new Set() }); return sound('sawtooth', 320, 35, .8, .2); }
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
function takeGem(x, y) {
  addScore(10);
  if (gems >= T.gemsForPulse && !practice && ++spare >= T.yard.gems) { spare = 0; cores++; notes.push({ x, y: y - 34, text: '+1 Kern', t: 1.4 }); sound('triangle', 392, 1175, .35, .14); return; }
  if (gems < T.gemsForPulse && ++gems === T.gemsForPulse) { notes.push({ x, y: y - 34, text: 'Druckwelle bereit', t: 1.2 }); sound('sine', 520, 1040, .3, .14); }
  else sound('sine', 700 + gems * 60, 900 + gems * 60, .1, .09);
}
// ---------- Werft ----------
function earn(n, y) { if (practice) return; cores += n; notes.push({ x: W / 2, y, text: `+${n} Kerne für die Werft`, t: 2.4, fixed: true }); }
const price = k => T.yard.cost[mods[k]]; // undefined: voll ausgebaut
const maxed = () => Object.keys(MODS).every(k => mods[k] >= 3);
// next startet die nächste Runde. Beim Einstieg in ein höheres Level läuft sie schon
function openYard(next) {
  release(); yard = { next, cores, mods: { ...mods } }; mode = 'yard'; $('menu').hidden = true; $('yard').hidden = false; $('yard').scrollTop = 0;
  showYard(); yard.at = performance.now(); $('yard').focus();
}
function showYard() {
  $('cores').textContent = `${cores} ${cores === 1 ? 'Kern' : 'Kerne'} frei`;
  for (const k in MODS) {
    const e = document.querySelector(`[data-mod="${k}"]`), n = mods[k], cost = price(k), [name, pips, step, tag] = e.children;
    name.textContent = MODS[k].name; pips.className = 'pips n' + n; step.textContent = n < 3 ? MODS[k].steps[n] : 'Voll ausgebaut';
    tag.textContent = cost ? `${cost} ${cost === 1 ? 'Kern' : 'Kerne'}` : 'Stufe III'; e.disabled = !cost || cost > cores; e.classList.toggle('done', !cost);
    e.setAttribute('aria-label', `${name.textContent}, Stufe ${n} von 3. ${step.textContent}. ${tag.textContent}`);
  }
  $('undo').hidden = cores === yard.cores; showDamper();
}
function showDamper() { for (const e of document.querySelectorAll('.damper')) { e.hidden = !mods.damper || e.id === 'damper2' && mode !== 'pause'; e.textContent = 'Dämpfer ' + (damperOn ? 'an' : 'aus'); e.setAttribute('aria-pressed', damperOn); } }
const early = () => performance.now() - yard.at < 350; // ein Finger, der noch vom Feuern kommt, kauft nichts
function buy(k) {
  if (mode !== 'yard' || early() || !(price(k) <= cores)) return;
  cores -= price(k); mods[k]++; sound('triangle', 330, 990, .3, .14); showYard();
}
function leaveYard() {
  if (mode !== 'yard' || early()) return;
  const { next } = yard; yard = null; mode = 'play'; $('yard').hidden = true; next?.(); ship.shield = Math.max(ship.shield, 2); cv.focus();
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
  const thrust = gear('drive', 'thrust') * push * dt, top = gear('drive', 'maxSpeed'), drag = push || !mods.damper || !damperOn ? T.drag : gear('damper', 'coast');
  ship.vx += Math.cos(ship.a) * thrust; ship.vy += Math.sin(ship.a) * thrust;
  const f = Math.exp(-drag * dt), v = Math.hypot(ship.vx, ship.vy), cap = v > top ? top / v : 1;
  ship.vx *= f * cap; ship.vy *= f * cap;
  ship.cool -= dt;
  if ((keys.Space || touchFire) && ship.cool <= 0) {
    ship.cool = gear('guns', 'fireDelay');
    for (const o of fx.multi > 0 ? [-T.multiAngle, 0, T.multiAngle] : [0]) {
      const c = Math.cos(ship.a + o), s = Math.sin(ship.a + o);
      for (const side of mods.guns > 1 && !o ? [-6, 6] : [0]) shots.push({ x: ship.x + c * 18 - s * side, y: ship.y + s * 18 + c * side, through: mods.guns > 2 ? 1 : 0, vx: ship.vx * .5 + c * T.shotSpeed, vy: ship.vy * .5 + s * T.shotSpeed, t: T.shotLife, free: true, pierce: fx.pierce > 0, wait: 0 });
    }
    sound('square', 760, 220, .09, .045);
  }
}

// ---------- Spielschritt ----------
function step(dt) {
  if (boss?.scene) return stepScene(dt);
  if (dive) return stepDive(dt); // das All steht still, bis das Schiff zurück ist
  for (const k in fx) fx[k] = Math.max(0, fx[k] - dt);
  stepGuard(dt);
  const wd = fx.slow > 0 ? dt * T.slowFactor : dt; // Zeitlupe bremst alles ausser dem Schiff
  if (respawn) {
    respawn -= dt;
    if (respawn <= 0) { respawn = 0; if (lives <= 0) return gameOver(); ship = newShip(); }
  } else { readInput(dt); move(ship, dt); ship.shield -= dt; }
  stepPort(dt, wd);
  if (dive) return;

  for (const r of rings) stepPulse(r);
  if (iso) {
    const goal = bossOver ? 0 : 1;
    if (bossOver > 1) bossOver -= dt; // kurzer Moment für die Trümmer, dann schwenkt die Kamera zurück
    else if (tilt !== goal) { setTilt(calm ? goal : Math.max(0, Math.min(1, tilt + (goal ? dt : -dt) / 1.3))); bound(ship); }
    if (bossOver && bossOver <= 1 && tilt === 0) {
      iso = false; boss = null; bossOver = 0; wrap(ship);
      if (practice) return gameOver(true);
      if (maxed()) { startWave(); ship.shield = Math.max(ship.shield, 2); } else return openYard(startWave);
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
      if (s.pierce || s.through-- > 0) s.wait = .07; else s.t = 0; // kurze Pause, sonst trifft der Schuss sofort die eigenen Splitter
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
        c.t = 0; takeGem(ship.x, ship.y);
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
    ship.ram = Math.max(0, (ship.ram || 0) - dt);
    if (guard > 0 && mods.guard > 2 && !ship.ram) { const k = rocks.find(k => !k.dead && delta(ship, k).d < k.r * .9 + T.guardRadius); if (k) { ship.ram = .1; breakRock(k); } } // einzeln, sonst zerfällt alles in einem Bild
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
  if (!dive) for (const r of rings) r.t += dt / T.pulseTime; // Druckwelle im All wartet auf die Rückkehr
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
// skin färbt den Wächter je Schlucht um
let skin = null;
const tone = c => skin && skin[c] || c;
const disc = (x, y, r, c) => { g.fillStyle = tone(c); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
function shape(points, color) {
  g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
  if (color) { g.fillStyle = tone(color); g.fill(); }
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
  const jet = 1 + (mods.drive || 0) * .22; // Ausbau ist am Schiff zu sehen: Flamme, Doppellauf, Bremsdüsen
  if (ship.burn) { shape([[-10, -6], [-rnd(22, 34) * jet, 0], [-10, 6]], '#ff5c7a'); shape([[-10, -3], [-rnd(15, 21) * jet, 0], [-10, 3]], '#d8f25a'); }
  if (mods.guns > 1) for (const y of [-6, 6]) shape([[2, y - 1.6], [15, y - 1.6], [15, y + 1.6], [2, y + 1.6]], '#ee9a68');
  shape([[2, -6], [-14, -17], [-10, -3]], '#d9744a'); shape([[2, 6], [-14, 17], [-10, 3]], '#96443a');
  g.fillStyle = '#fff1da'; g.beginPath(); g.moveTo(21, 0); g.quadraticCurveTo(6, -11, -12, -7); g.lineTo(-12, 7); g.quadraticCurveTo(6, 11, 21, 0); g.fill();
  g.fillStyle = '#d3bfa3'; g.beginPath(); g.moveTo(21, 0); g.lineTo(-12, 0); g.lineTo(-12, 7); g.quadraticCurveTo(6, 11, 21, 0); g.fill();
  disc(5, 0, 4.2, '#0f6a70'); disc(6, -1.3, 1.5, '#b8fff2');
  if (mods.damper) for (const y of [-13, 13]) disc(-11, y, 1.6 + mods.damper * .5, damperOn ? '#7fe3d6' : '#4d6f6c');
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
  drawPort();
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
  if (ship && !respawn && mode !== 'menu' && mode !== 'over') { around(ship, 28, () => { g.scale(landScale(), landScale()); drawShip(); }); if (!dive) around(ship, 36, drawGuard); }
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
  if (dive && dive.phase !== 'land' && dive.phase !== 'lift') { drawDive(); drawDiveHud(); }
  else if (iso) drawArena(sky); else { if (dive) portCamera(); drawFlat(); }
  if (dive) { drawIris(); g.setTransform(S, 0, 0, S, 0, 0); }
  if (boss?.scene) { drawSceneLight(); drawSceneOverlay(); g.setTransform(S, 0, 0, S, 0, 0); }
  g.textAlign = 'center'; g.fillStyle = '#fff1da';
  for (const n of notes) { g.globalAlpha = Math.min(1, n.t * 2); const [x, y] = n.big || n.fixed ? [n.x, n.y] : P(n.x, n.y, 30); g.font = n.big ? Math.min(42, W / (n.text.length * .82)) + 'px Chango,sans-serif' : '600 19px Rubik,sans-serif'; if (dive) { g.lineJoin = 'round'; g.lineWidth = n.big ? 10 : 6; g.strokeStyle = '#1c0a12'; g.strokeText(n.text, x, y); } g.fillText(n.text, x, y); } g.globalAlpha = 1;

  // Laufende Extras mit Restzeit, in Bildschirmpixeln
  if (mode === 'play' || mode === 'pause') {
    const d = cv.width / (cv.clientWidth || 1); let y = iso && cv.clientHeight > 520 ? 128 : 92; y += safe.t;
    const fill = boss?.scene ? ease(part01(boss.scene.t, SCENE.roar + .2, SCENE.out)) : 1; // Lebensbalken füllt sich im Auftritt
    if (boss && !bossOver && fill > 0) {
      const sum = k => boss.parts.reduce((n, p) => n + Math.max(0, p.dead ? 0 : p[k]), 0), max = boss.parts.reduce((n, p) => n + p.max, 0), flat = cv.clientHeight < 521 && W > H, w = flat ? bar.w : Math.min(cv.clientWidth - 32, 420), x = flat ? bar.x : (cv.clientWidth - w) / 2, by = (flat ? 34 : 90) + safe.t;
      const left = boss.parts.filter(p => !p.dead && p.type !== 'core').length;
      g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#0007'; g.fillRect(x, by, w, 8); g.fillStyle = '#ff5c7a'; g.fillRect(x, by, w * fill * sum('hp') / max, 8);
      g.fillStyle = '#fff1da'; g.font = '600 14px Rubik,sans-serif'; barText(boss.name, left ? [`noch ${left} ${left === 1 ? 'Segment' : 'Segmente'}`, `noch ${left}`] : ['Kern offen', 'offen'], x, w, by - 7);
    }
    g.textAlign = 'left'; g.font = '600 14px Rubik,sans-serif';
    for (const k in fx) if (fx[k] > 0 && !boss?.scene && !dive) {
      g.setTransform(d, 0, 0, d, (34 + safe.l) * d, y * d); badge(k, 15);
      g.strokeStyle = EXTRAS[k].color; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 18, -TAU / 4, -TAU / 4 + TAU * fx[k] / T.extraTime); g.stroke();
      g.fillStyle = '#fff1da'; g.fillText(EXTRAS[k].name, 26, 5); y += 44;
    }
  }

  // Schwebender Steuerknüppel in Bildschirmpixeln
  if (stick.id !== null && mode === 'play' && !boss?.scene && !dive) {
    const d = cv.width / cv.clientWidth; g.setTransform(d, 0, 0, d, 0, 0);
    const l = Math.hypot(stick.dx, stick.dy) || 1, k = Math.min(1, 60 / l);
    g.strokeStyle = '#7fe3d6'; g.globalAlpha = .5; g.lineWidth = 2; g.beginPath(); g.arc(stick.x, stick.y, 60, 0, TAU); g.stroke();
    disc(stick.x + stick.dx * k, stick.y + stick.dy * k, 24, '#7fe3d6'); g.globalAlpha = 1;
  }
}
let shown = '', bar = { x: 170, w: 210 }; // Platz für den Balken im Querformat: zwischen Text und Knöpfen
// Fliegt das Schiff unter einen Knopf, treten alle Knöpfe zurück
function shipUnderPads() {
  if ($('pads').hidden || mode !== 'play' || dive || respawn || !ship) return false;
  const k = cv.clientWidth / W, [x, y] = P(ship.x, ship.y);
  return ['fire', 'pulse', 'guard'].some(id => { const e = $(id), r = e.offsetWidth / 2; return Math.hypot(x * k - e.offsetLeft - r, y * k - e.offsetTop - r) < r + 8; });
}
function hud() {
  const near = shipUnderPads();
  const wait = guard > 0 ? guard : (1 - guardLoad) * gear('guard', 'guardCharge'), load = Math.round((guard > 0 ? guard / gear('guard', 'guardTime') : guardLoad) * 100);
  const full = gems >= T.gemsForPulse, now = [load, Math.ceil(wait), guard > 0, score, wave, lives, gems, cores, mode, iso, $('pads').hidden, !!boss?.scene, dive?.phase, cv.clientWidth, touchFire, near].join();
  if (now === shown) return;
  shown = now;
  $('score').textContent = score.toLocaleString('de-CH');
  $('info').textContent = wave && mode !== 'menu' ? (iso ? 'Endgegner' : dive ? here().name : `Level ${levelOf(wave)}–${(wave - 1) % T.roundsPerLevel + 1}`) + `\n${Math.max(0, lives)} ${lives === 1 ? 'Schiff' : 'Schiffe'}` + (cores ? ` · ${cores} ${cores === 1 ? 'Kern' : 'Kerne'}` : '') + ($('pads').hidden ? ` · Ladung ${gems}/${T.gemsForPulse} · Schild ${guard > 0 ? 'aktiv ' + Math.ceil(wait) + ' s' : wait ? 'in ' + Math.ceil(wait) + ' s' : 'bereit'}` : '') : best ? 'Rekord ' + best.toLocaleString('de-CH') : '';
  $('pulse').disabled = !full; $('pulse').textContent = full ? 'Zünden' : gems + '/' + T.gemsForPulse;
  $('pulse').style.setProperty('--load', gems / T.gemsForPulse * 100 + '%'); $('pulse').className = full ? '' : 'wait'; $('fire').className = touchFire ? 'on' : '';
  $('guard').style.setProperty('--load', load + '%'); $('guard').textContent = wait ? Math.ceil(wait) + ' s' : 'Schild'; $('guard').className = guard > 0 ? 'on' : wait ? 'wait' : '';
  $('pause').hidden = mode !== 'play';
  $('full').hidden = !canFull || mode === 'play' && cv.clientWidth < (H > W ? 480 : 740); // sonst überdeckt der Knopf die Punkte
  const text = document.createRange(); text.selectNodeContents($('info'));
  bar.x = Math.max(170 + safe.l, text.getBoundingClientRect().right + 18); bar.w = Math.max(90, Math.min(420, ($('full').hidden ? $('mute') : $('full')).offsetLeft - 16 - bar.x));
  $('pads').style.visibility = mode === 'play' && !boss?.scene && (!dive || flying()) ? '' : 'hidden'; $('pads').className = dive ? 'dive' : near ? 'near' : '';
}

// ---------- Ablauf ----------
function menu(title, text, button) {
  $('title').textContent = title; $('text').textContent = text; $('go').textContent = button; $('menu').hidden = false; refreshMore(); showDamper();
}
function refreshMore() { $('more').hidden = mode === 'pause'; $('cont').hidden = reached < 2; $('cont').textContent = `Ab Level ${reached} starten`; }
function release() { for (const k in keys) keys[k] = false; stick.id = null; stick.dx = stick.dy = 0; touchFire = false; if (dive) dive.dragX = dive.dragY = 0; }
function pause() { if (mode !== 'play') return; mode = 'pause'; release(); menu('Pause', dive ? 'Die Schlucht läuft nicht weg.' : 'Die Felsen warten. Sie haben Zeit.', 'Weiter'); }
function gameOver(won) {
  mode = 'over'; release();
  if (inCanyon()) return menu(won ? 'Geräumt' : 'Zerschellt', (won ? 'Übung bestanden. ' : 'Übung, zählt nicht für den Rekord. ') + (practice === 'keeper' ? 'Im Spiel wartet der Wächter am Ende der Schlucht.' : 'Im Spiel wartet in jedem Level ein anderer Asteroid.'), 'Spiel starten');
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
// Wer weiter oben einsteigt, bekommt die Kerne der übersprungenen Endgegner
$('cont').onclick = () => { go({ wave: (reached - 1) * T.roundsPerLevel + 1, cores: (reached - 1) * T.yard.boss }); openYard(); };
for (const e of document.querySelectorAll('[data-mod]')) e.onclick = () => buy(e.dataset.mod);
for (const e of document.querySelectorAll('.damper')) e.onclick = () => { damperOn = !damperOn; showDamper(); stale = true; };
$('undo').onclick = () => { if (mode !== 'yard') return; cores = yard.cores; mods = { ...yard.mods }; showYard(); };
$('launch').onclick = leaveYard;
for (const b of document.querySelectorAll('[data-boss]')) b.onclick = () => go({ wave: b.dataset.boss * T.roundsPerLevel, boss: true, practice: true });
for (const b of document.querySelectorAll('[data-site]')) b.onclick = () => go({ practice: 'canyon', site: b.dataset.site });
$('keeper').onclick = () => go({ practice: 'keeper' });
$('pause').onclick = pause;
// Vollbild nur anbieten, wo der Browser es für Seiten erlaubt
const root = document.documentElement, enterFull = root.requestFullscreen || root.webkitRequestFullscreen;
let canFull = !!(enterFull && (document.fullscreenEnabled || document.webkitFullscreenEnabled));
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else await enterFull.call(root);
  } catch { canFull = false; shown = ''; }
  if (mode === 'play') cv.focus();
};
const muteLabel = () => $('mute').textContent = muted ? 'Ton aus' : 'Ton an';
$('mute').onclick = () => { muted = !muted; muteLabel(); wakeAudio(); try { localStorage.setItem('splitter-mute', muted ? '1' : '0'); } catch {} if (mode === 'play') cv.focus(); };
muteLabel();

addEventListener('keydown', e => {
  if ((e.code === 'KeyP' && !e.metaKey && !e.ctrlKey) || e.code === 'Escape') return mode === 'pause' ? go() : pause();
  if (mode === 'yard' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) {
    if (/^(Digit|Numpad)[1-4]$/.test(e.code)) return buy(Object.keys(MODS)[e.code.slice(-1) - 1]);
    if (e.code === 'Enter' && e.target.tagName !== 'BUTTON') { e.preventDefault(); return leaveYard(); }
  }
  if (mode !== 'play' || e.metaKey || e.ctrlKey || e.altKey) return; // sonst bleiben Tasten bei Kürzeln hängen
  if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
  if (!e.repeat && canSkip()) return endScene();
  keys[e.code] = true;
  if (e.code === 'KeyX' && !e.repeat) firePulse();
  if (e.code === 'KeyC' && !e.repeat) raiseGuard();
});
addEventListener('keyup', e => keys[e.code] = false);
for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, () => { if (ac && !muted && ac.state !== 'running') wakeAudio(); }, true); // iOS weckt den Ton nur bei einer Berührung
addEventListener('blur', pause);
document.addEventListener('visibilitychange', () => document.hidden && pause());
document.addEventListener('contextmenu', e => e.preventDefault());

if (matchMedia('(pointer:coarse)').matches) $('pads').hidden = false;
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') $('pads').hidden = false; }, true);
cv.addEventListener('pointerdown', e => {
  if (canSkip()) return endScene();
  if (mode !== 'play' || stick.id !== null || !dive && e.clientX > innerWidth * .62) return;
  stick.id = e.pointerId; stick.x = e.clientX; stick.y = e.clientY; stick.dx = stick.dy = 0;
});
addEventListener('pointermove', e => {
  if (stick.id === null && e.pointerType === 'touch' && e.target === cv && flying() && mode === 'play') { stick.id = e.pointerId; stick.x = e.clientX; stick.y = e.clientY; } // Finger lag schon vor der Landung auf
  if (e.pointerId !== stick.id) return;
  if (dive) { // in der Schlucht zählt die Fingerbewegung selbst, nicht der Abstand zum Startpunkt
    const k = T.canyon.dragGain * W / cv.clientWidth / view().k;
    if (flying()) { dive.dragX += (e.clientX - stick.x) * k; dive.dragY += (e.clientY - stick.y) * k; }
    stick.x = e.clientX; stick.y = e.clientY; stick.dx = stick.dy = 0;
  } else { stick.dx = e.clientX - stick.x; stick.dy = e.clientY - stick.y; }
});
let fireId = null;
$('fire').addEventListener('pointerdown', e => { e.preventDefault(); fireId = e.pointerId; touchFire = true; });
$('pulse').addEventListener('pointerdown', e => { e.preventDefault(); firePulse(); });
$('guard').addEventListener('pointerdown', e => { e.preventDefault(); raiseGuard(); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) addEventListener(t, e => {
  if (e.pointerId === stick.id) { stick.id = null; stick.dx = stick.dy = 0; }
  if (e.pointerId === fireId) { fireId = null; touchFire = false; }
});
document.addEventListener('touchmove', e => e.target.closest?.('#menu,#yard') || e.preventDefault(), { passive: false });

let last = 0;
const still = () => mode === 'pause' || mode === 'yard';
function frame(t) {
  requestAnimationFrame(frame); // zuerst planen: ein einzelner Fehler friert das Spiel nicht ein
  const dt = Math.min(.033, (t - last) / 1000 || 0); tune(t - last); last = t;
  if (mode === 'play') for (let i = 0, n = Math.max(1, Math.ceil(dt / .0175)); i < n; i++) if (mode === 'play') step(dt / n); // bei 30 Bildern je Sekunde zwei halbe Schritte, sonst überspringen Schüsse kleine Gegner
  else if (!still()) for (const k of rocks) { move(k, dt); k.a += k.spin * dt; }
  hum(mode === 'play' && dive?.beam && flying() ? 200 + dive.power * 30 : 0);
  if (!still()) { effects(dt); stale = true; }
  if (stale) draw();
  if (still()) stale = false;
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
hot?.snapshot?.(() => mode === 'play' || still() ? { score, wave: bossOver || yard?.next ? wave + 1 : wave, lives: Math.max(1, lives), gems, cores, spare, mods, boss: iso && !bossOver, practice } : {});
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
}
