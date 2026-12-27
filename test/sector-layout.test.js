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

test("sector detail images remain contained as full-bleed hero backgrounds", () => {
  assert.match(css, /\.all-sectors-page \.all-sector-entry \.sector-detail-hero[\s\S]*?display:flex/);
  assert.match(css, /\.all-sectors-page \.sector-detail-image[\s\S]*?position:absolute[\s\S]*?inset:0/);
  assert.match(css, /\.all-sectors-page \.sector-detail-picture img[\s\S]*?width:100%[\s\S]*?height:100%[\s\S]*?object-fit:cover/);
  assert.match(css, /\.all-sectors-main[\s\S]*?width:100%[\s\S]*?max-width:1200px/);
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
  assert.match(css, /\.all-sectors-page \.sector-detail-hero[\s\S]*?display:flex/);
  assert.match(css, /\.all-sectors-page\s*\{[^}]*overflow-x:\s*clip/s);
});


test("mobile sector page uses one full-width column for header, introduction, images and copy", () => {
  const mobileFix = css.slice(css.lastIndexOf("/* Mobile-first sector layout regression fix */"));
  assert.match(mobileFix, /@media\s*\(max-width:\s*767px\)/);
  assert.match(mobileFix, /\.all-sectors-page\s+\.site-header[\s\S]*?width:\s*100%\s*!important/);
  assert.match(mobileFix, /main\.all-sectors-main[\s\S]*?width:\s*100%\s*!important/);
  assert.match(mobileFix, /\.all-sectors-heading[\s\S]*?width:\s*100%\s*!important/);
  assert.match(mobileFix, /\.all-sector-entry\s+\.sector-detail-content[\s\S]*?grid-template-columns:\s*minmax\(0,1fr\)\s*!important/);
  assert.match(mobileFix, /\.sector-detail-image[\s\S]*?position:\s*relative\s*!important/);
  assert.match(mobileFix, /\.sector-detail-picture img[\s\S]*?object-fit:\s*cover/);
});


test("mobile sector layout is cache-busted, single-column and uses compact image frames", () => {
  assert.match(sectors, /href="styles\.css\?v=[a-f0-9]{7,}"/);
  const mobileFix = css.slice(css.lastIndexOf("/* Mobile-first sector layout regression fix */"));
  assert.match(mobileFix, /@media\s*\(max-width:\s*767px\)/);
  assert.match(mobileFix, /grid-template-columns:\s*minmax\(0,1fr\)\s*!important/);
  assert.match(mobileFix, /height:\s*clamp\(160px,52vw,200px\)!important/);
  assert.match(mobileFix, /overflow-x:\s*clip/);
});


const homepage = await readFile(new URL("../index.html", import.meta.url), "utf8");

test("homepage loads a cache-busted stylesheet with bounded sector-card image frames", () => {
  assert.match(homepage, /href="styles\\.css\\?v=[a-z0-9-]+"/i);
  assert.match(css, /\.corporate-sector-grid \.sector-card-media[\\s\\S]*?height:clamp\\(150px,17vw,190px\\)/);
  assert.match(css, /\.corporate-sector-grid \.sector-card-picture img[\\s\\S]*?width:100%[\\s\\S]*?height:100%[\\s\\S]*?object-fit:cover/);
  assert.match(css, /@media\\(max-width:767px\\)[\\s\\S]*?\.corporate-sector-grid \.sector-card-media\\{height:158px;max-height:158px\\}/);
});
