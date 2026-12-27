import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const sectors = await readFile(new URL("../sectors.html", import.meta.url), "utf8");
const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");

test("each portfolio entry is a semantic section with a named heading and descriptive image", () => {
  const entries = [...sectors.matchAll(/<section class="all-sector-entry"([\s\S]*?)(?=<section class="all-sector-entry"|<\/main>)/g)].map(match => match[0]);
  assert.equal(entries.length, 6);
  for (const entry of entries) {
    const id = entry.match(/aria-labelledby="([^"]+)"/)?.[1];
    assert.ok(id, "sector section must reference its heading");
    assert.match(entry, new RegExp('<h2 id="' + id + '"'));
    assert.match(entry, /<img[^>]+alt="[^"]+"/);
    assert.match(entry, /<p[^>]*class="sector-detail-intro"/);
  }
});

test("sector detail layouts alternate image and editorial copy on wider screens", () => {
  assert.match(css, /\.all-sector-entry\s+\.sector-detail-hero[\s\S]*?display:\s*grid/);
  assert.match(css, /\.all-sector-entry:nth-of-type\(odd\)[\s\S]*?\.sector-detail-image[\s\S]*?grid-column:\s*2/);
  assert.match(css, /\.all-sector-entry:nth-of-type\(even\)[\s\S]*?\.sector-detail-image[\s\S]*?grid-column:\s*1/);
  assert.match(css, /@media\s*\(max-width:\s*767px\)[\s\S]*?\.sector-detail-hero[\s\S]*?grid-template-columns:\s*1fr/);
});

test("sector typography and palette use shared design tokens", () => {
  assert.match(css, /--color-primary:\s*#142d70/i);
  assert.match(css, /--color-accent:\s*#80601c/i);
  assert.match(css, /--color-bg:\s*#faf9f6/i);
  assert.match(css, /--sector-body:\s*1\.125rem/);
  assert.match(css, /--sector-h1:\s*clamp\(/);
  assert.match(css, /--sector-h2:\s*2rem/);
  assert.match(css, /--sector-h3:\s*1\.5rem/);
});

test("sector navigation and action controls retain at least 48px touch height", () => {
  assert.match(css, /\.all-sectors-nav a[\s\S]*?min-height:\s*48px/);
  assert.match(css, /\.sector-detail-content a[\s\S]*?min-height:\s*48px|\.sector-detail-content button[\s\S]*?min-height:\s*48px/);
});

test("sector photography stays inside fixed image frames without causing page overflow", () => {
  assert.match(css, /\.sector-card-media[\s\S]*?height:\s*clamp\(150px,17vw,190px\)/);
  assert.match(css, /\.sector-card-picture img[\s\S]*?width:\s*100%[\s\S]*?height:\s*100%[\s\S]*?object-fit:\s*cover/);
  assert.match(css, /\.all-sectors-page \.sector-detail-image[\s\S]*?width:\s*100%[\s\S]*?min-width:\s*0/);
  assert.match(css, /\.all-sectors-page \.sector-detail-hero[\s\S]*?grid-template-rows:\s*auto auto auto auto/);
  assert.match(css, /\.all-sectors-page\s*\{[^}]*overflow-x:\s*clip/s);
});
