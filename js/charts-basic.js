/* =========================================================
   charts-basic.js – Standard-Visualisierungen
   Globale Namespace-Objekte: window.D3Demo
   Jede Funktion rendert in ihren Container (idempotent: leert vorher).
   ========================================================= */

window.D3Demo = window.D3Demo || {};

(function () {
  "use strict";

  const PATH = "data/";

  // ---- gemeinsames Tooltip ----
  function tooltip() {
    let t = d3.select("#d3-tooltip");
    if (t.empty()) {
      t = d3.select("body").append("div").attr("id", "d3-tooltip");
    }
    return t;
  }

  // ---- Container-Maße ermitteln (für responsives SVG) ----
  function dims(selector, aspect) {
    const el = document.querySelector(selector);
    const w = Math.min(el.clientWidth || 900, 960);
    const h = el.clientHeight || Math.round(w * (aspect || 0.55));
    return { w, h };
  }

  function clear(selector) {
    d3.select(selector).selectAll("*").remove();
  }

  // =======================================================
  // 1) BALKENDIAGRAMM
  // =======================================================
  D3Demo.bar = function () {
    const sel = "#chart-bar";
    clear(sel);
    const { w, h } = dims(sel);
    const margin = { top: 20, right: 20, bottom: 90, left: 55 };

    const svg = d3
      .select(sel)
      .append("svg")
      .attr("viewBox", `0 0 ${w} ${h}`)
      .attr("width", w)
      .attr("height", h);

    d3.csv(PATH + "bevoelkerung.csv", d3.autoType).then(function (data) {
      data.sort((a, b) => b.einwohner_mio - a.einwohner_mio);

      const x = d3
        .scaleBand()
        .domain(data.map((d) => d.land))
        .range([margin.left, w - margin.right])
        .padding(0.2);

      const y = d3
        .scaleLinear()
        .domain([0, d3.max(data, (d) => d.einwohner_mio)])
        .nice()
        .range([h - margin.bottom, margin.top]);

      // Gitter
      svg
        .append("g")
        .attr("class", "grid")
        .attr("transform", `translate(${margin.left},0)`)
        .call(
          d3
            .axisLeft(y)
            .tickSize(-(w - margin.left - margin.right))
            .tickFormat("")
        );

      // Balken (animiert von unten)
      svg
        .append("g")
        .selectAll("rect")
        .data(data)
        .join("rect")
        .attr("class", "bar")
        .attr("x", (d) => x(d.land))
        .attr("width", x.bandwidth())
        .attr("y", y(0))
        .attr("height", 0)
        .on("mousemove", function (event, d) {
          tooltip()
            .style("opacity", 1)
            .style("left", event.clientX + 14 + "px")
            .style("top", event.clientY - 10 + "px")
            .html(`<strong>${d.land}</strong><br>${d.einwohner_mio} Mio. Einwohner`);
        })
        .on("mouseleave", () => tooltip().style("opacity", 0))
        .transition()
        .duration(800)
        .delay((d, i) => i * 40)
        .attr("y", (d) => y(d.einwohner_mio))
        .attr("height", (d) => y(0) - y(d.einwohner_mio));

      svg
        .append("g")
        .selectAll("text")
        .data(data)
        .join("text")
        .attr("text-anchor", "middle")
        .attr("fill", "#e8eef6")
        .attr("font-size", "11px")
        .attr("font-weight", "700")
        .attr("x", (d) => x(d.land) + x.bandwidth() / 2)
        .attr("y", y(0))
        .attr("opacity", 0)
        .text((d) => d.einwohner_mio)
        .transition()
        .duration(400)
        .delay((d, i) => 800 + i * 40)
        .attr("y", (d) => y(d.einwohner_mio) - 6)
        .attr("opacity", 1);

      // Achsen
      svg
        .append("g")
        .attr("class", "axis")
        .attr("transform", `translate(0,${h - margin.bottom})`)
        .call(d3.axisBottom(x))
        .selectAll("text")
        .attr("transform", "rotate(-40)")
        .style("text-anchor", "end");

      svg
        .append("g")
        .attr("class", "axis")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y));
    });
  };

  // =======================================================
  // 2) LINIENDIAGRAMM
  // =======================================================
  D3Demo.line = function () {
    const sel = "#chart-line";
    clear(sel);
    const { w, h } = dims(sel);
    const margin = { top: 20, right: 30, bottom: 40, left: 45 };

    const svg = d3
      .select(sel)
      .append("svg")
      .attr("viewBox", `0 0 ${w} ${h}`)
      .attr("width", w)
      .attr("height", h);

    d3.csv(PATH + "temperatur-berlin.csv", d3.autoType).then(function (data) {
      const x = d3
        .scalePoint()
        .domain(data.map((d) => d.monat))
        .range([margin.left, w - margin.right]);

      const y = d3
        .scaleLinear()
        .domain([d3.min(data, (d) => d.temp) - 2, d3.max(data, (d) => d.temp) + 2])
        .nice()
        .range([h - margin.bottom, margin.top]);

      svg
        .append("g")
        .attr("class", "grid")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y).tickSize(-(w - margin.left - margin.right)).tickFormat(""));

      const line = d3
        .line()
        .x((d) => x(d.monat))
        .y((d) => y(d.temp))
        .curve(d3.curveMonotoneX);

      const path = svg
        .append("path")
        .datum(data)
        .attr("class", "line-path")
        .attr("d", line);

      // Linien-Zeichen-Animation
      const total = path.node().getTotalLength();
      path
        .attr("stroke-dasharray", `${total} ${total}`)
        .attr("stroke-dashoffset", total)
        .transition()
        .duration(1400)
        .ease(d3.easeCubicInOut)
        .attr("stroke-dashoffset", 0);

      svg
        .append("g")
        .selectAll("circle")
        .data(data)
        .join("circle")
        .attr("class", "dot")
        .attr("cx", (d) => x(d.monat))
        .attr("cy", (d) => y(d.temp))
        .attr("r", 0)
        .on("mousemove", function (event, d) {
          tooltip()
            .style("opacity", 1)
            .style("left", event.clientX + 14 + "px")
            .style("top", event.clientY - 10 + "px")
            .html(`<strong>${d.monat}</strong><br>${d.temp} °C`);
        })
        .on("mouseleave", () => tooltip().style("opacity", 0))
        .transition()
        .delay((d, i) => 1200 + i * 60)
        .duration(300)
        .attr("r", 5);

      svg
        .append("g")
        .attr("class", "axis")
        .attr("transform", `translate(0,${h - margin.bottom})`)
        .call(d3.axisBottom(x));

      svg
        .append("g")
        .attr("class", "axis")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y));
    });
  };

  // =======================================================
  // 3) STREUDIAGRAMM (Scatter)
  // =======================================================
  D3Demo.scatter = function () {
    const sel = "#chart-scatter";
    clear(sel);
    const { w, h } = dims(sel);
    const margin = { top: 20, right: 30, bottom: 50, left: 60 };

    const svg = d3
      .select(sel)
      .append("svg")
      .attr("viewBox", `0 0 ${w} ${h}`)
      .attr("width", w)
      .attr("height", h);

    d3.csv(PATH + "laender-scatter.csv", d3.autoType).then(function (data) {
      const x = d3
        .scaleLinear()
        .domain([0, d3.max(data, (d) => d.bip_pro_kopf) * 1.05])
        .range([margin.left, w - margin.right]);

      const y = d3
        .scaleLinear()
        .domain([50, 88])
        .range([h - margin.bottom, margin.top]);

      const r = d3
        .scaleSqrt()
        .domain([0, d3.max(data, (d) => d.bevoelkerung_mio)])
        .range([4, 42]);

      const color = d3.scaleOrdinal(d3.schemeTableau10);

      svg
        .append("g")
        .attr("class", "grid")
        .attr("transform", `translate(0,${h - margin.bottom})`)
        .call(d3.axisBottom(x).tickSize(-(h - margin.top - margin.bottom)).tickFormat(""));

      svg
        .append("g")
        .selectAll("circle")
        .data(data)
        .join("circle")
        .attr("cx", (d) => x(d.bip_pro_kopf))
        .attr("cy", (d) => y(d.lebenserwartung))
        .attr("fill", (d, i) => color(i))
        .attr("fill-opacity", 0.7)
        .attr("stroke", "#fff")
        .attr("stroke-width", 1)
        .attr("r", 0)
        .on("mousemove", function (event, d) {
          tooltip()
            .style("opacity", 1)
            .style("left", event.clientX + 14 + "px")
            .style("top", event.clientY - 10 + "px")
            .html(
              `<strong>${d.land}</strong><br>BIP/Kopf: ${d3.format(",")(d.bip_pro_kopf)} $<br>` +
                `Lebenserw.: ${d.lebenserwartung} J.<br>Bev.: ${d.bevoelkerung_mio} Mio.`
            );
        })
        .on("mouseleave", () => tooltip().style("opacity", 0))
        .transition()
        .duration(800)
        .delay((d, i) => i * 60)
        .attr("r", (d) => r(d.bevoelkerung_mio));

      svg
        .append("g")
        .selectAll("text.point-label")
        .data(data)
        .join("text")
        .attr("class", "point-label")
        .attr("text-anchor", "middle")
        .attr("fill", "#e8eef6")
        .attr("font-size", "11px")
        .attr("font-weight", "600")
        .attr("stroke", "#0e1726")
        .attr("stroke-width", 3)
        .attr("paint-order", "stroke")
        .attr("x", (d) => x(d.bip_pro_kopf))
        .attr("y", (d) => y(d.lebenserwartung) - r(d.bevoelkerung_mio) - 4)
        .attr("opacity", 0)
        .text((d) => d.land)
        .transition()
        .delay((d, i) => 800 + i * 60)
        .duration(300)
        .attr("opacity", 1);

      svg
        .append("g")
        .attr("class", "axis")
        .attr("transform", `translate(0,${h - margin.bottom})`)
        .call(d3.axisBottom(x).ticks(6).tickFormat((d) => d3.format("~s")(d) + " $"));

      svg
        .append("g")
        .attr("class", "axis")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y));

      svg
        .append("text")
        .attr("class", "axis-label")
        .attr("x", w / 2)
        .attr("y", h - 6)
        .attr("text-anchor", "middle")
        .text("BIP pro Kopf ($)");

      svg
        .append("text")
        .attr("class", "axis-label")
        .attr("transform", "rotate(-90)")
        .attr("x", -h / 2)
        .attr("y", 16)
        .attr("text-anchor", "middle")
        .text("Lebenserwartung (Jahre)");
    });
  };

  // =======================================================
  // 4) DONUT-DIAGRAMM
  // =======================================================
  D3Demo.donut = function () {
    const sel = "#chart-donut";
    clear(sel);
    const { w, h } = dims(sel);
    const radius = Math.min(w, h) / 2 - 20;

    const svg = d3
      .select(sel)
      .append("svg")
      .attr("viewBox", `0 0 ${w} ${h}`)
      .attr("width", w)
      .attr("height", h);

    const g = svg.append("g").attr("transform", `translate(${w / 2},${h / 2})`);

    d3.csv(PATH + "energiemix.csv", d3.autoType).then(function (data) {
      const color = d3
        .scaleOrdinal()
        .domain(data.map((d) => d.quelle))
        .range(d3.schemeSet2);

      const pie = d3
        .pie()
        .sort(null)
        .value((d) => d.anteil);

      const arc = d3
        .arc()
        .innerRadius(radius * 0.55)
        .outerRadius(radius);

      const arcs = g
        .selectAll("path")
        .data(pie(data))
        .join("path")
        .attr("fill", (d) => color(d.data.quelle))
        .attr("stroke", "#0e1726")
        .attr("stroke-width", 2)
        .on("mousemove", function (event, d) {
          tooltip()
            .style("opacity", 1)
            .style("left", event.clientX + 14 + "px")
            .style("top", event.clientY - 10 + "px")
            .html(`<strong>${d.data.quelle}</strong><br>${d.data.anteil} %`);
        })
        .on("mouseleave", () => tooltip().style("opacity", 0));

      // Winkel-Animation
      arcs
        .transition()
        .duration(900)
        .attrTween("d", function (d) {
          const i = d3.interpolate({ startAngle: 0, endAngle: 0 }, d);
          return (t) => arc(i(t));
        });

      const labels = g
        .selectAll("text.slice")
        .data(pie(data))
        .join("text")
        .attr("class", "slice")
        .attr("transform", (d) => `translate(${arc.centroid(d)})`)
        .attr("text-anchor", "middle")
        .attr("fill", "#0e1726")
        .attr("font-weight", "700")
        .attr("opacity", 0);

      labels
        .append("tspan")
        .attr("x", 0)
        .attr("dy", "-0.2em")
        .attr("font-size", "11px")
        .text((d) => (d.data.anteil >= 5 ? d.data.quelle : ""));

      labels
        .append("tspan")
        .attr("x", 0)
        .attr("dy", "1.1em")
        .attr("font-size", "11px")
        .attr("font-weight", "800")
        .text((d) => (d.data.anteil >= 5 ? d.data.anteil + " %" : ""));

      labels.transition().delay(900).duration(400).attr("opacity", 1);

      g.append("text")
        .attr("text-anchor", "middle")
        .attr("dy", "-0.1em")
        .attr("fill", "#fff")
        .attr("font-size", "20px")
        .attr("font-weight", "800")
        .text("Strommix");

      g.append("text")
        .attr("text-anchor", "middle")
        .attr("dy", "1.3em")
        .attr("fill", "#9fb3c8")
        .attr("font-size", "12px")
        .text("Deutschland");
    });
  };
})();
