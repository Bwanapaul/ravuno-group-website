import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const pages = ["index.html", "about.html", "sectors.html", "src/pages/index.astro"];
const expected = [
  ['index.html#top', 'data-fr="Accueil" data-en="Home"'],
  ['about.html', 'data-fr="À propos de nous" data-en="About Us"'],
  ['sectors.html', 'data-fr="Secteurs" data-en="Sectors"'],
  ['#footer-contact', 'data-fr="Contact" data-en="Contact"'],
];

test("all public pages use the same concise four-destination primary navigation", async () => {
  const drawers = await Promise.all(pages.map(async path => {
    const html = await readFile(new URL("../" + path, import.meta.url), "utf8");
    const drawer = html.match(/<aside class="navigation-drawer"[\s\S]*?<\/aside>/)?.[0];
    assert.ok(drawer, path + " must contain the primary navigation drawer");
    return drawer;
  }));

  for (const drawer of drawers) {
    for (const [href, label] of expected) {
      assert.ok(drawer.includes('href="' + href + '"'), "missing destination " + href);
      assert.ok(drawer.includes(label), "missing consistent label " + label);
    }
    assert.doesNotMatch(drawer, /DOSH|Distribution|Gallery|Galerie|data-gallery-nav/);
    assert.equal((drawer.match(/<a\s/g) || []).length, 4);
  }
  assert.equal(new Set(drawers).size, 1, "primary navigation markup must be identical on every page");
});

test("the sectors page keeps six anchor-linked sections under one page heading", async () => {
  const html = await readFile(new URL("../sectors.html", import.meta.url), "utf8");
  assert.equal((html.match(/<h1\b/g) || []).length, 1, "the page must have one h1");
  assert.equal((html.match(/<h2 id="sector-[^"]+-title"/g) || []).length, 6, "each sector must use a second-level heading");
  for (const id of ["manufacturing", "agriculture", "food-processing", "engineering", "trading", "water"]) {
    assert.ok(html.includes('href="#sector-' + id + '"'));
    assert.ok(html.includes('id="sector-' + id + '"'));
  }
});

test("primary navigation and sector links meet the 44px touch-target minimum", async () => {
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /\.drawer-links a[\s\S]*?min-height:\s*(?:44|4[5-9]|[5-9]\d|\d{3,})px/);
  assert.match(css, /\.all-sectors-nav a[\s\S]*?min-height:\s*(?:44|4[5-9]|[5-9]\d|\d{3,})px/);
  assert.match(css, /\.sector-card[\s\S]*?min-height:\s*(?:44|4[5-9]|[5-9]\d|\d{3,})px/);
});

test("the gallery never advances automatically and reduced-motion preferences suppress motion", async () => {
  const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.doesNotMatch(app, /setInterval\s*\(/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*?transition-duration:\s*0(?:s|\.01ms)/);
});

test("every public page exposes exactly one semantic page-level h1", async () => {
  for (const path of pages) {
    const html = await readFile(new URL("../" + path, import.meta.url), "utf8");
    assert.equal((html.match(/<h1\b/g) || []).length, 1, path + " must expose one h1");
  }
});


test("all local links resolve and link labels exist in French and English", async () => {
  const { access } = await import("node:fs/promises");
  const rootPages = ["index.html", "about.html", "sectors.html", "agriculture.html", "contact.html", "distributors.html", "engineering.html", "food-processing.html", "manufacturing.html", "products.html", "trading.html", "water-services.html", "public/about.html"];
  const sources = new Map();
  for (const page of rootPages) sources.set(page, await readFile(new URL("../" + page, import.meta.url), "utf8"));
  const ids = new Map([...sources].map(([page, html]) => [page, new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]))]));
  const translations = await readFile(new URL("../translations.js", import.meta.url), "utf8");
  const failures = [];
  for (const [page, html] of sources) {
    for (const [, rawHref] of html.matchAll(/\bhref=["']([^"'<>]+)["']/g)) {
      if (/^(?:https?:|mailto:|tel:|sms:|javascript:|data:|\/\/)/i.test(rawHref)) continue;
      const clean = rawHref.split("?")[0];
      const [pathname, fragment] = clean.split("#");
      let targetPage = pathname || page;
      targetPage = decodeURIComponent(targetPage.replace(/^\//, ""));
      if (!targetPage || targetPage.endsWith("/")) targetPage += "index.html";
      try {
        await access(new URL("../" + targetPage, import.meta.url));
      } catch {
        failures.push(page + " -> " + rawHref + " (missing " + targetPage + ")");
        continue;
      }
      if (fragment && sources.has(targetPage) && !ids.get(targetPage).has(decodeURIComponent(fragment))) {
        failures.push(page + " -> " + rawHref + " (missing #" + fragment + " in " + targetPage + ")");
      }
    }
    const linkLabels = [...html.matchAll(/<a\b[^>]*data-i18n="([^"]+)"/g)].map(match => match[1]);
    for (const key of linkLabels) {
      const count = [...translations.matchAll(new RegExp('"' + key + '"\\s*:', "g"))].length;
      if (count < 2) failures.push(page + " -> translation key " + key + " is not defined in both languages");
    }
  }
  assert.deepEqual(failures, [], "link audit failures:\n" + failures.join("\n"));
});
