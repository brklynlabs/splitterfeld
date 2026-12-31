// Testset 4: Werft. Fängt: falsche Preise, Käufe ohne Kerne, wirkungslose Stufen, hängende Runden, Ausbau in Übungen.
const { test, expect, open } = require('./hilfe');

test('Kaufen: Preise 1, 2, 3, nie ins Minus, nie über Stufe III, Rückgängig', async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => {
    t.go({ cores: 7 }); t.openYard(); t.yard.at = -1e9; const log = [];
    for (let i = 0; i < 5; i++) { t.buy('guard'); log.push([t.mods.guard, t.cores]); }
    t.buy('drive'); log.push([t.mods.drive, t.cores]); t.buy('guns'); log.push([t.mods.guns, t.cores]);
    document.getElementById('undo').click(); log.push([t.mods.guard, t.cores]); return log;
  })).toEqual([[1, 6], [2, 4], [3, 1], [3, 1], [3, 1], [1, 0], [0, 0], [0, 7]]);
});

test('Ein Finger, der noch vom Feuern kommt, kauft nichts und startet nichts', async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => { t.go({ cores: 7 }); t.openYard(); t.buy('guard'); t.leaveYard(); return [t.mods.guard, t.mode]; })).toEqual([0, 'yard']);
});

test('Nach dem Endgegner öffnet die Werft, danach folgt genau eine neue Runde', async ({ page }) => {
  const errors = await open(page);
  expect(await page.evaluate(() => {
    t.go({ wave: 3, boss: true }); run(1.8); t.endScene(); for (const p of t.boss.parts.slice(1)) p.dead = true;
    t.hitPart(t.boss.parts[0], 999); run(8, 60, () => { t.ship.shield = 1; return t.mode === 'play'; });
    const open = [t.mode, t.cores, t.wave, t.iso]; run(3); const still = [t.mode, t.wave, t.rocks.length];
    t.yard.at = -1e9; t.leaveYard(); const wave = t.wave; run(1); return [open, still, [t.mode, wave, t.wave, t.rocks.length > 0]];
  })).toEqual([['yard', 2, 3, false], ['yard', 3, 0], ['play', 4, 4, true]]);
  expect(errors).toEqual([]);
});

test('Voll ausgebaut entfällt der Halt', async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => {
    t.go({ wave: 3, boss: true, mods: { guard: 3, drive: 3, guns: 3, damper: 3 } }); run(1.8); t.endScene(); for (const p of t.boss.parts.slice(1)) p.dead = true;
    t.hitPart(t.boss.parts[0], 999); run(6, 60, () => { t.ship.shield = 1; return t.wave < 4; }); return [t.mode, t.wave];
  })).toEqual(['play', 4]);
});

test('Kerne: Wächter 2, zwanzig überzählige Kristalle 1, Übungen nichts', async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => {
    const gems = () => { for (let i = 0; i < 8 + 20; i++) t.takeGem(0, 0); return t.cores; }, out = [];
    t.go(); out.push(gems()); t.go({ wave: 3, boss: true, practice: true }); out.push(gems());
    const d = keeper(), kill = () => { for (const s of t.dive.boss.segs) t.hitKeeper(s, 1e4); t.hitKeeper(t.dive.boss, 1e4); };
    t.practice = false; t.cores = 0; kill(); out.push(t.dive.phase, t.cores); keeper(); kill(); out.push(t.cores); return out;
  })).toEqual([1, 0, 'won', 2, 0]);
});

test('Ein neues Spiel beginnt ohne Ausbau, gespeicherte Werte werden geprüft', async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => { t.go({ cores: 'x', mods: { guard: 99, drive: -4, guns: 'böse' } }); const a = [t.cores, { ...t.mods }]; t.mode = 'over'; t.go(); return [a, t.cores, { ...t.mods }]; }))
    .toEqual([[0, { guard: 3, drive: 0, guns: 0, damper: 0 }], 0, { guard: 0, drive: 0, guns: 0, damper: 0 }]);
});

test('Einstieg ab höherem Level: Kerne der übersprungenen Endgegner', async ({ page }) => {
  await open(page, { before: () => localStorage.setItem('splitter-level', '4') });
  expect(await page.evaluate(() => { document.getElementById('cont').click(); const a = [t.mode, t.cores, t.wave]; t.yard.at = -1e9; t.leaveYard(); return [...a, t.mode, t.wave]; })).toEqual(['yard', 6, 10, 'play', 10]);
});

test('Antrieb und Dämpfer: Höchsttempo steigt, Ausrollen wird kürzer, Dämpfer kostet kein Tempo', async ({ page }) => {
  await open(page);
  const fly = mods => page.evaluate(mods => {
    emptySpace(); Object.assign(t.mods, mods); t.rocks = [t.makeRock(0, 1, 1, 0, 0)]; t.ship.shield = 99; t.wave = 1; const v = () => Math.hypot(t.ship.vx, t.ship.vy);
    t.keys.ArrowUp = true; run(4); const top = v(); t.keys.ArrowUp = false; const half = run(3, 60, () => v() > top / 2); return [top, half];
  }, mods);
  const near = async (mods, top, half) => { const [a, b] = await fly(mods); expect(a / top).toBeCloseTo(1, 1); expect(Math.abs(a - top)).toBeLessThan(6); expect(Math.abs(b - half)).toBeLessThan(.05); };
  await near({}, 430, 1.26); await near({ drive: 3 }, 535, 1.26); await near({ damper: 1 }, 430, .63); await near({ damper: 3 }, 430, .25);
  await page.evaluate(() => { t.damperOn = false; }); await near({ damper: 3 }, 430, 1.26);
});

test('Waffen: schneller, Doppellauf, Durchschlag genau eines Felsens', async ({ page }) => {
  await open(page);
  const shoot = guns => page.evaluate(guns => {
    emptySpace(); t.mods.guns = guns; t.rocks = [t.makeRock(0, 1, 1, 0, 0)]; t.ship.shield = 99; let n = 0; const seen = new Set();
    t.keys.Space = true; run(3, 60, () => { for (const s of t.shots) if (!seen.has(s)) { seen.add(s); n++; } }); t.keys.Space = false; return n / 3;
  }, guns);
  const rate = [await shoot(0), await shoot(1), await shoot(2)]; expect(rate[1]).toBeGreaterThan(rate[0] * 1.08); expect(rate[2] / rate[1]).toBeGreaterThan(1.3); expect(rate[2] / rate[1]).toBeLessThan(1.7);
  const hits = guns => page.evaluate(guns => {
    emptySpace(); t.mods.guns = guns; t.ship.shield = 99; const x = t.ship.x, y = t.ship.y, row = [100, 180, 260].map(d => { const k = t.makeRock(0, x + d, y, 0, 0); k.extra = false; return k; }); t.rocks = [...row];
    t.keys.Space = true; run(1 / 60); t.keys.Space = false; t.shots.length = 1; run(.8); return row.filter(k => k.dead).length;
  }, guns);
  expect(await hits(0)).toBe(1); expect(await hits(2)).toBe(1); expect(await hits(3)).toBe(2);
});

test('Schild: Dauer, Ladezeit und Rammen', async ({ page }) => {
  await open(page);
  const cycle = guard => page.evaluate(guard => {
    emptySpace(); t.mods.guard = guard; t.wave = 1; const far = t.makeRock(0, 1, 1, 0, 0), k = t.makeRock(0, t.ship.x + 20, t.ship.y, 0, 0); far.extra = k.extra = false; t.rocks = [far, k];
    t.raiseGuard(); run(.5); const rammed = !!k.dead, lives = t.lives; t.rocks = [far]; const on = .5 + run(20, 60, () => t.guard > 0), load = run(40, 60, () => { t.ship.shield = 9; return t.guardLoad < 1; });
    return [rammed, lives, Math.round(on), Math.round(load)];
  }, guard);
  expect(await cycle(0)).toEqual([false, 3, 7, 30]); expect(await cycle(1)).toEqual([false, 3, 7, 25]); expect(await cycle(2)).toEqual([false, 3, 9, 25]); expect(await cycle(3)).toEqual([true, 3, 9, 20]);
});

test('Tastatur: Ziffern kaufen, Enter fliegt weiter', async ({ page }) => {
  await open(page, { size: [1280, 800], touch: false });
  await page.evaluate(() => { t.go({ cores: 3 }); t.openYard(); t.yard.at = -1e9; });
  await page.keyboard.press('1'); await page.keyboard.press('4'); expect(await page.evaluate(() => [t.mods.guard, t.mods.damper, t.cores])).toEqual([1, 1, 1]);
  await page.keyboard.press('Enter'); expect(await page.evaluate(() => [t.mode, document.getElementById('yard').hidden])).toEqual(['play', true]);
});
