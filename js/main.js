/* =========================================================
   main.js – reveal.js Initialisierung + Lazy-Rendering
   Charts werden erst beim Betreten ihrer Folie gerendert.
   ========================================================= */

(function () {
  "use strict";

  // Welche data-chart-Kennung ruft welche D3Demo-Funktion?
  const RENDERERS = {
    bar: () => D3Demo.bar(),
    line: () => D3Demo.line(),
    scatter: () => D3Demo.scatter(),
    donut: () => D3Demo.donut(),
    transition: () => D3Demo.transition(),
    interactive: () => D3Demo.interactive(),
    map: () => D3Demo.map(),
    arc: () => D3Demo.arc(),
    force: () => D3Demo.force(),
    sankey: () => D3Demo.sankey(),
    horizon: () => D3Demo.horizon(),
    pulsar: () => D3Demo.pulsar(),
  };

  const rendered = new Set();

  function renderFor(slide) {
    if (!slide) return;
    if (D3Demo.fillCode) D3Demo.fillCode(slide);
    const key = slide.getAttribute("data-chart");
    if (!key || !RENDERERS[key]) return;
    RENDERERS[key]();
    rendered.add(key);
  }

  // Animationen/Timer stoppen, wenn man die Folie verlässt
  function cleanupFor(slide) {
    if (!slide) return;
    const key = slide.getAttribute("data-chart");
    if (key === "horizon" && D3Demo.horizonStop) D3Demo.horizonStop();
  }

  const deck = new Reveal({
    hash: true,
    slideNumber: "c/t",
    transition: "slide",
    width: 1280,
    height: 720,
    margin: 0.04,
    controls: true,
    progress: true,
    plugins: [RevealHighlight, RevealNotes],
  });

  window.deck = deck;

  const isPrint = /print-pdf/gi.test(window.location.search);

  function renderAllForPrint() {
    const slides = document.querySelectorAll("section[data-chart], section:has(code[data-src])");
    document.querySelectorAll("section").forEach((s) => renderFor(s));
    if (D3Demo.horizonStop) D3Demo.horizonStop();
    window.__d3AllRendered = true;
    return slides.length;
  }
  window.renderAllForPrint = renderAllForPrint;

  deck.initialize().then(() => {
    if (isPrint) {
      renderAllForPrint();
      return;
    }

    renderFor(deck.getCurrentSlide());

    deck.on("slidechanged", (event) => {
      cleanupFor(event.previousSlide);
      renderFor(event.currentSlide);
    });

    // Button-Delegation (Demo-Steuerung)
    document.addEventListener("click", (e) => {
      const btn = e.target.closest(".demo-btn");
      if (!btn) return;
      const action = btn.getAttribute("data-action");
      switch (action) {
        case "transition-update":
          D3Demo.transitionUpdate();
          break;
        case "transition-sort":
          D3Demo.transitionSort();
          break;
        case "zoom-reset":
          D3Demo.zoomReset();
          break;
        case "force-reheat":
          D3Demo.forceReheat();
          break;
        case "horizon-toggle":
          D3Demo.horizonToggle();
          break;
      }
    });

    // Bei Fenstergröße-Änderung aktuelles Chart neu zeichnen
    let resizeTimer = null;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => renderFor(deck.getCurrentSlide()), 250);
    });
  });
})();
