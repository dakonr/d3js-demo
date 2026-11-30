#!/usr/bin/env node
"use strict";

const http = require("http");
const path = require("path");
const fs = require("fs");
const { spawn } = require("child_process");

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 8799);
const OUT = process.env.OUT || path.join(ROOT, "d3-praesentation.pdf");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".geojson": "application/json; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".svg": "image/svg+xml",
};

function startServer() {
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent(req.url.split("?")[0]);
    const safe = path
      .normalize(urlPath)
      .replace(/^(\.\.[/\\])+/, "")
      .replace(/^\/+/, "");
    const filePath = path.join(ROOT, safe === "" ? "index.html" : safe);
    if (!filePath.startsWith(ROOT)) {
      res.writeHead(403).end("forbidden");
      return;
    }
    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(404).end("not found");
        return;
      }
      res.writeHead(200, { "content-type": MIME[path.extname(filePath)] || "application/octet-stream" });
      res.end(data);
    });
  });
  return new Promise((resolve) => server.listen(PORT, () => resolve(server)));
}

function resolvePlaywright() {
  try {
    require.resolve("playwright");
    return "playwright";
  } catch (e) {
    /* fall through to npx cache lookup */
  }
  const base = path.join(process.env.HOME || "", ".npm", "_npx");
  if (fs.existsSync(base)) {
    for (const dir of fs.readdirSync(base)) {
      const candidate = path.join(base, dir, "node_modules", "playwright");
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  return null;
}

async function main() {
  const pwPath = resolvePlaywright();
  if (!pwPath) {
    console.error(
      "Playwright nicht gefunden. Einmalig installieren mit:\n" +
        "  npx playwright install chromium\n" +
        "oder lokal:  npm i -D playwright && npx playwright install chromium"
    );
    process.exit(1);
  }

  const { chromium } = require(pwPath);
  const server = await startServer();
  const url = `http://localhost:${PORT}/index.html?print-pdf`;
  console.log("Server läuft auf", url);

  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.__d3AllRendered === true, { timeout: 20000 });
  await page.waitForTimeout(2500);

  await page.pdf({
    path: OUT,
    width: "1280px",
    height: "720px",
    printBackground: true,
    pageRanges: "1-",
    margin: { top: 0, right: 0, bottom: 0, left: 0 },
  });

  await browser.close();
  server.close();

  if (errors.length) {
    console.warn("Warnungen/Fehler während des Renderns:");
    errors.forEach((e) => console.warn("  " + e));
  }
  console.log("PDF geschrieben:", OUT);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
