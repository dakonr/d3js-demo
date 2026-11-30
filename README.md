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
js/main.js              reveal.js-Init + Lazy-Rendering der Charts
data/                   lokale Beispieldaten (CSV/JSON/GeoJSON)
vendor/                 reveal.js, d3 v7, d3-sankey, topojson (offline)
```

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
