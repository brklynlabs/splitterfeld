// Gemeinsame Hilfen für alle Testsets.
// Das Spiel wird unverändert von der Platte geladen. Nur für den Test kommt am Ende von game.js ein Zugang
// zu den inneren Werten dazu (window.t). Im ausgelieferten Spiel gibt es ihn nicht.
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };

const names = `T W H S mode score nextLife wave lives gems ship rocks shots crystals drones gunners enemyShots pickups fx rings notes respawn guard guardLoad
  iso boss bossOver practice safe quality ac out muted port dive bar canFull keys stick cv g WEAPONS EXTRAS ACROSS SKIES shake
  step effects draw hud frame resize go pause menu gameOver release newShip makeRock makePort startBoss endScene hitPart bossOpen crash breakRock
  takeGem takeExtra raiseGuard firePulse killDrone hitGunner delta sound wakeAudio cores spare mods damperOn yard MODS gear openYard leaveYard buy wall mid half isleHalf solid view onScreen spawn hurt hitFoe hitKeeper
  segsLeft fireWeapon dropModule takeDrop flying placeParts site tour SITES isleMid stepFoe lane`.split(/\s+/);

function script() {
  const source = fs.readFileSync(path.join(root, 'game.js'), 'utf8'), end = source.lastIndexOf('}');
  const access = names.map(n => `get ${n}() { return ${n}; }, set ${n}(v) { ${n} = v; }`).join(',\n');
  return source.slice(0, end) + `\nwindow.t = {\n${access}\n};\n` + source.slice(end);
}

// Läuft vor dem Spiel im Browser: berechenbarer Zufall, angehaltene Uhr, mitschreibende Tonausgabe
function prepare({ seed, frozen, audio }) {
  let n = seed; Math.random = () => { n = n + 0x6D2B79F5 | 0; let x = Math.imul(n ^ n >>> 15, 1 | n); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
  window.reseed = s => { n = s; };
  if (frozen) window.requestAnimationFrame = () => 0;
  const log = window.audio = { contexts: 0, resumes: 0, now: 0, sounds: [], hums: [], last: null };
  if (audio === 'fehlt') { delete window.AudioContext; delete window.webkitAudioContext; Object.defineProperty(window, 'AudioContext', { value: undefined }); return; }
  if (audio === 'kaputt') { window.AudioContext = window.webkitAudioContext = class { constructor() { throw new Error('kein Ton'); } }; return; }
  if (audio === 'echt') return;
  const param = () => ({ value: 0, steps: [], setValueAtTime(v, at) { this.value = v; this.steps.push(['set', v, at]); return this; }, exponentialRampToValueAtTime(v, at) { this.steps.push(['ramp', v, at]); return this; }, linearRampToValueAtTime(v, at) { this.steps.push(['ramp', v, at]); return this; }, setTargetAtTime(v, at, k) { this.steps.push(['target', v, at, k]); this.value = v; return this; }, cancelScheduledValues() { return this; } });
  const node = extra => ({ connect(to) { this.to = to; return to; }, disconnect() {}, ...extra });
  class Context {
    constructor() { log.contexts++; log.last = this; this.state = 'suspended'; this.destination = node(); this.sampleRate = 44100; }
    get currentTime() { return log.now; }
    resume() { log.resumes++; if (!log.blocked) this.state = 'running'; return Promise.resolve(); }
    suspend() { this.state = 'suspended'; return Promise.resolve(); }
    addEventListener() {}
    createGain() { return node({ gain: param() }); }
    createDynamicsCompressor() { return node({ threshold: param(), ratio: param(), knee: param(), attack: param(), release: param() }); }
    createOscillator() {
      const o = node({ type: 'sine', frequency: param(), start: () => { o.at = log.now; if (!o.short) log.hums.push(o); }, stop: at => {
        const f = o.frequency.steps, v = o.to.gain.steps; o.end = at;
        const i = log.hums.indexOf(o); if (i >= 0 && f.length > 1) log.hums.splice(i, 1);
        if (f.length > 1) log.sounds.push({ at: o.at, state: o.state, type: o.type, from: f[0][1], to: f[1][1], len: at - o.at, vol: v[0][1], end: v[1]?.[1] });
      } });
      o.state = this.state; return o;
    }
  }
  window.AudioContext = window.webkitAudioContext = Context;
}

// Eigene Hilfen im Browser: Zeit vorspulen, Szenen aufbauen
function tools() {
  let clock = 1000;
  window.run = (seconds, fps = 60, each) => { // spult über die echte Hauptschleife vor, wie auf dem Gerät
    const paint = t.draw; t.draw = () => {}; // Zeichnen kostet Zeit und ändert keine Regeln, die Darstellungstests rufen es selbst auf
    try { for (let i = 0; i < Math.round(seconds * fps); i++) { clock += 1000 / fps; audio.now += 1 / fps; t.frame(clock); if (each && each(i) === false) return i / fps; } } finally { t.draw = paint; }
    return seconds;
  };
  window.emptySpace = () => { t.go(); Object.assign(t, { rocks: [], drones: [], gunners: [], enemyShots: [], shots: [], crystals: [], pickups: [], port: null }); Object.assign(t.ship, { x: t.W / 2, y: t.H / 2, vx: 0, vy: 0, a: 0, shield: 0 }); t.mode = 'play'; };
  window.canyon = (site = 0) => { t.go({ practice: 'canyon', site }); run(1.5); const d = t.dive; d.events = []; d.foes = []; d.shots = []; d.bolts = []; d.isles = []; d.inv = 0; d.drops = []; return d; };
  window.keeper = () => { t.go({ practice: 'keeper' }); run(8, 60, () => { t.dive.inv = 1; return !(t.dive.boss?.t > 2.1); }); const d = t.dive; d.foes = []; d.shots = []; d.inv = 0; return d; };
  const points = n => { t.score = n; t.nextLife = 1e9; }; // ohne Extraschiffe für geschenkte Punkte
  window.scenes = {
    'Menü': () => {},
    'Weltraum': () => { t.go(); run(.5); points(123456); t.gems = 8; },
    'Weltraum mit allen Extras': () => { t.go(); run(2.2); for (const k in t.EXTRAS) t.fx[k] = 5; points(98765); },
    'Auftritt des Endgegners': () => { t.go({ wave: 3, boss: true, practice: true }); run(1.8); },
    'Endgegner': () => { t.go({ wave: 6, boss: true, practice: true }); run(1.8); t.endScene(); run(1.5); points(123456); },
    'Schlucht': () => { t.go({ practice: 'canyon' }); run(3); points(98765); t.dive.weapon = 'bounce'; t.dive.power = 4; t.dive.chain = 99; },
    ...Object.fromEntries(['Dornenkluft', 'Pilzgrotte', 'Frostspalte', 'Lianental'].map((name, site) => [name, () => { t.go({ practice: 'canyon', site }); run(9, 60, () => { t.dive.inv = 1; t.dive.hull = 3; }); points(98765); }])),
    'Wächter': () => { keeper(); points(98765); t.dive.weapon = 'bounce'; t.dive.power = 4; },
    'Werft': () => { t.go({ wave: 4, cores: 7, mods: { guns: 3, drive: 2, damper: 1 } }); run(.3); t.openYard(); t.yard.at = -1e9; t.buy('drive'); points(123456); },
    'Pause mit Ausbau': () => { t.go({ cores: 12, mods: { damper: 2 } }); run(.5); t.pause(); },
    'Pause': () => { t.go(); run(.5); t.pause(); },
    'Spielende': () => { t.go(); run(.5); points(123456); t.lives = 0; t.gameOver(); }
  };
}

// size: [Breite, Höhe], inset: Aussparungen { t, r, b, l } für Kamera und Home-Balken
async function open(page, { size = [390, 844], inset = {}, touch = true, seed = 7, frozen = true, audio = 'mitschrift', before } = {}) {
  const errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await page.setViewportSize({ width: size[0], height: size[1] });
  await page.route('**/*', r => {
    const url = new URL(r.request().url()), name = url.pathname === '/' ? '/index.html' : url.pathname, file = path.join(root, name);
    if (url.hostname !== 'splitterfeld.test' || !fs.existsSync(file)) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ contentType: types[path.extname(file)], body: name === '/game.js' ? script() : fs.readFileSync(file) });
  });
  await page.addInitScript(prepare, { seed, frozen, audio }); if (before) await page.addInitScript(before);
  await page.goto('http://splitterfeld.test/');
  expect(await page.evaluate(() => !!window.t), 'Das Spiel startet nicht: ' + errors.join(' | ')).toBe(true);
  await page.evaluate(tools); await page.evaluate(() => document.fonts.ready);
  await insets(page, inset);
  await page.evaluate(touch => { document.getElementById('pads').hidden = !touch; t.hud(); t.draw(); }, touch);
  return errors;
}
// Aussparungen des Geräts nachstellen (im Browser liefert sie sonst env(safe-area-inset-…))
async function insets(page, { t = 0, r = 0, b = 0, l = 0 }) {
  await page.evaluate(v => { for (const k in v) document.documentElement.style.setProperty('--s' + k, v[k] + 'px'); window.t.resize(); }, { t, r, b, l });
}
module.exports = { test, expect, open, insets };
