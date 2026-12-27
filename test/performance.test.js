import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const pages = ["index.html", "about.html", "sectors.html"];
const html = Object.fromEntries(await Promise.all(pages.map(async page => [page, await readFile(new URL("../" + page, import.meta.url), "utf8")])));
const astro = await readFile(new URL("../src/pages/index.astro", import.meta.url), "utf8");
const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
const worker = await readFile(new URL("../worker.js", import.meta.url), "utf8");

test("every content image declares intrinsic width and height to reserve layout space", () => {
  for (const [page, source] of Object.entries(html)) {
    const images = [...source.matchAll(/<img\b[^>]*>/g)].map(match => match[0]);
    assert.ok(images.length > 0, page);
    for (const image of images) {
      assert.match(image, /\bwidth=["']\d+["']/i, page + ": " + image.slice(0, 100));
      assert.match(image, /\bheight=["']\d+["']/i, page + ": " + image.slice(0, 100));
    }
  }
  for (const image of [...astro.matchAll(/<img\b[^>]*>/g)].map(match => match[0])) {
    assert.match(image, /\bwidth=["']\d+["']/i);
    assert.match(image, /\bheight=["']\d+["']/i);
  }
});

test("non-critical homepage images are lazy and decoded asynchronously", () => {
  const cards = [...html["index.html"].matchAll(/<a class="sector-card"[\s\S]*?<\/a>/g)].map(match => match[0]);
  assert.equal(cards.length, 6);
  for (const card of cards) {
    assert.match(card, /loading="lazy"/);
    assert.match(card, /decoding="async"/);
  }
  assert.match(html["sectors.html"], /loading="eager" fetchpriority="high"/);
});

test("the site uses only the DM Sans weights it needs and preconnects to font origins", () => {
  for (const page of [...pages, "src/pages/index.astro"]) {
    const source = page === "src/pages/index.astro" ? astro : html[page];
    assert.match(source, /fonts\.googleapis\.com/);
    assert.match(source, /fonts\.gstatic\.com/);
  }
  assert.match(html["index.html"], /DM\+Sans:wght@400\.\.800/);
});

test("the shared worker caches versioned image assets for a year and CSS and JS for one hour", () => {
  assert.match(worker, /max-age=31536000, immutable/);
  assert.match(worker, /max-age=3600/);
});

test("the main stylesheet is a single render-blocking file without CSS imports", () => {
  assert.match(html["index.html"], /rel="stylesheet" href="styles\.css"/);
  assert.doesNotMatch(css, /@import\s/);
});
