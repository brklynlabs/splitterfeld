// Testset 1: Darstellung im Vollbild, vor allem an den Rändern
// Fängt: Streifen am Rand, verzerrtes Bild, Text oder Knöpfe unter Kamera und Home-Balken, Überlappungen, Fehler nach Drehen.
const { test, expect, open, insets } = require('./hilfe');

const devices = {
  'iPhone SE hoch': { size: [375, 667] },
  'iPhone 15 Pro hoch': { size: [393, 852], inset: { t: 59, b: 34 } },
  'iPhone 15 Pro quer': { size: [852, 393], inset: { l: 59, r: 59, b: 21 } },
  'iPhone Pro Max hoch': { size: [440, 956], inset: { t: 62, b: 34 } },
  'iPhone Pro Max quer': { size: [956, 440], inset: { l: 62, r: 62, b: 21 } },
  'kleines Handy hoch': { size: [320, 568] },
  'kleines Handy quer': { size: [568, 320] },
  'Android hoch': { size: [360, 800], inset: { t: 24 } },
  'iPad hoch': { size: [820, 1180], inset: { t: 24, b: 20 } },
  'Computer': { size: [1440, 900], touch: false },
  'breiter Monitor': { size: [2560, 1080], touch: false }
};
const scenes = ['Menü', 'Weltraum', 'Weltraum mit allen Extras', 'Auftritt des Endgegners', 'Endgegner', 'Schlucht', 'Pilzgrotte', 'Frostspalte', 'Lianental', 'Wächter', 'Werft', 'Pause', 'Pause mit Ausbau', 'Spielende'];

// Zeichnet ein Bild und liefert alles, was am Rand schiefgehen kann, als lesbare Liste
async function problems(page) {
  return page.evaluate(() => {
    const found = [], w = innerWidth, h = innerHeight, cv = t.cv, s = t.safe, $ = id => document.getElementById(id);
    // 1. Die Spielfläche füllt den Bildschirm genau und wird nicht verzerrt
    for (const [name, e] of [['Spielfläche', cv], ['Bühne', $('stage')]]) { const r = e.getBoundingClientRect(); if (Math.abs(r.left) > .5 || Math.abs(r.top) > .5 || Math.abs(r.right - w) > .5 || Math.abs(r.bottom - h) > .5) found.push(`${name} füllt den Bildschirm nicht: ${[r.left, r.top, r.right, r.bottom].map(Math.round)} statt 0,0,${w},${h}`); }
    if (Math.abs(cv.width / cv.clientWidth / (cv.height / cv.clientHeight) - 1) > .01) found.push('Bild verzerrt');
    const scroll = document.scrollingElement; if (scroll.scrollWidth > w || scroll.scrollHeight > h) found.push('Seite lässt sich verschieben');
    // 2. Jeder Randpixel ist bemalt. Vorher wird die Fläche geleert, damit alte Bilder nichts verdecken
    const texts = [], write = t.g.fillText; t.g.setTransform(1, 0, 0, 1, 0, 0); t.g.clearRect(0, 0, cv.width, cv.height);
    t.g.fillText = function (text, x, y) {
      const m = this.getTransform(), k = cv.width / cv.clientWidth, b = this.measureText(text), c = [[x - b.actualBoundingBoxLeft, y - b.actualBoundingBoxAscent], [x + b.actualBoundingBoxRight, y + b.actualBoundingBoxDescent]].map(([a, d]) => [(m.a * a + m.c * d + m.e) / k, (m.b * a + m.d * d + m.f) / k]);
      if (this.globalAlpha > .2) texts.push({ name: `«${text}»`, left: Math.min(c[0][0], c[1][0]), right: Math.max(c[0][0], c[1][0]), top: Math.min(c[0][1], c[1][1]), bottom: Math.max(c[0][1], c[1][1]) });
      return write.apply(this, arguments);
    };
    try { t.hud(); t.draw(); } finally { delete t.g.fillText; }
    for (const [name, x, y, a, b] of [['oben', 0, 0, cv.width, 2], ['unten', 0, cv.height - 2, cv.width, 2], ['links', 0, 0, 2, cv.height], ['rechts', cv.width - 2, 0, 2, cv.height]]) {
      const d = t.g.getImageData(x, y, a, b).data; let holes = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 255) holes++;
      if (holes) found.push(`Rand ${name}: ${holes} Pixel nicht bemalt`);
    }
    if (t.dive && t.flying()) { // in der Schlucht darf der Himmel nirgends durchscheinen, auch nicht wenn das Bild wackelt
      const skies = t.SKIES.map(s => [...s]), shake = t.shake; for (const s of t.SKIES) s.fill('#ff00ff');
      for (const k of [0, 14, 14, 14]) { t.shake = k; t.draw(); for (const [name, x, y, a, b] of [['oben', 0, 0, cv.width, 2], ['unten', 0, cv.height - 2, cv.width, 2], ['links', 0, 0, 2, cv.height], ['rechts', cv.width - 2, 0, 2, cv.height]]) { const d = t.g.getImageData(x, y, a, b).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 30 && d[i + 2] > 30 && d[i + 1] < .25 * Math.min(d[i], d[i + 2])) n++; if (n) { found.push(`Rand ${name}: Himmel scheint durch${k ? ' beim Wackeln' : ''} (${n} Pixel)`); } } }
      t.SKIES.forEach((s, i) => s.splice(0, 9, ...skies[i])); t.shake = shake; t.draw();
    }
    // 3. Alles Lesbare und Bedienbare liegt im sicheren Bereich
    const shown = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden', panel = shown($('yard')) ? $('yard') : $('menu'), menuOpen = shown(panel);
    const box = (name, r) => ({ name, left: r.left, right: r.right, top: r.top, bottom: r.bottom });
    const textBox = (name, e) => { const q = document.createRange(); q.selectNodeContents(e); return box(name, q.getBoundingClientRect()); };
    const hud = [textBox('Punkte', $('score')), ...($('info').textContent ? [textBox('Rundenanzeige', $('info'))] : []), ...['full', 'mute', 'pause'].map($).filter(shown).map(e => box(`Knopf «${e.textContent}»`, e.getBoundingClientRect()))];
    const pads = menuOpen ? [] : ['fire', 'pulse', 'guard'].map($).filter(shown).map(e => box(`Knopf «${e.id}»`, e.getBoundingClientRect()));
    const menu = menuOpen ? [...panel.querySelectorAll(panel.id === 'yard' ? 'h1,p,button' : 'h1,p,span,button')].filter(shown).map(e => e.tagName === 'BUTTON' ? box(`Menü «${e.textContent}»`, e.getBoundingClientRect()) : textBox(`Menütext «${e.textContent.slice(0, 20)}»`, e)) : [];
    const inWorld = /^«(\+|Kette|Landeplatz|Landung|Schub|Druckwelle|Waffe|Hülle rep|Serie)/, drawn = menuOpen ? [] : texts.filter(e => !inWorld.test(e.name)), tall = panel.scrollHeight > panel.clientHeight + 1;
    for (const e of [...hud, ...pads, ...drawn, ...menu]) {
      const out = []; if (e.left < s.l - .5) out.push('links'); if (e.right > w - s.r + .5) out.push('rechts');
      const scrolls = menu.includes(e) && tall; if (e.top < s.t - .5) out.push('oben'); if (!scrolls && e.bottom > h - s.b + .5) out.push('unten'); // ein langes Menü darf unten weiterlaufen, es ist scrollbar
      if (out.length) found.push(`${e.name} ragt ${out.join(' und ')} aus dem sicheren Bereich`);
    }
    // 4. Nichts überdeckt sich
    const round = r => r.name.startsWith('Knopf «') && /fire|pulse|guard/.test(r.name), mid = r => [(r.left + r.right) / 2, (r.top + r.bottom) / 2, (r.right - r.left) / 2];
    const over = (a, b) => round(a) && round(b) ? Math.hypot(mid(a)[0] - mid(b)[0], mid(a)[1] - mid(b)[1]) < mid(a)[2] + mid(b)[2] : a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
    const list = [...hud, ...pads, ...drawn, ...(tall ? menu.slice(0, 1) : menu)];
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (over(list[i], list[j])) found.push(`${list[i].name} überdeckt ${list[j].name}`);
    // 5. Jeder sichtbare Knopf reagiert auf Antippen, nichts liegt unsichtbar darüber
    for (const e of [...$('hud').querySelectorAll('button'), ...(menuOpen ? panel : $('pads')).querySelectorAll('button')].filter(shown)) { const r = e.getBoundingClientRect(), x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2; if (y < h && document.elementFromPoint(x, y) !== e) found.push(`Knopf «${e.textContent}» ist verdeckt und nicht antippbar`); }
    // 6. Das Schiff ist zu sehen und liegt nicht unter den Knöpfen
    if (t.dive && t.flying()) { const [x, y] = t.onScreen(t.dive.u, t.dive.v), a = x * w / t.W, b = y * h / t.H; if (a < s.l || a > w - s.r || b < s.t || b > h - s.b) found.push('Schiff ausserhalb des sicheren Bereichs'); for (const p of pads) if (a > p.left && a < p.right && b > p.top && b < p.bottom) found.push(`Schiff unter ${p.name}`); }
    else if (t.mode === 'play' && !t.respawn && !t.iso && (t.ship.x < 0 || t.ship.x > t.W || t.ship.y < 0 || t.ship.y > t.H)) found.push('Schiff ausserhalb des Bildes');
    return found;
  });
}

for (const [device, setup] of Object.entries(devices)) for (const scene of scenes)
  test(`${device}: ${scene}`, async ({ page }) => {
    const errors = await open(page, setup);
    await page.evaluate(s => scenes[s](), scene);
    expect(await problems(page)).toEqual([]);
    expect(errors).toEqual([]);
  });

for (const scene of ['Menü', 'Weltraum', 'Endgegner', 'Schlucht', 'Wächter'])
  test(`Drehen und Browserleisten: ${scene}`, async ({ page }) => {
    const errors = await open(page, { size: [393, 852], inset: { t: 59, b: 34 } });
    await page.evaluate(s => scenes[s](), scene);
    for (const [size, inset] of [[[852, 393], { l: 59, r: 59, b: 21 }], [[393, 852], { t: 59, b: 34 }], [[393, 700], {}], [[393, 852], { t: 59, b: 34 }]]) {
      const turned = await page.evaluate(() => innerWidth > innerHeight) !== size[0] > size[1];
      await page.setViewportSize({ width: size[0], height: size[1] });
      await page.waitForFunction(([w, h]) => t.cv.clientWidth === w && t.cv.clientHeight === h && Math.abs(t.W / t.H - w / h) < .01, size, { polling: 50 }); // das Spiel muss die neue Grösse selbst bemerken
      await insets(page, inset);
      if (turned && scene !== 'Menü') { expect(await page.evaluate(() => t.mode), 'beim Drehen hält das Spiel an').toBe('pause'); }
      expect(await problems(page), `${size} im Menü`).toEqual([]);
      if (scene !== 'Menü') { await page.evaluate(() => { t.go(); run(.2); if (t.dive) t.dive.inv = 1; }); expect(await problems(page), `${size} im Spiel`).toEqual([]); }
    }
    expect(errors).toEqual([]);
  });

test('Aussparungen ändern sich ohne neue Bildschirmgrösse', async ({ page }) => {
  await open(page, { size: [393, 852] });
  await page.evaluate(() => { for (const [k, v] of [['t', 59], ['b', 34]]) document.documentElement.style.setProperty('--s' + k, v + 'px'); });
  await expect.poll(() => page.evaluate(() => [t.safe.t, t.safe.b])).toEqual([59, 34]);
});

test('Geringere Auflösung bei Ruckeln lässt keinen Rand frei', async ({ page }) => {
  await open(page, { size: [393, 852], inset: { t: 59, b: 34 } });
  for (const quality of [.75, .5]) for (const scene of ['Weltraum', 'Endgegner', 'Schlucht', 'Pilzgrotte', 'Frostspalte', 'Lianental']) {
    await page.evaluate(([s, q]) => { t.mode = 'menu'; scenes[s](); t.quality = q; t.resize(); }, [scene, quality]);
    expect(await problems(page), `${scene} bei ${quality}`).toEqual([]);
  }
});

test('Vollbildknopf schaltet ein und wieder aus', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Vollbild lässt sich nur in Chromium automatisch prüfen');
  const errors = await open(page, { size: [1280, 800], touch: false, frozen: false });
  await expect(page.locator('#full')).toBeVisible();
  await page.click('#full'); await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
  expect(await problems(page)).toEqual([]);
  await page.click('#full'); await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(false);
  expect(await problems(page)).toEqual([]); expect(errors).toEqual([]);
});

test('Ohne Vollbild im Browser (iPhone) gibt es keinen toten Knopf', async ({ page }) => {
  await open(page, { before: () => { delete Element.prototype.requestFullscreen; delete Element.prototype.webkitRequestFullscreen; delete Element.prototype.webkitRequestFullScreen; } });
  await expect(page.locator('#full')).toBeHidden();
});
test('Verweigert der Browser das Vollbild, verschwindet der Knopf ohne Fehler', async ({ page }) => {
  const errors = await open(page, { size: [1280, 800], touch: false, frozen: false, before: () => { Element.prototype.requestFullscreen = () => Promise.reject(new Error('verweigert')); Object.defineProperty(document, 'fullscreenEnabled', { value: true }); } });
  await page.click('#full'); await expect(page.locator('#full')).toBeHidden(); expect(errors).toEqual([]);
});

test('Einstellungen für die randlose App sind vorhanden', async ({ page }) => {
  await open(page);
  expect(await page.getAttribute('meta[name=viewport]', 'content')).toContain('viewport-fit=cover');
  expect(await page.getAttribute('meta[name=apple-mobile-web-app-capable]', 'content')).toBe('yes');
  expect(await page.getAttribute('meta[name=apple-mobile-web-app-status-bar-style]', 'content')).toBe('black-translucent');
  const manifest = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../manifest.json'), 'utf8'));
  expect(manifest.display).toBe('fullscreen'); expect(manifest.background_color).toBe('#06282d');
});

test.describe('Knöpfe geben das Spielfeld frei', () => {
  const dim = page => page.evaluate(() => getComputedStyle(document.getElementById('pads')).opacity);
  for (const [name, setup] of [['hoch', { size: [393, 852], inset: { t: 59, b: 34 } }], ['quer', { size: [852, 393], inset: { l: 59, r: 59, b: 21 } }]]) for (const scene of ['Weltraum', 'Endgegner'])
    test(`${name}, ${scene}: treten zurück, solange das Schiff darunter fliegt`, async ({ page }) => {
      await open(page, setup); await page.evaluate(s => { scenes[s](); t.respawn = 0; }, scene);
      const place = id => page.evaluate(id => { // Schiff auf dem Bildschirm unter den Knopf setzen; ohne Knopf in die linke Hälfte
        const r = id ? document.getElementById(id).getBoundingClientRect() : { left: innerWidth * .3, width: 0, top: innerHeight / 2, height: 0 }, k = t.W / t.cv.clientWidth;
        const x = (r.left + r.width / 2) * k - t.W / 2, y = (r.top + r.height / 2) * k - t.H / 2, m = t.iso ? [Math.SQRT1_2 * 1.2247, .7071 * 1.2247 * .5774] : null;
        t.ship.x = t.W / 2 + (m ? (x / m[0] + y / m[1]) / 2 : x); t.ship.y = t.H / 2 + (m ? (y / m[1] - x / m[0]) / 2 : y); t.hud();
      }, id);
      for (const id of ['fire', 'pulse', 'guard']) { await place(id); await expect.poll(() => dim(page), id).toBe('0.4'); await place(null); await expect.poll(() => dim(page), 'frei').toBe('1'); }
    });
  test('Sichtbar klein, antippbar gross', async ({ page }) => {
    await open(page); await page.evaluate(() => scenes.Weltraum());
    for (const id of ['fire', 'pulse', 'guard']) {
      const [touch, ring] = await page.evaluate(id => { const e = document.getElementById(id); return [e.offsetWidth, parseFloat(getComputedStyle(e, '::after').width)]; }, id);
      expect(touch).toBeGreaterThanOrEqual(70); expect(ring).toBeLessThanOrEqual(touch - 20);
    }
  });
});
