# Splitterfeld

Arcade-Weltraumspiel für Handy und Browser. Felsen zerlegen, Kristalle sammeln, mit der Druckwelle Kettenreaktionen auslösen. In jedem Level kann das Schiff auf einem markierten Asteroiden landen und dessen Schlucht räumen. Dort gibt es sechs Waffen: Puls, Streuer, Laser, Raketen, Blitz und Abpraller. Am Ende wartet der Wächter: Sein Kern ist erst verwundbar, wenn alle sechs Segmente zerstört sind. Nach je drei Runden wartet ein Endgegner aus einzeln zerstörbaren Segmenten.

## Steuerung

| | Handy | Tastatur |
|---|---|---|
| Steuern | links ziehen | Pfeile oder WASD |
| Feuern | Knopf «Feuer» | Leertaste |
| Druckwelle | Knopf «Zünden» | X |
| Schutzschild (7 s Wirkung, danach 30 s Ladezeit) | Knopf «Schild» | C |
| Landen | über dem Landeplatz loslassen | über dem Landeplatz keinen Schub geben |
| In der Schlucht | ziehen, Feuer läuft von selbst | Pfeile oder WASD in alle Richtungen, Leertaste |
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
