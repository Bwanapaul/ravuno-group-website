import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const pages = ["index.html", "about.html", "sectors.html", "src/pages/index.astro"];

test("all public pages load one shared variable font family", async () => {
  for (const path of pages) {
    const html = await readFile(new URL(`../${path}`, import.meta.url), "utf8");
    const fontTags = [...html.matchAll(/<link\\b[^>]*>/g)].map(match => match[0]);
    const fontLinks = fontTags.filter(tag => /rel="stylesheet"/.test(tag) && /fonts\\.googleapis\\.com\\/css2\\?/.test(tag));
    const fontPreloads = fontTags.filter(tag => /rel="preload" as="style"/.test(tag) && /fonts\\.googleapis\\.com\\/css2\\?/.test(tag));
    assert.equal(fontLinks.length, 1, path + " should apply one font stylesheet");
    assert.equal(fontPreloads.length, 1, path + " should preload the same font stylesheet once");
    assert.match(fontLinks[0], /family=DM\\+Sans:wght@400\\.\\.800&display=swap/);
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


test("the shared layout system uses an 8px rhythm and responsive 12-column grid", async () => {
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /--space-unit:\s*8px/);
  assert.match(css, /--space-\d+:\s*calc\(var\(--space-unit\)\s*\*\s*\d+\)/);
  assert.match(css, /--content-width:\s*min\(100%\s*,\s*1200px\)/);
  assert.match(css, /grid-template-columns:\s*repeat\(12,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(css, /@media\s*\(min-width:\s*768px\)/);
  assert.match(css, /@media\s*\(min-width:\s*1200px\)/);
});

test("paragraph rhythm and user text-spacing overrides remain readable", async () => {
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /p\s*\{[^}]*margin-bottom:\s*1em/);
  assert.match(css, /p\s*\{[^}]*line-height:\s*1\.65/);
  assert.match(css, /\.all-sectors-page[\s\S]*?max-width:\s*var\(--reading-measure\)/);
  assert.match(css, /\.all-sectors-page[\s\S]*?grid-template-columns:\s*repeat\(12,/);
});


test("the shared layout tokens define responsive page containers and flexible grid primitives", async () => {
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /--page-max:\s*1200px/);
  assert.match(css, /\.layout-container\s*\{[^}]*max-width:\s*var\(--page-max\)/);
  assert.match(css, /\.layout-grid\s*\{[^}]*grid-template-columns:\s*repeat\(12,/);
  assert.match(css, /\.layout-grid\s*\{[^}]*min-width:\s*0/);
  assert.match(css, /@media\s*\(max-width:\s*767px\)[\s\S]*?\.layout-grid\s*\{[^}]*grid-template-columns:\s*1fr/);
});

test("long text can reflow without clipping when users increase text spacing", async () => {
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /\.layout-container,\s*\.layout-grid,\s*\.layout-grid\s*>\s*\*\s*\{[^}]*min-width:\s*0/);
  assert.match(css, /\.layout-container,\s*\.layout-grid,\s*\.layout-grid\s*>\s*\*\s*\{[^}]*overflow-wrap:\s*anywhere/);
  assert.match(css, /\.all-sectors-page\s+\.all-sector-entry\s*\{[^}]*height:\s*auto/);
});
