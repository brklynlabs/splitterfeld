# Splitterfeld

Arcade-Weltraumspiel für Handy und Browser. Felsen zerlegen, Kristalle sammeln, mit der Druckwelle Kettenreaktionen auslösen. In jedem Level kann das Schiff auf einem markierten Asteroiden landen und dessen Schlucht räumen. Es gibt vier Schluchten, jede mit eigenem Gelände, eigenen Pflanzen und Gegnern. Dort gibt es sechs Waffen: Puls, Streuer, Laser, Raketen, Blitz und Abpraller. Am Ende wartet der Wächter: Sein Kern ist erst verwundbar, wenn alle sechs Segmente zerstört sind. Nach je drei Runden wartet ein Endgegner aus einzeln zerstörbaren Segmenten.

## Schluchten

| | Gelände | Pflanzen | Gegner |
|---|---|---|---|
| Dornenkluft | zackig, lange Felsinseln, Steinbögen | Agaven, Kakteen, Dornbüsche | Schwärme, Geschütze, Jäger, Bohrer, Minen |
| Pilzgrotte | runde Kammern mit Säulen, dazwischen Engstellen | Leuchtpilze, Hexenringe, Fühlerkorallen | Sporenfalter, Pilzwerfer, Quallen, Blähsporen |
| Frostspalte | lange Geraden mit Knicken, versetzte Eispfeiler | Schneetannen, Eisfarne, Frostblumen | Eisdolche, Frostlinsen, Prismen, Eisbrocken |
| Lianental | Schlangenlinie über einem Bach, Bauminseln | Palmen, Farne, Riesenblätter, Lianen | Wespen, Schnapper, Raupen, Samenkapseln |

Jedes Level führt in eine andere Schlucht, jedes neue Spiel beginnt mit der nächsten. Neue Schluchten kommen in `game.js` in `SITES` und `PLANTS` dazu.

## Werft

Nach jedem Endgegner lassen sich vier Module in je drei Stufen ausbauen. Stufe I kostet 1 Kern, II kostet 2, III kostet 3. Der Ausbau gilt für das laufende Spiel.

| Modul | I | II | III |
|---|---|---|---|
| Schild | lädt in 25 statt 30 s | hält 9 statt 7 s | lädt in 20 s, rammt Felsen |
| Antrieb | Tempo +8 % | +16 % | +24 % |
| Waffen | feuert schneller | Doppellauf | durchschlägt einen Felsen |
| Dämpfer | halbes Tempo nach 0,6 statt 1,3 s ohne Schub | 0,4 s | 0,25 s |

Kerne gibt es für Endgegner (2), den Wächter (2) und je 20 Kristalle bei voller Druckwelle (1). Wer ab einem höheren Level startet, bekommt die Kerne der übersprungenen Endgegner. Der Dämpfer lässt sich in der Werft und in der Pause abschalten. Waffen erhöhen auch die Startstufe in der Schlucht, Antrieb und Dämpfer wirken dort nicht. Preise stehen in `game.js` in `T.yard`, Werte in `MODS`.

## Steuerung

| | Handy | Tastatur |
|---|---|---|
| Steuern | links ziehen | Pfeile oder WASD |
| Feuern | Knopf «Feuer» | Leertaste |
| Druckwelle | Knopf «Zünden» | X |
| Schutzschild (7 s Wirkung, danach 30 s Ladezeit) | Knopf «Schild» | C |
| Landen | über dem Landeplatz loslassen | über dem Landeplatz keinen Schub geben |
| In der Schlucht | ziehen, Feuer läuft von selbst | Pfeile oder WASD in alle Richtungen, Leertaste |
| Werft | Karte antippen, «Weiterfliegen» | 1 bis 4, Enter |
| Pause | Knopf «Pause» | P oder Esc |

Endgegner, Schlucht und Wächter lassen sich im Menü einzeln üben. Übungen zählen nicht für den Rekord.

## Lokal starten

Kein Build, keine Abhängigkeiten. Im Projektordner einen Webserver starten, zum Beispiel:

    python3 -m http.server 8000

Dann `http://localhost:8000` öffnen.

## Aufbau

- `index.html`: Seite und Menü
- `style.css`: Darstellung von Menü und Knöpfen
- `game.js`: Spiel, ganz oben stehen in `T` alle Werte für Tempo, Trefferpunkte und Häufigkeiten
- `fonts/`: Chango und Rubik, beide unter der SIL Open Font License

## Datenschutz und Sicherheit

Das Spiel lädt nichts von fremden Servern und überträgt keine Daten. Rekord, erreichtes Level und Toneinstellung liegen nur im `localStorage` des Browsers. Eine Content Security Policy erlaubt ausschliesslich eigene Dateien.

## Tests

GitHub führt die Tests bei jedem Push aus, in Chromium und in WebKit (Engine von Safari). Lokal:

```
npm install
npx playwright install chromium webkit
npm test
```

| Testset | Prüft | Einzeln starten |
|---|---|---|
| `tests/darstellung.spec.js` | Ränder, Kamera-Aussparung, Home-Balken, Überlappungen, Drehen, Vollbild auf elf Bildschirmgrössen | `npm run test:darstellung` |
| `tests/kollision.spec.js` | Treffer und Beinahe-Treffer, Durchfliegen bei 30 und 60 Bildern pro Sekunde, Felswände, Breite der vier Schluchten, Endgegner | `npm run test:kollision` |
| `tests/ton.spec.js` | Unterbrechungen, Tonsalven, Knacken, Lautstärke, passender Ton je Ereignis | `npm run test:ton` |
| `tests/werft.spec.js` | Preise, Kerne, Wirkung jeder Stufe, Ablauf nach dem Endgegner | `npm run test:werft` |

Die Tests laden das unveränderte Spiel und ergänzen nur im Speicher einen Zugang zu den inneren Werten (`tests/hilfe.js`). Neue Gegner, Waffen oder Töne gehören in das jeweilige Set.
