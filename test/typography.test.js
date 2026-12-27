import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const pages = ["index.html", "about.html", "sectors.html", "src/pages/index.astro"];

test("all public pages load one shared variable font family", async () => {
  for (const path of pages) {
    const html = await readFile(new URL(`../${path}`, import.meta.url), "utf8");
    const fontLinks = [...html.matchAll(/fonts\.googleapis\.com\/css2\?[^"']+/g)].map(match => match[0]);
    assert.equal(fontLinks.length, 1, `${path} should load one font stylesheet`);
    assert.match(fontLinks[0], /family=DM\+Sans:wght@400\.\.800&display=swap/);
    assert.doesNotMatch(fontLinks[0], /Manrope|Playfair/);
  }
});

test("the shared stylesheet uses one family and readable typography defaults", async () => {
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.doesNotMatch(css, /Playfair Display|Manrope/);
  assert.match(css, /--font-sans:\s*"DM Sans",\s*Arial,\s*sans-serif/);
  assert.match(css, /font-size:\s*16px/);
  assert.match(css, /p\s*\{[^}]*line-height:\s*1\.6/);
  assert.match(css, /--reading-measure:\s*70ch/);
});
