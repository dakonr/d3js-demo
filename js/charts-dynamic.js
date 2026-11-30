/* =========================================================
   charts-dynamic.js – Dynamische Fähigkeiten von D3
   Transitions / Data-Join, Zoom & Pan
   ========================================================= */

window.D3Demo = window.D3Demo || {};

(function () {
  "use strict";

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
  // TRANSITIONS & DATA-JOIN
  // =======================================================
  const transitionState = { data: null, svg: null, x: null, y: null, dims: null };

  function randomData() {
    const n = 8 + Math.floor(Math.random() * 5); // 8–12 Balken
    return d3.range(n).map((i) => ({
      key: "K" + (i + 1),
      value: Math.round(10 + Math.random() * 90),
    }));
  }

  function renderTransitionBars() {
    const { svg, dims: D } = transitionState;
    const margin = { top: 20, right: 20, bottom: 40, left: 40 };
    const data = transitionState.data;

    const x = d3
      .scaleBand()
      .domain(data.map((d) => d.key))
      .range([margin.left, D.w - margin.right])
      .padding(0.15);

    const y = d3
      .scaleLinear()
      .domain([0, 100])
      .range([D.h - margin.bottom, margin.top]);

    transitionState.x = x;
    transitionState.y = y;

    const t = svg.transition().duration(750).ease(d3.easeCubicInOut);

    // Balken – join mit enter/update/exit
    svg
      .selectAll("rect.tbar")
      .data(data, (d) => d.key)
      .join(
        (enter) =>
          enter
            .append("rect")
            .attr("class", "tbar bar")
            .attr("x", (d) => x(d.key))
            .attr("width", x.bandwidth())
            .attr("y", y(0))
            .attr("height", 0)
            .call((en) =>
              en
                .transition(t)
                .attr("y", (d) => y(d.value))
                .attr("height", (d) => y(0) - y(d.value))
            ),
        (update) =>
          update.call((up) =>
            up
              .transition(t)
              .attr("x", (d) => x(d.key))
              .attr("width", x.bandwidth())
              .attr("y", (d) => y(d.value))
              .attr("height", (d) => y(0) - y(d.value))
          ),
        (exit) =>
          exit.call((ex) =>
            ex.transition(t).attr("y", y(0)).attr("height", 0).remove()
          )
      );

    // Werte-Labels
    svg
      .selectAll("text.tlabel")
      .data(data, (d) => d.key)
      .join(
        (enter) =>
          enter
            .append("text")
            .attr("class", "tlabel")
            .attr("text-anchor", "middle")
            .attr("fill", D3Demo.theme.ink)
            .attr("font-size", "12px")
            .attr("x", (d) => x(d.key) + x.bandwidth() / 2)
            .attr("y", (d) => y(d.value) - 6)
            .text((d) => d.value)
            .attr("opacity", 0)
            .call((en) => en.transition(t).attr("opacity", 1)),
        (update) =>
          update.call((up) =>
            up
              .transition(t)
              .attr("x", (d) => x(d.key) + x.bandwidth() / 2)
              .attr("y", (d) => y(d.value) - 6)
              .tween("text", function (d) {
                const self = d3.select(this);
                const i = d3.interpolateRound(+self.text() || 0, d.value);
                return (tt) => self.text(i(tt));
              })
          ),
        (exit) => exit.remove()
      );

    // X-Achse
    svg
      .selectAll("g.tx-axis")
      .data([0])
      .join("g")
      .attr("class", "tx-axis axis")
      .attr("transform", `translate(0,${D.h - margin.bottom})`)
      .transition(t)
      .call(d3.axisBottom(x));
  }
  D3Demo.renderTransitionBars = renderTransitionBars;

  D3Demo.transition = function () {
    const sel = "#chart-transition";
    clear(sel);
    const D = dims(sel);
    const svg = d3
      .select(sel)
      .append("svg")
      .attr("viewBox", `0 0 ${D.w} ${D.h}`)
      .attr("width", D.w)
      .attr("height", D.h);

    transitionState.svg = svg;
    transitionState.dims = D;
    transitionState.data = randomData();
    renderTransitionBars();
  };

  D3Demo.transitionUpdate = function () {
    if (!transitionState.svg) return;
    transitionState.data = randomData();
    renderTransitionBars();
  };

  D3Demo.transitionSort = function () {
    if (!transitionState.data) return;
    transitionState.data = transitionState.data
      .slice()
      .sort((a, b) => b.value - a.value);
    renderTransitionBars();
  };

  // =======================================================
  // ZOOM & PAN
  // =======================================================
  let zoomBehavior = null;
  let zoomSvg = null;

  D3Demo.interactive = function () {
    const sel = "#chart-interactive";
    clear(sel);
    const { w, h } = dims(sel);

    const svg = d3
      .select(sel)
      .append("svg")
      .attr("viewBox", `0 0 ${w} ${h}`)
      .attr("width", w)
      .attr("height", h)
      .style("cursor", "grab");

    zoomSvg = svg;

    // 2000 zufällige Punkte in Clustern
    const clusters = d3.range(6).map(() => ({
      cx: 60 + Math.random() * (w - 120),
      cy: 40 + Math.random() * (h - 80),
    }));
    const color = d3.scaleOrdinal(D3Demo.theme.categorical);

    const points = d3.range(2000).map((i) => {
      const c = i % clusters.length;
      return {
        x: clusters[c].cx + (Math.random() - 0.5) * 120,
        y: clusters[c].cy + (Math.random() - 0.5) * 120,
        c,
      };
    });

    const g = svg.append("g");

    g.selectAll("circle")
      .data(points)
      .join("circle")
      .attr("cx", (d) => d.x)
      .attr("cy", (d) => d.y)
      .attr("r", 3)
      .attr("fill", (d) => color(d.c))
      .attr("fill-opacity", 0.75);

    zoomBehavior = d3
      .zoom()
      .scaleExtent([0.5, 20])
      .on("zoom", (event) => {
        g.attr("transform", event.transform);
      });

    svg.call(zoomBehavior);

    svg
      .append("text")
      .attr("x", 14)
      .attr("y", 24)
      .attr("fill", D3Demo.theme.muted)
      .attr("font-size", "13px")
      .text("Mausrad: Zoom · Ziehen: Verschieben");
  };

  D3Demo.zoomReset = function () {
    if (zoomSvg && zoomBehavior) {
      zoomSvg
        .transition()
        .duration(600)
        .call(zoomBehavior.transform, d3.zoomIdentity);
    }
  };
})();
