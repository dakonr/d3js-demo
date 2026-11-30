window.D3Demo = window.D3Demo || {};

(function () {
  "use strict";

  function dedent(src) {
    const lines = src.replace(/\t/g, "  ").split("\n");
    while (lines.length && lines[0].trim() === "") lines.shift();
    while (lines.length && lines[lines.length - 1].trim() === "") lines.pop();
    const indents = lines
      .filter((l) => l.trim().length)
      .map((l) => l.match(/^ */)[0].length);
    const min = indents.length ? Math.min(...indents) : 0;
    return lines.map((l) => l.slice(min)).join("\n");
  }

  function sourceOf(name) {
    if (D3Demo.snippets && D3Demo.snippets[name]) {
      return dedent(D3Demo.snippets[name]);
    }
    const fn = D3Demo[name];
    if (typeof fn !== "function") return "// Quelle nicht gefunden: " + name;
    const raw = fn.toString();
    const open = raw.indexOf("{");
    const close = raw.lastIndexOf("}");
    const body = open >= 0 && close > open ? raw.slice(open + 1, close) : raw;
    return dedent(body);
  }

  const highlighter = (function () {
    try {
      const plugin = window.RevealHighlight && window.RevealHighlight();
      if (plugin && plugin.hljs && plugin.hljs.highlightElement) return plugin.hljs;
    } catch (e) {
      return null;
    }
    return null;
  })();

  D3Demo.fillCode = function (slide) {
    if (!slide) return;
    const codes = slide.querySelectorAll("code[data-src]");
    codes.forEach((code) => {
      if (code.dataset.filled === "1") return;
      code.textContent = sourceOf(code.getAttribute("data-src"));
      code.removeAttribute("data-highlighted");
      code.classList.remove("hljs");
      if (highlighter) highlighter.highlightElement(code);
      code.dataset.filled = "1";
    });
  };
})();
