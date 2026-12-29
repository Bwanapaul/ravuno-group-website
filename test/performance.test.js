import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const pages = ["index.html", "about.html", "sectors.html"];
const html = Object.fromEntries(await Promise.all(pages.map(async page => [page, await readFile(new URL("../" + page, import.meta.url), "utf8")])));
const astro = await readFile(new URL("../src/pages/index.astro", import.meta.url), "utf8");
const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");

test("every public-page image declares intrinsic dimensions and async decoding", () => {
  for (const [page, source] of Object.entries(html)) {
    const images = [...source.matchAll(/<img\b[^>]*>/g)].map(match => match[0]);
    assert.ok(images.length > 0, page);
    for (const image of images) {
      assert.match(image, /\bwidth=["']\d+["']/i, page + ": missing width");
      assert.match(image, /\bheight=["']\d+["']/i, page + ": missing height");
      assert.match(image, /decoding="async"/, page + ": missing async decoding");
    }
  }
  for (const image of [...astro.matchAll(/<img\b[^>]*>/g)].map(match => match[0])) {
    assert.match(image, /\bwidth=["']\d+["']/i);
    assert.match(image, /\bheight=["']\d+["']/i);
    assert.match(image, /decoding="async"/);
  }
});

test("below-the-fold homepage sector photography is lazy-loaded", () => {
  const cards = [...html["index.html"].matchAll(/<a class="sector-card"[\s\S]*?<\/a>/g)].map(match => match[0]);
  assert.equal(cards.length, 6);
  for (const card of cards) assert.match(card, /loading="lazy"/);
  assert.match(html["sectors.html"], /loading="eager" fetchpriority="high"/);
});

test("DM Sans uses a single variable family with preconnect, stylesheet preload and swap display", () => {
  for (const page of [...pages, "src/pages/index.astro"]) {
    const source = page === "src/pages/index.astro" ? astro : html[page];
    assert.match(source, /rel="preconnect" href="https:\/\/fonts\.googleapis\.com"/);
    assert.match(source, /rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin/);
    assert.match(source, /rel="preload" as="style" href="https:\/\/fonts\.googleapis\.com\/css2\?family=DM\+Sans:wght@400\.\.800&display=swap"/);
    assert.match(source, /display=swap/);
  }
  assert.match(html["index.html"], /DM\+Sans:wght@400\.\.800/);
});

test("the application script is a native ES module and therefore deferred by default", () => {
  for (const page of pages) assert.match(html[page], /<script type="module" src="app\.js">/);
  assert.match(astro, /<script>import "\.\.\/\.\.\/app\.js";<\\/script>/);
});

test("the main stylesheet is a single shared file without CSS imports", () => {
  assert.match(html["index.html"], /rel="stylesheet" href="(?:\\/)?styles\.css(?:\?v=[^"]*)?"/);
  assert.match(html["about.html"], /rel="stylesheet" href="(?:\\/)?styles\.css(?:\?v=[^"]*)?"/);
  assert.match(html["sectors.html"], /rel="stylesheet" href="(?:\\/)?styles\.css(?:\?v=[^"]*)?"/);
  assert.doesNotMatch(css, /@import\s/);
});
