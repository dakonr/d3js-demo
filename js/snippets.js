window.D3Demo = window.D3Demo || {};

D3Demo.snippets = {
  bar: `const data = await d3.csv("bevoelkerung.csv", d3.autoType);

const x = d3.scaleBand()
  .domain(data.map(d => d.land))
  .range([0, width]).padding(0.2);

const y = d3.scaleLinear()
  .domain([0, d3.max(data, d => d.einwohner_mio)])
  .range([height, 0]);

svg.selectAll("rect")
  .data(data)
  .join("rect")
    .attr("x", d => x(d.land))
    .attr("y", d => y(d.einwohner_mio))
    .attr("width", x.bandwidth())
    .attr("height", d => y(0) - y(d.einwohner_mio));`,

  line: `const data = await d3.csv("temperatur-berlin.csv", d3.autoType);

const x = d3.scalePoint()
  .domain(data.map(d => d.monat))
  .range([0, width]);

const y = d3.scaleLinear()
  .domain([d3.min(data, d => d.temp), d3.max(data, d => d.temp)])
  .range([height, 0]);

const line = d3.line()
  .x(d => x(d.monat))
  .y(d => y(d.temp))
  .curve(d3.curveMonotoneX);

svg.append("path")
  .datum(data)
  .attr("d", line);`,

  scatter: `const data = await d3.csv("laender-scatter.csv", d3.autoType);

const x = d3.scaleLinear()
  .domain([0, d3.max(data, d => d.bip_pro_kopf)]).range([0, width]);
const y = d3.scaleLinear()
  .domain([50, 88]).range([height, 0]);

// Fläche proportional zur Bevölkerung -> scaleSqrt
const r = d3.scaleSqrt()
  .domain([0, d3.max(data, d => d.bevoelkerung_mio)])
  .range([0, 42]);   // 0 -> 0: Fläche ~ Wert

svg.selectAll("circle")
  .data(data)
  .join("circle")
    .attr("cx", d => x(d.bip_pro_kopf))
    .attr("cy", d => y(d.lebenserwartung))
    .attr("r",  d => r(d.bevoelkerung_mio));`,

  donut: `const data = await d3.csv("energiemix.csv", d3.autoType);

// Werte -> Winkel
const pie = d3.pie().value(d => d.anteil);

// Winkel -> Segment-Pfad (innerRadius > 0 = Donut)
const arc = d3.arc()
  .innerRadius(radius * 0.55)
  .outerRadius(radius);

svg.selectAll("path")
  .data(pie(data))
  .join("path")
    .attr("d", arc)
    .attr("fill", d => color(d.data.quelle));`,

  renderTransitionBars: `// Gleiche Selektion, neue Daten -> D3 gleicht ab
svg.selectAll("rect")
  .data(data, d => d.key)   // Key bindet Datum an Element
  .join(
    enter => enter.append("rect")
      .attr("y", y(0)).attr("height", 0)
      .call(e => e.transition(t)        // NEU: wächst herein
        .attr("y", d => y(d.value))
        .attr("height", d => y(0) - y(d.value))),

    update => update.call(u => u.transition(t)  // BLEIBT: gleitet
      .attr("x", d => x(d.key))
      .attr("y", d => y(d.value))
      .attr("height", d => y(0) - y(d.value))),

    exit => exit.call(e => e.transition(t)      // WEG: schrumpft
      .attr("height", 0).remove())
  );`,

  interactive: `// 2000 Punkte in einer Gruppe <g>
const g = svg.append("g");
g.selectAll("circle").data(points).join("circle")
  .attr("cx", d => d.x).attr("cy", d => d.y).attr("r", 3);

// Zoom-Verhalten schreibt eine Transform auf die Gruppe
const zoom = d3.zoom()
  .scaleExtent([0.5, 20])
  .on("zoom", (event) => {
    g.attr("transform", event.transform);
  });

svg.call(zoom);   // Maus/Trackpad/Touch`,

  map: `const geo = await d3.json("germany-states.geojson");

// Projektion: Länge/Breite -> Pixel, auf Fläche eingepasst
const projection = d3.geoMercator().fitSize([width, height], geo);
const path = d3.geoPath().projection(projection);

// Choropleth: normalisierter Wert (Einwohner je km²), nicht absolut
const color = d3.scaleSequentialLog(d3.interpolateRgb("#D7F3EC", "#006847"))
  .domain(d3.extent(Object.values(dichte)));

svg.selectAll("path")
  .data(geo.features)
  .join("path")
    .attr("d", path)
    .attr("fill", d => color(dichte[d.properties.name]));`,

  arc: `const { nodes, links } = await d3.json("arc-network.json");

// Alle Knoten auf einer waagerechten Achse
const x = d3.scalePoint()
  .domain(nodes.map(d => d.id))
  .range([0, width]);

// Jede Verbindung = Halbkreis über der Linie
svg.selectAll("path")
  .data(links)
  .join("path")
    .attr("d", d => {
      const x1 = x(d.source), x2 = x(d.target);
      const r = Math.abs(x2 - x1) / 2;
      return \`M\${x1},\${baseY} A\${r},\${r} 0 0,1 \${x2},\${baseY}\`;
    });

svg.selectAll("circle").data(nodes).join("circle")
  .attr("cx", d => x(d.id)).attr("cy", baseY).attr("r", 6);`,

  force: `const { nodes, links } = await d3.json("force-graph.json");

// "Disjoint": Abstoßung treibt unverbundene Cluster auseinander
// -> forceX/forceY ziehen jeden Knoten sanft zur Mitte zurück.
const sim = d3.forceSimulation(nodes)
  .force("link", d3.forceLink(links).id(d => d.id).distance(45))
  .force("charge", d3.forceManyBody().strength(-180))
  .force("x", d3.forceX(width / 2).strength(0.06))
  .force("y", d3.forceY(height / 2).strength(0.06));

sim.on("tick", () => {        // bei jedem Simulationsschritt
  link.attr("x1", d => d.source.x).attr("y1", d => d.source.y)
      .attr("x2", d => d.target.x).attr("y2", d => d.target.y);
  node.attr("cx", d => d.x).attr("cy", d => d.y);
});`,

  sankey: `const graph = await d3.json("sankey-energie.json");

// Plugin d3-sankey berechnet Knoten-Boxen und Band-Breiten
const sankey = d3.sankey()
  .nodeWidth(16).nodePadding(14)
  .extent([[0, 0], [width, height]]);

const { nodes, links } = sankey(graph);

svg.append("g").selectAll("path")   // Flüsse
  .data(links).join("path")
    .attr("d", d3.sankeyLinkHorizontal())
    .attr("stroke-width", d => Math.max(1, d.width));

svg.append("g").selectAll("rect")   // Knoten
  .data(nodes).join("rect")
    .attr("x", d => d.x0).attr("y", d => d.y0)
    .attr("width", d => d.x1 - d.x0)
    .attr("height", d => d.y1 - d.y0);`,

  horizon: `// Idee: Amplitude in farbige Bänder "falten" -> spart Höhe
const bands = 4;

series.forEach((s, row) => {
  for (let b = 0; b < bands; b++) {
    const y = d3.scaleLinear()
      .domain([b / bands, (b + 1) / bands])
      .range([rowHeight, 0]);

    const area = d3.area()
      .x((d, i) => x(i))
      .y0(rowHeight)
      .y1(d => y(Math.min((b + 1) / bands, d)))
      .curve(d3.curveBasis);

    g.select(\`path.band-\${b}\`).datum(s.values).attr("d", area);
  }
});

// d3.interval treibt den Echtzeit-Strom an
d3.interval(step, 120);`,

  pulsar: `const rows = (await d3.text("pulsar.csv"))
  .trim().split("\\n").map(l => l.split(",").map(Number));

const x = d3.scaleLinear().domain([0, rows[0].length - 1])
  .range([0, width]);

// z: Signalwert -> leichte Auslenkung nach oben (Überlappung)
const z = d3.scaleLinear()
  .domain(d3.extent(rows.flat())).range([0, -overlap * step]);

const area = d3.area().x((d, i) => x(i))
  .y0(0).y1(d => z(d)).curve(d3.curveBasis);

// Jede Zeile leicht nach unten versetzt stapeln
svg.selectAll("g").data(rows).join("g")
  .attr("transform", (d, i) => \`translate(0,\${i * step})\`)
  .append("path")
    .attr("fill", "#fff")   // verdeckt Linien darunter -> 3D
    .attr("stroke", "#000")
    .attr("d", area);`,
};
