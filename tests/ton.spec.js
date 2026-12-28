// Testset 3: Ton
// Fängt: Ausfälle nach Unterbrechungen, aufgestaute Tonsalven, Knacken, Übersteuern, falsche oder fehlende Töne zu einem Ereignis.
// Das Spiel hat Effekttöne, aber keine Musik. Kommt Musik dazu, gehören Schleife, Pause und Unterbrechung hier hinein.
const { test, expect, open } = require('./hilfe');

const start = async (page, options) => { const errors = await open(page, options); await page.evaluate(() => { window.heard = fn => { audio.sounds.length = 0; fn(); return audio.sounds.map(s => ({ ...s })); }; }); return errors; };
const rises = s => s.to > s.from, falls = s => s.to < s.from;

test.describe('Unterbrechungen', () => {
  test('Vor der ersten Berührung kein Ton, danach genau eine Tonausgabe', async ({ page }) => {
    await start(page); expect(await page.evaluate(() => audio.contexts)).toBe(0);
    expect(await page.evaluate(() => { t.go(); run(.2); t.pause(); t.go(); t.go({ practice: 'canyon' }); run(1); return [audio.contexts, audio.last.state]; })).toEqual([1, 'running']);
  });
  for (const state of ['interrupted', 'suspended']) test(`Nach «${state}» (Anruf, Sperrbildschirm) kommt der Ton von selbst zurück, ohne Tonsalve`, async ({ page }) => {
    await start(page);
    const r = await page.evaluate(async state => {
      t.go({ practice: 'canyon' }); run(2); await new Promise(r => setTimeout(r, 350)); audio.last.state = state; audio.blocked = true; audio.sounds.length = 0;
      t.keys.Space = true; run(3); await new Promise(r => setTimeout(r, 350)); run(1); const queued = audio.sounds.length;
      audio.blocked = false; run(.5); const woken = audio.last.state; audio.sounds.length = 0; run(1); return { queued, woken, after: audio.sounds.length > 0 };
    }, state);
    expect(r).toEqual({ queued: 0, woken: 'running', after: true });
  });
  test('Eine Berührung weckt den Ton', async ({ page }) => {
    await start(page);
    await page.evaluate(() => { t.go(); run(.2); audio.last.state = 'interrupted'; }); await page.mouse.click(120, 500);
    expect(await page.evaluate(() => audio.last.state)).toBe('running');
  });
  test('App im Hintergrund: Spiel pausiert, nichts tönt, nach «Weiter» ist alles wieder da', async ({ page }) => {
    await start(page);
    expect(await page.evaluate(() => {
      t.go({ practice: 'canyon' }); t.keys.Space = true; run(2); dispatchEvent(new Event('blur')); const silent = heard(() => run(3)).length; audio.last.state = 'suspended'; const mode = t.mode; t.go(); t.keys.Space = true; return [mode, silent, audio.last.state, heard(() => run(2)).length > 0];
    })).toEqual(['pause', 0, 'running', true]);
  });
  test('Laser: ein durchgehender Ton ohne Lücken, endet mit dem Strahl', async ({ page }) => {
    await start(page, { touch: false }); // auf dem Handy feuert das Schiff von selbst, hier zählt die Leertaste
    const r = await page.evaluate(() => {
      const d = canyon(); d.weapon = 'laser'; t.keys.Space = true; run(.2, 60, () => { d.inv = 1; }); const h = audio.hums, level = () => h[0]?.to.gain.value, out = { on: level() > 0 }; const before = h[0].to.gain.steps.length;
      run(4, 60, () => { d.inv = 1; d.v = t.mid(d.u); }); out.voices = h.length; out.changes = h[0].to.gain.steps.length - before;
      t.keys.Space = false; run(.1, 60, () => { d.inv = 1; }); out.off = level(); t.keys.Space = true; run(.1); t.pause(); run(.1); out.paused = level(); t.go(); t.keys.Space = true; run(.1); t.muted = true; run(.1); out.muted = level(); return out;
    });
    expect(r).toEqual({ on: true, voices: 1, changes: 0, off: 0, paused: 0, muted: 0 });
  });
});

test('Stumm heisst stumm, bleibt gespeichert und lässt sich aufheben', async ({ page }) => {
  await start(page); await page.evaluate(() => { t.go({ practice: 'canyon' }); run(1.5); });
  expect(await page.evaluate(() => { document.getElementById('mute').click(); t.keys.Space = true; return [heard(() => run(4)).length, localStorage.getItem('splitter-mute'), document.getElementById('mute').textContent]; })).toEqual([0, '1', 'Ton aus']);
  await page.reload(); expect(await page.textContent('#mute')).toBe('Ton aus');
  await page.click('#mute'); expect(await page.textContent('#mute')).toBe('Ton an');
});
for (const audio of ['fehlt', 'kaputt']) test(`Tonausgabe ${audio}: Das Spiel läuft trotzdem`, async ({ page }) => {
  const errors = await start(page, { audio, frozen: false });
  await page.click('#go'); await page.waitForTimeout(500); expect(await page.evaluate(() => t.mode)).toBe('play'); expect(errors).toEqual([]);
});

test.describe('Passender Ton zum Ereignis', () => {
  // Regel: Belohnung und Schutz steigen, Verlust und Explosion fallen. Verluste sind lauter als das eigene Feuer.
  const events = {
    'Kristall': [() => { emptySpace(); t.gems = 2; return heard(() => t.takeGem(9, 9)); }, s => rises(s) && s.len < .3],
    'Druckwelle bereit': [() => { emptySpace(); t.gems = 7; return heard(() => t.takeGem(9, 9)); }, s => rises(s) && s.to >= s.from * 1.9],
    'Extra eingesammelt': [() => { emptySpace(); return heard(() => t.takeExtra({ x: 9, y: 9, kind: 'multi', t: 5 })); }, rises],
    'Schild aktiviert': [() => { emptySpace(); return heard(() => t.raiseGuard()); }, rises],
    'Schild zu Ende': [() => { emptySpace(); t.guard = .01; return heard(() => run(.05)); }, falls],
    'Schild wieder bereit': [() => { emptySpace(); t.guard = 0; t.guardLoad = .9999; return heard(() => run(.05)); }, rises],
    'Druckwelle gezündet': [() => { emptySpace(); t.gems = 8; return heard(() => t.firePulse()); }, s => falls(s) && s.len > .6],
    'Schiff verloren': [() => { emptySpace(); return heard(() => t.crash()); }, s => falls(s) && s.to < 40 && s.vol >= .2],
    'Felsen zerstört': [() => { emptySpace(); const k = t.makeRock(1, 9, 9, 0, 0); return heard(() => t.breakRock(k)); }, falls],
    'Drohne zerstört': [() => { emptySpace(); return heard(() => t.killDrone({ x: 9, y: 9 })); }, falls],
    'Schlucht: Treffer am Schiff': [() => { canyon(); return heard(() => t.hurt()); }, s => falls(s) && s.vol >= .15],
    'Schlucht: Schiff verloren': [() => { const d = canyon(); d.hull = 1; return heard(() => t.hurt()); }, s => falls(s) && s.vol >= .15],
    'Schlucht: Waffe gefunden': [() => { canyon(); return heard(() => t.takeDrop({ kind: 'weapon', weapon: 'arc' })); }, rises],
    'Schlucht: Hülle repariert': [() => { canyon(); return heard(() => t.takeDrop({ kind: 'hull' })); }, rises],
    'Wächter: Segment zerstört': [() => { keeper(); return heard(() => t.hitKeeper(t.dive.boss.segs[0], 9999)); }, falls]
  };
  for (const [name, [action, fits]] of Object.entries(events)) test(name, async ({ page }) => {
    await start(page); const sounds = await page.evaluate(action);
    expect(sounds.length, 'ein bis zwei Töne').toBeGreaterThan(0); expect(sounds.length, 'ein bis zwei Töne').toBeLessThanOrEqual(2);
    for (const s of sounds) expect(fits(s), JSON.stringify(s)).toBe(true);
  });
  test('Grosse Felsen klingen tiefer und länger als kleine', async ({ page }) => {
    await start(page); const s = await page.evaluate(() => { emptySpace(); return [0, 1, 2].map(n => heard(() => t.breakRock(t.makeRock(n, 9, 9, 0, 0)))[0]); });
    expect(s[0].from).toBeGreaterThan(s[1].from); expect(s[1].from).toBeGreaterThan(s[2].from); expect(s[2].len).toBeGreaterThan(s[0].len);
  });
  test('Geschützter Kern klingt anders als ein echter Treffer', async ({ page }) => {
    await start(page); const [ping, hit] = await page.evaluate(() => { keeper(); const b = t.dive.boss; return [heard(() => t.hitKeeper(b, 1))[0], heard(() => t.hitKeeper(b.segs[0], 1))[0]]; });
    expect(ping.from).toBeGreaterThan(hit.from * 3);
  });
  test('Jede Waffe hat ihren eigenen Klang', async ({ page }) => {
    await start(page); const s = await page.evaluate(() => { const d = canyon(); return ['pulse', 'scatter', 'rocket', 'bounce', 'arc'].map(w => { d.weapon = w; const s = heard(() => t.fireWeapon()); return s.length === 1 ? s[0].type + Math.round(s[0].from / 250) + (s[0].to > s[0].from) : `${w}: ${s.length} Töne`; }); });
    expect(new Set(s).size, s.join(', ')).toBe(5);
  });
  test('Überspringen des Auftritts löst keine Tonsalve aus', async ({ page }) => {
    await start(page); for (const wave of [3, 6, 9]) expect(await page.evaluate(w => { t.go({ wave: w, boss: true, practice: true }); run(1); return heard(() => { t.endScene(); run(.05); }).length; }, wave)).toBeLessThanOrEqual(2);
  });
});

test('Ganze Spielrunden: Tonhöhe, Lautstärke, Dauer und Dichte im Rahmen', async ({ page }) => {
  await start(page);
  const r = await page.evaluate(() => {
    const strange = [], peak = {};
    for (const [k, from] of [undefined, { wave: 7 }, { practice: 'canyon' }, { practice: 'canyon', site: 1 }, { practice: 'canyon', site: 2 }, { practice: 'canyon', site: 3 }, { practice: 'keeper' }, { wave: 3, boss: true }, { wave: 6, boss: true }, { wave: 9, boss: true }].entries()) {
      reseed(900 + k); t.mode = 'menu'; audio.sounds.length = 0; t.go(from); t.keys.Space = true;
      run(45, 60, () => { if (t.mode !== 'play') return false; t.keys.ArrowLeft = Math.random() < .5; if (t.dive) { t.dive.dragX = (Math.random() - .5) * 60; t.dive.inv = 1; } else t.ship.shield = 1; if (Math.random() < .003) { t.gems = 8; t.firePulse(); } if (Math.random() < .003) t.raiseGuard(); });
      const s = audio.sounds; for (const q of s) if (!(q.from >= 25 && q.from <= 2000 && q.to >= 20 && q.to <= 2000 && q.vol > 0 && q.vol <= .3 && q.len >= .03 && q.len <= 1.3 && q.end <= .002)) strange.push(q);
      let burst = 0, together = 0, a = 0; for (let i = 0; i < s.length; i++) { while (s[i].at - s[a].at > .05) a++; burst = Math.max(burst, i - a + 1); together = Math.max(together, s.filter(q => q.at <= s[i].at && q.at + q.len > s[i].at).length); }
      peak[from ? JSON.stringify(from) : 'Runde 1'] = { burst, together, count: s.length };
    }
    return { strange: strange.slice(0, 5), peak };
  });
  expect(r.strange).toEqual([]);
  for (const [name, p] of Object.entries(r.peak)) { expect(p.count, `${name}: es ist etwas zu hören`).toBeGreaterThan(10); expect(p.burst, `${name}: Töne im selben Moment`).toBeLessThanOrEqual(12); expect(p.together, `${name}: Töne gleichzeitig`).toBeLessThanOrEqual(24); }
});

test('Echter Klang: kein Knacken am Ende, kein Übersteuern', async ({ page }) => {
  await start(page);
  const r = await page.evaluate(async () => {
    const render = async play => { // rechnet mit derselben Tonkette wie im Spiel, nur ohne Lautsprecher
      const ctx = new OfflineAudioContext(1, 44100 * 1.6, 44100); t.ac = null; t.muted = false; window.AudioContext = function () { return ctx; }; t.wakeAudio(); play(); return (await ctx.startRendering()).getChannelData(0);
    };
    const top = (d, a = 0, b = d.length) => { let m = 0; for (let i = a; i < b; i++) m = Math.max(m, Math.abs(d[i])); return m; }, out = [];
    const kinds = [['sawtooth', 140, 25, .9, .25], ['sawtooth', 170, 45, 1.1, .26], ['triangle', 90, 32, .6, .3], ['square', 760, 220, .09, .045], ['square', 820, 260, .07, .03], ['triangle', 440, 1320, .28, .16], ['sine', 700, 160, 1.1, .16], ['square', 520, 50, .28, .09]];
    for (const k of kinds) { const d = await render(() => t.sound(...k)), end = Math.round((k[3] + .01) * 44100); if (d.some(Number.isNaN)) out.push(k + ': ungültig'); if (top(d) < .003) out.push(k + ': unhörbar'); if (top(d, end - 700, end + 700) > .03) out.push(`${k}: bricht hörbar ab (${top(d, end - 700, end + 700).toFixed(3)})`); if (top(d, end + 1500) > .003) out.push(k + ': klingt nach'); }
    const loud = await render(() => { for (let i = 0; i < 12; i++) t.sound(...kinds[i % 3]); }); return { out, loudest: +top(loud).toFixed(2) };
  });
  expect(r.out).toEqual([]); expect(r.loudest, 'zwölf laute Töne zugleich übersteuern').toBeLessThanOrEqual(1);
});
