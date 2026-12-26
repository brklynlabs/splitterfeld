# Splitterfeld

Arcade-Weltraumspiel für Handy und Browser. Felsen zerlegen, Kristalle sammeln, mit der Druckwelle Kettenreaktionen auslösen. Nach je drei Runden wartet ein Endgegner aus einzeln zerstörbaren Segmenten.

## Steuerung

| | Handy | Tastatur |
|---|---|---|
| Steuern | links ziehen | Pfeile oder WASD |
| Feuern | Knopf «Feuer» | Leertaste |
| Druckwelle | Knopf «Zünden» | X |
| Schutzschild (7 s Wirkung, danach 20 s Ladezeit) | Knopf «Schild» | C |
| Pause | Knopf «Pause» | P oder Esc |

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
