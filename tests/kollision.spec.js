// Testset 2: Kollisionen im Weltraum, in der Schlucht und mit den Endgegnern
// Fängt: Treffer ohne Berührung, Durchfliegen, doppelt gezählte Treffer, Schüsse durch Gegner, Flug durch Fels, Sprünge.
const { test, expect, open } = require('./hilfe');

// ---------- Weltraum ----------
// Misst von allen Seiten, ab welchem Abstand das Schiff zerstört wird. Summe der Radien = 1
test.describe('Weltraum: Schiff', () => {
  const things = {
    'grosser Felsen': 'k = t.makeRock(2, x, y, 0, 0); t.rocks.push(k)', 'mittlerer Felsen': 'k = t.makeRock(1, x, y, 0, 0); t.rocks.push(k)', 'kleiner Felsen': 'k = t.makeRock(0, x, y, 0, 0); t.rocks.push(k)',
    'Drohne': 't.drones.push(k = { x, y, vx: 0, vy: 0, r: 15, a: 0 })', 'Schütze': 't.gunners.push(k = { x, y, vx: 0, vy: 0, r: 19, a: 0, hp: 3, cool: 9, aim: 0, flash: 0, side: 1 })',
    'gegnerischer Schuss': 't.enemyShots.push(k = { x, y, vx: 0, vy: 0, t: 2, r: 5 })'
  };
  for (const [name, make] of Object.entries(things)) test(`${name} trifft genau bei Berührung, aus jeder Richtung`, async ({ page }) => {
    await open(page);
    const limits = await page.evaluate(make => {
      const put = new Function('x', 'y', 'let k; ' + make + '; return k;');
      const hits = (dist, a, cx, cy) => { emptySpace(); Object.assign(t.ship, { x: cx, y: cy }); const x = (cx + Math.cos(a) * dist + t.W) % t.W, y = (cy + Math.sin(a) * dist + t.H) % t.H, k = put(x, y); const before = t.lives; t.step(1e-6); return [t.lives < before, (k.r || 5) + t.ship.r]; };
      const out = [];
      for (const [cx, cy] of [[t.W / 2, t.H / 2], [3, 3], [t.W - 3, t.H / 2]]) for (let i = 0; i < 16; i++) { // auch über den Bildrand hinweg
        let lo = 0, hi = 140; const a = i / 16 * Math.PI * 2, sum = hits(0, a, cx, cy)[1]; if (!hits(0, a, cx, cy)[0]) return ['trifft nie'];
        for (let n = 0; n < 12; n++) { const m = (lo + hi) / 2; hits(m, a, cx, cy)[0] ? lo = m : hi = m; } out.push(lo / sum);
      }
      return out;
    }, make);
    expect(Math.min(...limits), 'sichtbar überlappend muss treffen').toBeGreaterThan(.6);
    expect(Math.max(...limits), 'ohne Berührung darf nichts passieren').toBeLessThanOrEqual(1.02);
    expect(Math.max(...limits) - Math.min(...limits), 'jede Richtung zählt gleich').toBeLessThan(.03);
  });

  test('Ein Zusammenstoss kostet genau ein Schiff, danach ist das neue Schiff geschützt', async ({ page }) => {
    await open(page);
    expect(await page.evaluate(() => { emptySpace(); for (let i = 0; i < 4; i++) { t.rocks.push(t.makeRock(2, t.ship.x, t.ship.y, 0, 0)); t.enemyShots.push({ x: t.ship.x, y: t.ship.y, vx: 0, vy: 0, t: 9 }); } const n = t.lives; run(1); const a = n - t.lives; run(1); return [a, n - t.lives, t.ship.shield > 0]; })).toEqual([1, 1, true]);
  });
  test('Schild, Schonzeit und geladene Felsen schützen', async ({ page }) => {
    await open(page);
    const lost = await page.evaluate(() => {
      const out = {}, go = (name, prepare) => { emptySpace(); t.guard = 0; t.guardLoad = 1; const k = t.makeRock(2, t.ship.x + 20, t.ship.y, 0, 0); t.rocks.push(k); prepare(k); const n = t.lives; run(.3); out[name] = n - t.lives; };
      go('ungeschützt', () => {}); go('Schild', () => t.raiseGuard()); go('Schonzeit', () => t.ship.shield = 2); go('geladener Felsen', k => k.charged = 5); return out;
    });
    expect(lost).toEqual({ 'ungeschützt': 1, 'Schild': 0, 'Schonzeit': 0, 'geladener Felsen': 0 });
  });
});

for (const fps of [60, 30]) test(`Weltraum: Schüsse treffen jedes Ziel bei ${fps} Bildern pro Sekunde`, async ({ page }) => {
  await open(page);
  const missed = await page.evaluate(fps => {
    const out = [], dt = 1 / fps;
    for (const kind of ['rock0', 'rock1', 'rock2', 'drone', 'gunner']) for (let i = 0; i < 24; i++) {
      emptySpace(); t.ship.shield = 9; const a = i / 24 * Math.PI * 2, dist = 120 + i * 3.1, x = t.ship.x + Math.cos(a) * dist, y = t.ship.y + Math.sin(a) * dist; let hit;
      if (kind.startsWith('rock')) { const k = t.makeRock(+kind[4], x, y, 0, 0); k.extra = false; t.rocks.push(k); hit = () => k.dead; }
      if (kind === 'drone') { const e = { x, y, vx: 0, vy: 0, r: 15, a: 0 }; t.drones.push(e); hit = () => e.dead; }
      if (kind === 'gunner') { const e = { x, y, vx: 0, vy: 0, r: 19, a: 0, hp: 3, cool: 9, aim: 0, flash: 0, side: 1 }; t.gunners.push(e); hit = () => e.hp < 3; }
      t.shots.push({ x: t.ship.x, y: t.ship.y, vx: Math.cos(a) * t.T.shotSpeed, vy: Math.sin(a) * t.T.shotSpeed, t: 1, wait: 0 });
      run(.45, fps); if (!hit()) out.push(kind + ' ' + i);
    }
    return out;
  }, fps);
  expect(missed).toEqual([]);
});

test('Weltraum: Kristalle und Extras lassen sich einsammeln', async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => { emptySpace(); t.gems = 0; t.crystals.push({ x: t.ship.x + 60, y: t.ship.y, vx: 0, vy: 0, t: 9, a: 0 }); t.pickups.push({ x: t.ship.x, y: t.ship.y + 60, vx: 0, vy: 0, t: 8, kind: 'multi' }); run(1); return [t.gems, t.fx.multi > 0]; })).toEqual([1, true]);
});
test('Weltraum: Landen nur ohne Schub', async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => {
    const go = thrust => { emptySpace(); t.makePort(); t.ship.x = t.port.x; t.ship.y = t.port.y; t.ship.shield = 9; t.port.vx = t.port.vy = 0; for (let i = 0; i < 80 && !t.dive; i++) { if (thrust) { t.keys.ArrowUp = true; t.ship.vx = t.ship.vy = 0; } t.step(1 / 60); } t.keys.ArrowUp = false; return !!t.dive; };
    return [go(false), (t.dive = null, go(true))];
  })).toEqual([true, false]);
});

// ---------- Schlucht ----------
test.describe('Schlucht', () => {
  for (const fps of [60, 30]) {
    test(`Kein Geschoss fliegt durch einen Gegner, ${fps} Bilder pro Sekunde`, async ({ page }) => {
      await open(page);
      const missed = await page.evaluate(fps => {
        const out = [], d = canyon(); t.T.canyon.length = -5000; // gerade Strecke ohne Windungen, damit nur das Treffen zählt
        for (const weapon of ['pulse', 'rocket', 'bounce', 'scatter', 'arc']) for (const kind of ['swarm', 'hunter', 'drill', 'turret', 'mine']) for (let i = 0; i < 12; i++) {
          const L = t.view().L, s = d.u - d.cam + 200 + i * 4.3, u = d.cam + s;
          const e = { kind, r: t.T.canyon.foes[kind].r, hp: 50, t: kind === 'swarm' ? (L + 40 - s) / 235 : 3, a: Math.PI, flash: -1, aim: 0, ph: 0, wide: 0, seen: true, id: 'x', i: 0, cool: 99, s, goal: s / L, burst: 0, f: 0, dash: kind === 'drill' ? 400 : 0, side: 1, fuse: 0, u, v: 270 }; // Schwarm und Bohrer kommen entgegen
          Object.assign(d, { foes: [e], bolts: [], shots: [], blasts: [], weapon, power: 1, v: 270, roll: 0, dragX: 0, dragY: 0, phase: 'in', t: 0, swarms: { x: { size: 99, killed: 0 } } });
          t.fireWeapon(); run(.7, fps, () => { Object.assign(d, { v: 270, t: 0, inv: 1, shots: [] }); e.v = 270; e.fuse = 0; return e.hp === 50; });
          if (e.hp === 50) out.push(`${weapon} → ${kind} (${i})`);
        }
        return out;
      }, fps);
      expect(missed).toEqual([]);
    });
    test(`Das Schiff fliegt nie durch Fels, ${fps} Bilder pro Sekunde`, async ({ page }) => {
      await open(page);
      const bad = await page.evaluate(fps => {
        const out = [];
        for (let k = 0; k < 8; k++) { reseed(100 + k); t.go({ practice: 'canyon', site: k % 4 }); let x = 0, y = 0; run(50, fps, i => { const d = t.dive; if (!d || !t.flying() || d.phase === 'boss') return i < 60; d.hull = 3; d.foes = []; d.shots = []; if (i % 25 === 0) { x = (Math.random() - .5) * 90; y = (Math.random() - .5) * 60; } d.dragX = x; d.dragY = y; if (d.phase !== 'in' && [-10, 0, 10].some(q => t.solid(d.u + q, d.v, 6))) out.push(`Flug ${k}, Strecke ${Math.round(d.cam)}`); return out.length < 5; }); }
        return out;
      }, fps);
      expect(bad).toEqual([]);
    });
  }
  test('Gegner und Schüsse treffen nur bei Berührung', async ({ page }) => {
    await open(page);
    const r = await page.evaluate(() => {
      const out = {}, go = (name, put, dist) => { const d = canyon(); d.v = 270; d.dragX = d.dragY = 0; put(d, d.u, 270 + dist); d.phase = 'run'; const hull = d.hull; t.step(1e-6); out[name] = hull - d.hull; };
      const foe = kind => (d, u, v) => d.foes.push({ kind, r: t.T.canyon.foes[kind].r, hp: 9, t: 3, a: 0, flash: -1, aim: 0, ph: 0, wide: 0, seen: true, id: 'x', cool: 9, s: u - d.cam, goal: .3, burst: 0, dash: 1, f: 0, side: 1, u, v, fuse: 0 });
      const shot = (d, u, v) => d.shots.push({ u, v, vu: 0, vv: 0, t: 5, age: 1 });
      for (const kind of ['turret', 'mine']) { const R = t.T.canyon.foes[kind].r; go(kind + ' nah', foe(kind), R + 4); go(kind + ' daneben', foe(kind), R + 24); }
      go('Schuss nah', shot, 10); go('Schuss daneben', shot, 26); return out;
    });
    expect(r).toEqual({ 'turret nah': 1, 'turret daneben': 0, 'mine nah': 1, 'mine daneben': 0, 'Schuss nah': 1, 'Schuss daneben': 0 });
  });
  test('Mehrere Treffer im selben Moment kosten eine Hülle, der Schild gar keine', async ({ page }) => {
    await open(page);
    expect(await page.evaluate(() => {
      const go = shield => { const d = canyon(); t.guard = 0; t.guardLoad = 1; if (shield) t.raiseGuard(); d.dragX = d.dragY = 0; for (let i = 0; i < 6; i++) d.shots.push({ u: d.u, v: d.v, vu: 0, vv: 0, t: 5, age: 1 }); const n = d.hull; run(.2); return n - d.hull; };
      return [go(false), go(true)];
    })).toEqual([1, 0]);
  });
  test('Besiegte Gegner und Schüsse aus zerstörten Quellen bleiben nicht hängen', async ({ page }) => {
    await open(page);
    expect(await page.evaluate(() => { const d = canyon(); t.spawn({ kind: 'swarm' }); t.spawn({ kind: 'hunter' }); run(2.5, 60, () => { d.inv = 1; }); for (const e of [...d.foes]) if (!(e.t < 0)) t.hitFoe(e, 999); run(.05); return d.foes.filter(e => e.hp <= 0).length; })).toBe(0);
  });
  test('Der Laserstrahl endet am Fels, Kugeln ebenso', async ({ page }) => {
    await open(page);
    expect(await page.evaluate(() => {
      const d = canyon(), out = []; d.weapon = 'laser'; t.keys.Space = true; run(12, 60, () => { d.inv = 1; d.v = t.mid(d.u); if (d.beam && d.phase === 'run') for (let u = d.u + 40; u < d.beam.u - 14; u += 6) if (t.solid(u, d.v, -4)) { out.push('Strahl im Fels'); break; } return out.length < 3; });
      d.weapon = 'scatter'; run(6, 60, () => { d.inv = 1; d.v = t.mid(d.u); if (d.bolts.some(b => t.solid(b.u, b.v, -24))) out.push('Kugel im Fels'); return out.length < 3; }); t.keys.Space = false; return out;
    })).toEqual([]);
  });
});

// ---------- Die vier Schluchten ----------
for (const [site, name] of ['Dornenkluft', 'Pilzgrotte', 'Frostspalte', 'Lianental'].entries()) test.describe(name, () => {
  test('Im Schnitt 15 bis 20 % breiter als die alte Schlucht und überall befahrbar', async ({ page }) => {
    await open(page);
    const r = await page.evaluate(site => {
      let sum = 0, n = 0, tight = 1e9;
      for (let k = 0; k < 40; k++) { reseed(k * 97 + 3); t.go({ practice: 'canyon', site }); for (let u = 900; u < t.T.canyon.length; u += 20) { const a = t.wall(u, -1), b = t.wall(u, 1), h = t.isleHalf(u), m = t.isleMid(u); sum += b - a; n++; tight = Math.min(tight, h ? Math.max(m - h - a, b - m - h) : b - a); } }
      return { name: t.SITES[site].name, wide: sum / n / 333.9, tight }; // 333.9: gemessener Mittelwert der alten Schlucht mit denselben Flügen
    }, site);
    expect(r.name).toBe(name); expect(r.wide).toBeGreaterThanOrEqual(1.145); expect(r.wide).toBeLessThanOrEqual(1.205); expect(r.tight).toBeGreaterThan(90);
  });
  test('Kein Gegner springt oder steckt im Fels', async ({ page }) => {
    await open(page);
    const r = await page.evaluate(site => {
      const out = [], kinds = new Set();
      for (let k = 0; k < 4; k++) { reseed(900 + k); t.go({ practice: 'canyon', site }); let old = new Map();
        run(50, 60, i => { const d = t.dive; if (d.phase === 'boss') return false; d.inv = 1; d.hull = 3; d.dragX = Math.max(-6, Math.min(6, t.isleMid(d.u + 60) + (i % 600 < 300 ? -110 : 110) - d.v)); const now = new Map();
          for (const e of d.foes) if (!(e.t < 0) && e.u < d.cam + t.view().L && e.u > d.cam) { kinds.add(e.kind); now.set(e, [e.u - d.cam, e.v]); const o = old.get(e), q = o && Math.hypot(now.get(e)[0] - o[0], e.v - o[1]); if (q > (e.kind === 'snapper' ? 32 : 19)) out.push(`${e.kind} springt ${Math.round(q)}`); if (['jelly', 'prism', 'hunter', 'boulder', 'pod', 'mine'].includes(e.kind) && t.solid(e.u, e.v, -4)) out.push(`${e.kind} im Fels`); }
          old = now; return out.length < 5; }); }
      return { out, kinds: [...kinds].sort() };
    }, site);
    expect(r.out).toEqual([]);
    expect(r.kinds).toEqual([['drill', 'hunter', 'mine', 'swarm', 'turret'], ['jelly', 'puff', 'shroom', 'spore', 'swarm'], ['boulder', 'chunk', 'lens', 'prism', 'swarm'], ['crawler', 'pod', 'snapper', 'swarm']][site]);
  });
});
test('Kein Geschoss fliegt durch die neuen Gegner', async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => {
    const out = []; for (const [site, kinds] of [[1, ['shroom', 'jelly', 'puff']], [2, ['boulder', 'chunk', 'lens']], [3, ['crawler', 'pod']]]) { const d = canyon(site); d.seed = 0;
      for (const weapon of ['pulse', 'rocket', 'bounce', 'scatter', 'arc']) for (const kind of kinds) for (let i = 0; i < 8; i++) {
        const s = d.u - d.cam + 180 + i * 4.3, u = d.cam + s, v = t.mid(u), e = { kind, r: t.T.canyon.foes[kind].r, hp: 50, t: 3, a: Math.PI, flash: -1, aim: 0, ph: 0, id: 'x', i: 0, cool: 99, s, q: 100, vv: 0, f: 0, p: t.view().L + 40 - s, end: v, seed: 1, u, v };
        Object.assign(d, { foes: [e], bolts: [], shots: [], blasts: [], weapon, power: 1, v, roll: 0, dragX: 0, dragY: 0, phase: 'in', t: 0, swarms: { x: { size: 99, killed: 0 } } });
        t.fireWeapon(); run(.7, 30, () => { Object.assign(d, { t: 0, inv: 1, shots: [], v }); e.v = v; e.fuse = 0; return e.hp === 50; }); if (e.hp === 50) out.push(`${weapon} → ${kind} (${i})`);
      } }
    return out;
  })).toEqual([]);
});
test('Prisma: geschlossen unverwundbar, offen nicht, die Druckwelle geht immer durch', async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => { const d = canyon(2); t.spawn({ kind: 'prism' }); const e = d.foes[0], out = []; for (const [gape, force] of [[0, false], [1, false], [0, true]]) { e.gape = gape; const hp = e.hp; t.hitFoe(e, 1, false, force); out.push(hp - e.hp); } return out; })).toEqual([0, 1, 1]);
});
test('Frostlinse: Nur der leuchtende Strahl trifft, die Vorwarnung nicht', async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => { const go = x => { const d = canyon(2); d.phase = 'run'; d.dragX = d.dragY = 0; d.foes = [{ kind: 'lens', r: 20, hp: 5, t: 1, a: 0, flash: -1, aim: 0, beam: 0, cool: 9, side: 1, u: d.u, v: d.v + 150, end: d.v - 150, ...x }]; if (x.off) d.foes[0].u += x.off; const n = d.hull; t.step(1e-6); return n - d.hull; }; return [go({ beam: .5 }), go({ aim: .5 }), go({}), go({ beam: .5, off: 40 })]; })).toEqual([1, 0, 0, 0]);
});
test('Jedes Level führt in eine andere Schlucht, jedes neue Spiel beginnt mit der nächsten', async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => { const level = [1, 4, 7, 10].map(wave => { t.tour = 0; t.go({ wave }); t.mode = 'over'; return t.site; }), first = [0, 0, 0, 0].map(() => { t.go(); t.mode = 'over'; return t.site; }); return [new Set(level).size, new Set(first).size]; });
  expect(r).toEqual([4, 4]);
});

// ---------- Endgegner ----------
test('Wächter: Kern unverwundbar, bis alle sechs Segmente zerstört sind', async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => {
    const d = keeper(), b = d.boss, hp = b.hp, out = []; if (b.segs.length !== 6) out.push('nicht sechs Segmente');
    for (const s of [...b.segs]) { t.hitKeeper(b, 50); if (b.hp !== hp) out.push('Kern zu früh getroffen'); t.hitKeeper(s, 9999); if (s.hp > 0) out.push('Segment überlebt'); }
    t.hitKeeper(b, 50); if (b.hp !== hp - 50) out.push('offener Kern nicht verwundbar'); return out;
  });
  expect(r).toEqual([]);
});
for (const wave of [3, 6, 9]) test(`Endgegner ${wave / 3}: Kern unverwundbar, bis alle Segmente zerstört sind`, async ({ page }) => {
  await open(page);
  expect(await page.evaluate(wave => {
    t.go({ wave, boss: true, practice: true }); run(1.8); t.endScene(); const core = t.boss.parts.find(p => p.type === 'core'), hp = core.hp, out = [];
    for (const p of t.boss.parts) if (p !== core) { t.hitPart(core, 5); if (core.hp !== hp) out.push('Kern zu früh getroffen'); t.hitPart(p, 999); if (!p.dead) out.push('Segment überlebt'); }
    t.hitPart(core, 5); if (core.hp !== hp - 5) out.push('offener Kern nicht verwundbar'); return out;
  }, wave)).toEqual([]);
});
test('Kein Endgegner springt', async ({ page }) => {
  await open(page);
  const jumps = await page.evaluate(() => {
    const out = {}; let d = keeper(), b = d.boss, old = null, max = 0;
    run(45, 60, i => { d.inv = 1; d.hull = 3; if (i === 300) for (const s of b.segs) t.hitKeeper(s, 9999); if (i === 900) b.hp = b.max * .49; if (!t.dive?.boss) return false; if (old) max = Math.max(max, Math.hypot(b.s - old[0], b.v - old[1])); old = [b.s, b.v]; });
    out['Wächter'] = max;
    for (const wave of [3, 6, 9]) {
      t.go({ wave, boss: true, practice: true }); run(1.8); t.endScene(); run(.3); old = new Map(); max = 0;
      run(25, 60, i => { t.ship.shield = 9; if (!t.boss) return false; if (i && i % 170 === 0) { const p = t.boss.parts.filter(p => !p.dead && p.type !== 'core')[1]; if (p) t.hitPart(p, 999); } for (const p of t.boss.parts) if (!p.dead) { const o = old.get(p); if (o) max = Math.max(max, Math.hypot(p.x - o[0], p.y - o[1])); old.set(p, [p.x, p.y]); } });
      out['Endgegner ' + wave / 3] = max;
    }
    return out;
  });
  for (const [name, d] of Object.entries(jumps)) expect(d, `${name}: grösster Schritt in einem Bild`).toBeLessThan(name === 'Wächter' ? 16 : 9);
});

test('Zufallsflug durch alle Bereiche: keine Fehler, keine ungültigen Werte', async ({ page }) => {
  const errors = await open(page);
  const bad = await page.evaluate(() => {
    const out = [], check = (o, name, depth = 0) => { if (!o || depth > 3) return; for (const k in o) { const v = o[k]; if (typeof v === 'number' && Number.isNaN(v)) out.push(name + '.' + k); else if (v && typeof v === 'object' && !(v instanceof Set)) check(v, name + '.' + k, depth + 1); } };
    for (let k = 0; k < 16; k++) { reseed(500 + k); t.go([undefined, { practice: 'canyon', site: k >> 2 }, { practice: 'keeper', site: k >> 2 }, { wave: 3, boss: true }][k % 4]);
      run(40, k % 2 ? 30 : 60, i => { if (t.mode !== 'play') return false; for (const c of ['ArrowUp', 'ArrowLeft', 'ArrowRight', 'Space']) if (Math.random() < .04) t.keys[c] = !t.keys[c]; if (Math.random() < .005) { t.gems = 8; t.firePulse(); } if (Math.random() < .005) t.raiseGuard(); if (t.dive) { t.dive.dragX = (Math.random() - .5) * 50; if (Math.random() < .7) t.dive.inv = 1; } else if (Math.random() < .8) t.ship.shield = 1; if (i % 60 === 0) { check(t.ship, 'Schiff'); check(t.dive, 'Schlucht'); check(t.boss, 'Endgegner'); t.draw(); } return out.length < 5; }); t.mode = 'menu'; }
    return out;
  });
  expect(bad).toEqual([]); expect(errors).toEqual([]);
});
