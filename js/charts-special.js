/* =========================================================
   charts-special.js – Besondere Darstellungsformen
   Karte · Arc · Disjoint Force · Sankey · Horizon · PSR B1919+21
   ========================================================= */

window.D3Demo = window.D3Demo || {};

(function () {
  "use strict";

  const PATH = "data/";

  function dims(selector, aspect) {
    const el = document.querySelector(selector);
    const w = Math.min(el.clientWidth || 900, 960);
    const h = el.clientHeight || Math.round(w * (aspect || 0.55));
    return { w, h };
  }

  function clear(selector) {
    d3.select(selector).selectAll("*").remove();
  }

  function tooltip() {
    let t = d3.select("#d3-tooltip");
    if (t.empty()) t = d3.select("body").append("div").attr("id", "d3-tooltip");
    return t;
  }

  // Einwohner je Bundesland (Mio) für die Karte
  const EINWOHNER = {
    "Baden-Württemberg": 11.28, Bayern: 13.37, Berlin: 3.76, Brandenburg: 2.57,
    Bremen: 0.68, Hamburg: 1.89, Hessen: 6.39, "Mecklenburg-Vorpommern": 1.63,
    Niedersachsen: 8.14, "Nordrhein-Westfalen": 17.93, "Rheinland-Pfalz": 4.16,
    Saarland: 0.99, Sachsen: 4.09, "Sachsen-Anhalt": 2.17,
    "Schleswig-Holstein": 2.95, Thüringen: 2.11,
  };

  // Fläche je Bundesland (km², Statistisches Bundesamt, gerundet)
  const FLAECHE_KM2 = {
    "Baden-Württemberg": 35748, Bayern: 70542, Berlin: 891, Brandenburg: 29654,
    Bremen: 420, Hamburg: 755, Hessen: 21116, "Mecklenburg-Vorpommern": 23295,
    Niedersachsen: 47710, "Nordrhein-Westfalen": 34113, "Rheinland-Pfalz": 19858,
    Saarland: 2571, Sachsen: 18450, "Sachsen-Anhalt": 20459,
    "Schleswig-Holstein": 15804, Thüringen: 16202,
  };

  // Choroplethen brauchen normalisierte Werte -> Einwohner je km²
  const DICHTE = Object.fromEntries(
    Object.keys(EINWOHNER).map((k) => [
      k,
      Math.round((EINWOHNER[k] * 1e6) / FLAECHE_KM2[k]),
    ])
  );

  // =======================================================
  // 1) CHOROPLETHEN-KARTE
  // =======================================================
  D3Demo.map = function () {
    const sel = "#chart-map";
    clear(sel);
    const { w, h } = dims(sel, 0.72);

    const svg = d3
      .select(sel)
      .append("svg")
      .attr("viewBox", `0 0 ${w} ${h}`)
      .attr("width", w)
      .attr("height", h);

    d3.json(PATH + "germany-states.geojson").then(function (geo) {
      const projection = d3.geoMercator().fitSize([w - 20, h - 20], geo);
      const path = d3.geoPath().projection(projection);

      // Log-Skala: Dichte reicht von ~70 (MV) bis ~4200 (Berlin)
      const color = d3
        .scaleSequentialLog(
          d3.interpolateRgb(D3Demo.theme.mint, D3Demo.theme.primaryDark)
        )
        .domain(d3.extent(Object.values(DICHTE)));

      svg
        .append("g")
        .attr("transform", "translate(10,10)")
        .selectAll("path")
        .data(geo.features)
        .join("path")
        .attr("d", path)
        .attr("fill", (d) => color(DICHTE[d.properties.name]))
        .attr("stroke", "#ffffff")
        .attr("stroke-width", 0.8)
        .attr("opacity", 0)
        .on("mousemove", function (event, d) {
          d3.select(this).attr("stroke", D3Demo.theme.ink).attr("stroke-width", 2);
          tooltip()
            .style("opacity", 1)
            .style("left", event.clientX + 14 + "px")
            .style("top", event.clientY - 10 + "px")
            .html(
              `<strong>${d.properties.name}</strong><br>` +
                `${DICHTE[d.properties.name].toLocaleString("de-DE")} Einw./km² · ${EINWOHNER[d.properties.name]} Mio. Einwohner`
            );
        })
        .on("mouseleave", function () {
          d3.select(this).attr("stroke", "#ffffff").attr("stroke-width", 0.8);
          tooltip().style("opacity", 0);
        })
        .transition()
        .duration(700)
        .delay((d, i) => i * 40)
        .attr("opacity", 1);
    });
  };

  // =======================================================
  // 2) ARC-DIAGRAMM
  // =======================================================
  D3Demo.arc = function () {
    const sel = "#chart-arc";
    clear(sel);
    const { w, h } = dims(sel, 0.6);
    const margin = { top: 20, right: 30, bottom: 120, left: 30 };

    const svg = d3
      .select(sel)
      .append("svg")
      .attr("viewBox", `0 0 ${w} ${h}`)
      .attr("width", w)
      .attr("height", h);

    d3.json(PATH + "arc-network.json").then(function (graph) {
      const nodes = graph.nodes;
      const links = graph.links;
      const baseY = h - margin.bottom;

      const x = d3
        .scalePoint()
        .domain(nodes.map((d) => d.id))
        .range([margin.left, w - margin.right]);

      const color = d3.scaleOrdinal(D3Demo.theme.categorical);
      const nodeById = new Map(nodes.map((d) => [d.id, d]));

      // Bögen
      const arcG = svg.append("g");
      arcG
        .selectAll("path")
        .data(links)
        .join("path")
        .attr("fill", "none")
        .attr("stroke", (d) => color(nodeById.get(d.source).group))
        .attr("stroke-opacity", 0.45)
        .attr("stroke-width", (d) => Math.sqrt(d.value))
        .attr("d", function (d) {
          const x1 = x(d.source);
          const x2 = x(d.target);
          const r = Math.abs(x2 - x1) / 2;
          const dir = x1 < x2 ? 1 : 0;
          return `M${x1},${baseY} A${r},${r} 0 0,${dir} ${x2},${baseY}`;
        })
        .attr("data-source", (d) => d.source)
        .attr("data-target", (d) => d.target);

      // Knoten
      svg
        .append("g")
        .selectAll("circle")
        .data(nodes)
        .join("circle")
        .attr("cx", (d) => x(d.id))
        .attr("cy", baseY)
        .attr("r", 6)
        .attr("fill", (d) => color(d.group))
        .attr("stroke", "#ffffff")
        .attr("stroke-width", 1.5)
        .style("cursor", "pointer")
        .on("mouseenter", function (event, d) {
          arcG
            .selectAll("path")
            .attr("stroke-opacity", (l) =>
              l.source === d.id || l.target === d.id ? 0.95 : 0.06
            )
            .attr("stroke-width", (l) =>
              l.source === d.id || l.target === d.id
                ? Math.sqrt(l.value) + 1.5
                : Math.sqrt(l.value)
            );
        })
        .on("mouseleave", function () {
          arcG
            .selectAll("path")
            .attr("stroke-opacity", 0.45)
            .attr("stroke-width", (l) => Math.sqrt(l.value));
        });

      // Labels
      svg
        .append("g")
        .selectAll("text")
        .data(nodes)
        .join("text")
        .attr("transform", (d) => `translate(${x(d.id)},${baseY + 14}) rotate(45)`)
        .attr("fill", D3Demo.theme.muted)
        .attr("font-size", "12px")
        .text((d) => d.id);
    });
  };

  // =======================================================
  // 3) DISJOINT FORCE-DIRECTED GRAPH
  // =======================================================
  let forceSim = null;

  D3Demo.force = function () {
    const sel = "#chart-force";
    clear(sel);
    const { w, h } = dims(sel, 0.62);

    const svg = d3
      .select(sel)
      .append("svg")
      .attr("viewBox", `0 0 ${w} ${h}`)
      .attr("width", w)
      .attr("height", h);

    d3.json(PATH + "force-graph.json").then(function (graph) {
      const nodes = graph.nodes.map((d) => Object.assign({}, d));
      const links = graph.links.map((d) => Object.assign({}, d));
      const color = d3.scaleOrdinal(D3Demo.theme.categorical);

      const link = svg
        .append("g")
        .attr("stroke", "#9aa0a6")
        .attr("stroke-opacity", 0.6)
        .selectAll("line")
        .data(links)
        .join("line")
        .attr("stroke-width", 1.5);

      const node = svg
        .append("g")
        .selectAll("circle")
        .data(nodes)
        .join("circle")
        .attr("r", 9)
        .attr("fill", (d) => color(d.group))
        .attr("stroke", "#ffffff")
        .attr("stroke-width", 1.5)
        .style("cursor", "grab")
        .call(drag());

      node.append("title").text((d) => d.id);

      const label = svg
        .append("g")
        .selectAll("text")
        .data(nodes)
        .join("text")
        .attr("fill", D3Demo.theme.ink)
        .attr("font-size", "10px")
        .attr("text-anchor", "middle")
        .attr("dy", "0.32em")
        .attr("pointer-events", "none")
        .text((d) => d.id);

      // Disjoint: forceX/forceY halten unverbundene Cluster im Bild
      forceSim = d3
        .forceSimulation(nodes)
        .force(
          "link",
          d3.forceLink(links).id((d) => d.id).distance(45).strength(0.8)
        )
        .force("charge", d3.forceManyBody().strength(-180))
        .force("x", d3.forceX(w / 2).strength(0.06))
        .force("y", d3.forceY(h / 2).strength(0.06))
        .force("collide", d3.forceCollide(16))
        .on("tick", ticked);

      function ticked() {
        link
          .attr("x1", (d) => d.source.x)
          .attr("y1", (d) => d.source.y)
          .attr("x2", (d) => d.target.x)
          .attr("y2", (d) => d.target.y);
        node.attr("cx", (d) => d.x).attr("cy", (d) => d.y);
        label.attr("x", (d) => d.x).attr("y", (d) => d.y);
      }

      function drag() {
        function dragstarted(event, d) {
          if (!event.active) forceSim.alphaTarget(0.3).restart();
          d.fx = d.x;
          d.fy = d.y;
        }
        function dragged(event, d) {
          d.fx = event.x;
          d.fy = event.y;
        }
        function dragended(event, d) {
          if (!event.active) forceSim.alphaTarget(0);
          d.fx = null;
          d.fy = null;
        }
        return d3
          .drag()
          .on("start", dragstarted)
          .on("drag", dragged)
          .on("end", dragended);
      }
    });
  };

  D3Demo.forceReheat = function () {
    if (forceSim) forceSim.alpha(0.9).restart();
  };

  // =======================================================
  // 4) SANKEY-DIAGRAMM
  // =======================================================
  D3Demo.sankey = function () {
    const sel = "#chart-sankey";
    clear(sel);
    const { w, h } = dims(sel, 0.6);

    const svg = d3
      .select(sel)
      .append("svg")
      .attr("viewBox", `0 0 ${w} ${h}`)
      .attr("width", w)
      .attr("height", h);

    d3.json(PATH + "sankey-energie.json").then(function (raw) {
      // Namen -> Indizes
      const nodeNames = raw.nodes.map((d) => d.name);
      const index = new Map(nodeNames.map((n, i) => [n, i]));
      const graph = {
        nodes: raw.nodes.map((d) => ({ name: d.name })),
        links: raw.links.map((l) => ({
          source: index.get(l.source),
          target: index.get(l.target),
          value: l.value,
        })),
      };

      const sankey = d3
        .sankey()
        .nodeWidth(16)
        .nodePadding(14)
        .extent([
          [10, 10],
          [w - 10, h - 20],
        ]);

      const { nodes, links } = sankey(graph);
      const color = d3.scaleOrdinal(D3Demo.theme.categorical);

      // Links
      svg
        .append("g")
        .attr("fill", "none")
        .selectAll("path")
        .data(links)
        .join("path")
        .attr("d", d3.sankeyLinkHorizontal())
        .attr("stroke", (d) => color(d.source.name))
        .attr("stroke-opacity", 0.4)
        .attr("stroke-width", (d) => Math.max(1, d.width))
        .on("mousemove", function (event, d) {
          d3.select(this).attr("stroke-opacity", 0.7);
          tooltip()
            .style("opacity", 1)
            .style("left", event.clientX + 14 + "px")
            .style("top", event.clientY - 10 + "px")
            .html(`<strong>${d.source.name} → ${d.target.name}</strong><br>${d.value}`);
        })
        .on("mouseleave", function () {
          d3.select(this).attr("stroke-opacity", 0.4);
          tooltip().style("opacity", 0);
        });

      // Knoten
      svg
        .append("g")
        .selectAll("rect")
        .data(nodes)
        .join("rect")
        .attr("x", (d) => d.x0)
        .attr("y", (d) => d.y0)
        .attr("height", (d) => Math.max(1, d.y1 - d.y0))
        .attr("width", (d) => d.x1 - d.x0)
        .attr("fill", (d) => color(d.name))
        .attr("stroke", "#ffffff");

      // Labels
      svg
        .append("g")
        .selectAll("text")
        .data(nodes)
        .join("text")
        .attr("x", (d) => (d.x0 < w / 2 ? d.x1 + 6 : d.x0 - 6))
        .attr("y", (d) => (d.y0 + d.y1) / 2)
        .attr("dy", "0.35em")
        .attr("text-anchor", (d) => (d.x0 < w / 2 ? "start" : "end"))
        .attr("fill", D3Demo.theme.ink)
        .attr("font-size", "12px")
        .text((d) => d.name);
    });
  };

  // =======================================================
  // 5) REALTIME HORIZON-DIAGRAMM
  // =======================================================
  const horizonState = { timer: null, running: false, series: null, svg: null, dims: null };
  const HORIZON_BANDS = 4;
  const HORIZON_N = 160; // sichtbare Datenpunkte pro Reihe
  const HORIZON_ROWS = 6;

  function horizonStep() {
    horizonState.series.forEach((s) => {
      // Random-Walk, auf [0,1] gehalten
      s.last = Math.max(
        0,
        Math.min(1, s.last + (Math.random() - 0.5) * 0.25)
      );
      s.values.push(s.last);
      if (s.values.length > HORIZON_N) s.values.shift();
    });
    drawHorizon();
  }

  function drawHorizon() {
    const { svg, dims: D, series } = horizonState;
    const rowH = (D.h - 10) / HORIZON_ROWS;
    const x = d3
      .scaleLinear()
      .domain([0, HORIZON_N - 1])
      .range([60, D.w - 10]);

    series.forEach((s, rowIdx) => {
      const g = svg.select(`#hrow-${rowIdx}`);
      const bandColor = d3.scaleSequential(
        [0, HORIZON_BANDS],
        s.palette
      );

      // y pro Band: Wert wird in Bänder "gefaltet"
      for (let b = 0; b < HORIZON_BANDS; b++) {
        const y = d3
          .scaleLinear()
          .domain([b / HORIZON_BANDS, (b + 1) / HORIZON_BANDS])
          .range([rowH - 2, 2]);

        const area = d3
          .area()
          .x((d, i) => x(i))
          .y0(rowH - 2)
          .y1((d) => {
            const v = Math.max(b / HORIZON_BANDS, Math.min((b + 1) / HORIZON_BANDS, d));
            return y(v);
          })
          .curve(d3.curveBasis);

        g.select(`path.band-${b}`).datum(s.values).attr("d", area);
      }
    });
  }

  D3Demo.horizon = function () {
    const sel = "#chart-horizon";
    clear(sel);
    const D = dims(sel, 0.55);
    const svg = d3
      .select(sel)
      .append("svg")
      .attr("viewBox", `0 0 ${D.w} ${D.h}`)
      .attr("width", D.w)
      .attr("height", D.h);

    horizonState.svg = svg;
    horizonState.dims = D;

    const palettes = [
      ["#e3f2fd", "#1565c0"],
      ["#fff3e0", "#e65100"],
      ["#e8f5e9", "#1b5e20"],
      ["#fce4ec", "#880e4f"],
      ["#ede7f6", "#4527a0"],
      ["#e0f7fa", "#006064"],
    ];
    const labels = ["Sensor A", "Sensor B", "Sensor C", "Sensor D", "Sensor E", "Sensor F"];
    const rowH = (D.h - 10) / HORIZON_ROWS;

    horizonState.series = d3.range(HORIZON_ROWS).map((r) => ({
      last: Math.random(),
      values: d3.range(HORIZON_N).map(() => Math.random() * 0.3 + 0.2),
      palette: palettes[r],
    }));

    // Reihen-Gruppen + Band-Pfade vorbereiten
    horizonState.series.forEach((s, r) => {
      const g = svg
        .append("g")
        .attr("id", `hrow-${r}`)
        .attr("transform", `translate(0,${5 + r * rowH})`);

      // Clip pro Reihe
      const clipId = `hclip-${r}`;
      svg
        .append("clipPath")
        .attr("id", clipId)
        .append("rect")
        .attr("x", 60)
        .attr("y", 0)
        .attr("width", D.w - 70)
        .attr("height", rowH - 1);

      g.attr("clip-path", `url(#${clipId})`);

      const bandColor = d3.scaleLinear().domain([0, HORIZON_BANDS - 1]).range(s.palette);
      for (let b = 0; b < HORIZON_BANDS; b++) {
        g.append("path")
          .attr("class", `band-${b}`)
          .attr("fill", d3.interpolateRgb(s.palette[0], s.palette[1])(b / (HORIZON_BANDS - 1)))
          .attr("fill-opacity", 0.9);
      }

      svg
        .append("text")
        .attr("x", 8)
        .attr("y", 5 + r * rowH + rowH / 2)
        .attr("dy", "0.32em")
        .attr("fill", D3Demo.theme.muted)
        .attr("font-size", "11px")
        .text(labels[r]);
    });

    drawHorizon();
    // Beim ersten Aufruf nicht automatisch starten
    horizonState.running = false;
  };

  D3Demo.horizonToggle = function () {
    if (horizonState.running) {
      if (horizonState.timer) horizonState.timer.stop();
      horizonState.running = false;
    } else {
      horizonState.timer = d3.interval(horizonStep, 120);
      horizonState.running = true;
    }
  };

  D3Demo.horizonStop = function () {
    if (horizonState.timer) horizonState.timer.stop();
    horizonState.running = false;
  };

  // =======================================================
  // 6) PSR B1919+21 (Ridgeline / "Joy Division")
  // =======================================================
  D3Demo.pulsar = function () {
    const sel = "#chart-pulsar";
    clear(sel);
    const { w, h } = dims(sel, 0.78);
    const margin = { top: 20, right: 20, bottom: 20, left: 20 };

    const svg = d3
      .select(sel)
      .append("svg")
      .attr("viewBox", `0 0 ${w} ${h}`)
      .attr("width", w)
      .attr("height", h)
      .style("background", "#ffffff");

    d3.text(PATH + "pulsar.csv").then(function (text) {
      // Jede Zeile = ein Puls, Spalten = Messpunkte
      const rows = text
        .trim()
        .split("\n")
        .map((line) => line.split(",").map(Number));

      const n = rows.length; // ~80
      const m = rows[0].length; // ~300
      const overlap = 14; // wie stark Zeilen überlappen

      const x = d3
        .scaleLinear()
        .domain([0, m - 1])
        .range([margin.left, w - margin.right]);

      const step = (h - margin.top - margin.bottom) / n;

      const allVals = rows.flat();
      const z = d3
        .scaleLinear()
        .domain([d3.min(allVals), d3.max(allVals)])
        .range([0, -overlap * step]);

      const area = d3
        .area()
        .x((d, i) => x(i))
        .y0(0)
        .y1((d) => z(d))
        .curve(d3.curveBasis);

      const lineGen = d3
        .line()
        .x((d, i) => x(i))
        .y((d) => z(d))
        .curve(d3.curveBasis);

      const g = svg
        .append("g")
        .selectAll("g")
        .data(rows)
        .join("g")
        .attr("transform", (d, i) => `translate(0,${margin.top + (i + 1) * step})`);

      // weiße Fläche verdeckt untenliegende Linien -> 3D-Effekt
      g.append("path")
        .attr("fill", "#ffffff")
        .attr("d", area)
        .attr("opacity", 0)
        .transition()
        .duration(600)
        .delay((d, i) => i * 15)
        .attr("opacity", 1);

      g.append("path")
        .attr("fill", "none")
        .attr("stroke", "#000000")
        .attr("stroke-width", 0.9)
        .attr("d", lineGen)
        .attr("opacity", 0)
        .transition()
        .duration(600)
        .delay((d, i) => i * 15)
        .attr("opacity", 1);
    });
  };
})();
