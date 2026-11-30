# D3.js – Präsentation Datenvisualisierung

Browserbasierte Präsentation (reveal.js) mit **live gerenderten D3-Visualisierungen**.
Läuft **komplett offline** – alle Bibliotheken und Daten liegen lokal vor.

## Starten

Wegen `fetch()` auf die lokalen Datendateien muss ein kleiner Webserver laufen
(direktes Öffnen der `index.html` per Doppelklick funktioniert wegen CORS nicht).

```bash
# im Projektordner
python3 -m http.server 8777
# dann im Browser öffnen:
#   http://localhost:8777/index.html
```

Alternativen: `npx serve`, VS Code „Live Server“ – irgendein statischer Server genügt.

## Bedienung

- **→ / Leertaste** – nächste Folie
- **←** – zurück
- **ESC** – Folienübersicht
- **S** – Speaker-Notes (zweites Fenster)
- **F** – Vollbild

Jede Diagramm-Folie rendert ihre Visualisierung **beim Betreten** neu (inkl. Animation).
Buttons auf einigen Folien steuern Demos (neue Daten, Sortieren, Start/Stop, Neu anordnen).

## Aufbau

```
index.html              Folienstruktur (reveal.js)
css/presentation.css    eigenes Styling
js/charts-basic.js      Balken · Linie · Scatter · Donut
js/charts-dynamic.js    Transitions/Data-Join · Zoom & Pan
js/charts-special.js    Karte · Arc · Force · Sankey · Horizon · PSR B1919+21
js/snippets.js          gekürzte Code-Beispiele für die Folien
js/code-viewer.js       befüllt die Code-Spalte je Folie
js/main.js              reveal.js-Init + Lazy-Rendering der Charts
export-pdf.js           automatischer PDF-Export (Playwright)
data/                   lokale Beispieldaten (CSV/JSON/GeoJSON)
vendor/                 reveal.js, d3 v7, d3-sankey, topojson (offline)
```

## PDF-Export

Da die Diagramme erst beim Betreten einer Folie gerendert werden, muss der Export
im `print-pdf`-Modus laufen (lädt alle Folien gleichzeitig und rendert alle Charts
vorab). Zwei Wege:

### Variante A: automatisch per Skript (empfohlen)

Erzeugt `d3-praesentation.pdf` headless. Einmalig Playwright + Chromium bereitstellen:

```bash
npx playwright install chromium     # einmalig
node export-pdf.js                  # erzeugt d3-praesentation.pdf
```

Optionen über Umgebungsvariablen:

```bash
OUT=folien.pdf PORT=9000 node export-pdf.js
```

Das Skript startet selbst einen kleinen Webserver, öffnet die Seite mit `?print-pdf`,
wartet bis alle Charts gezeichnet sind und schreibt dann das PDF (1280×720, eine
Folie pro Seite, mit Hintergründen).

### Variante B: manuell im Browser (Chrome/Edge)

1. Server starten: `python3 -m http.server 8777`
2. Im Browser öffnen: `http://localhost:8777/index.html?print-pdf`
   (das `?print-pdf` ist entscheidend – es rendert alle Charts auf einmal)
3. Drucken (⌘P / Strg+P):
   - Ziel: **Als PDF speichern**
   - Layout: **Querformat**
   - Ränder: **Keine**
   - Hintergrundgrafiken: **aktivieren**
4. Speichern.

Nur Chromium-basierte Browser (Chrome, Edge) erzeugen hier zuverlässig das
Folien-Layout. Firefox/Safari geben das Druckbild nicht identisch aus.

Hinweis: Interaktive und animierte Folien (Zoom, Transitions, Horizon) werden im PDF
als **Standbild** eingefroren – für ein statisches Handout genau richtig.

## Datenquellen (Beispieldaten)

- `bevoelkerung.csv` – Einwohner Bundesländer (gerundet, Statistisches Bundesamt)
- `temperatur-berlin.csv` – Monats-Normaltemperaturen Berlin
- `laender-scatter.csv` – BIP/Kopf, Lebenserwartung, Bevölkerung
- `energiemix.csv` – Strommix Deutschland
- `germany-states.geojson` – Bundesländer-Grenzen (deutschlandGeoJSON)
- `arc-network.json`, `force-graph.json`, `sankey-energie.json` – konstruierte Netzwerke/Flüsse
- `pulsar.csv` – reale Radiopulse von PSR B1919+21 (80 × 300 Messwerte)

## Links (brauchen Internet)

- Doku: https://d3js.org/getting-started
- API: https://d3js.org/api
- Beispiele: https://observablehq.com/@d3/gallery
- Quellcode: https://github.com/d3/d3
