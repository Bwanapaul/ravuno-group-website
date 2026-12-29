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
  assert.match(mobileFix, /\.all-sector-entry\s+\.sector-detail-content[\s\S]*?flex-direction:\s*column\s*!important/);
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

test("homepage loads the shared stylesheet with bounded sector-card image frames", () => {
  assert.match(homepage, /href="styles\.css(?:\?v=[a-z0-9-]+)?"/i);
  assert.match(css, /\.corporate-sector-grid \.sector-card-media[\s\S]*?height:clamp\(150px,17vw,190px\)/);
  assert.match(css, /\.corporate-sector-grid \.sector-card-picture img[\s\S]*?width:100%[\s\S]*?height:100%[\s\S]*?object-fit:cover/);
  assert.match(css, /@media\(max-width:767px\)[\s\S]*?\.corporate-sector-grid \.sector-card-media\{height:158px;max-height:158px\}/);
});


test("sector page uses the expressive blue editorial composition without replacing existing photography", () => {
  assert.match(sectors, /class="all-sectors-heading sectors-hero"/);
  assert.match(sectors, /class="sector-feature"/);
  assert.match(sectors, /class="sector-media"/);
  assert.match(sectors, /class="sector-copy"/);
  assert.equal([...sectors.matchAll(/data-sector-tone="[1-6]"/g)].length, 6);
  assert.match(css, /--sector-blue-electric:/);
  assert.match(css, /--sector-blue-cobalt:/);
  assert.match(css, /--sector-blue-ice:/);
  assert.match(css, /\.all-sectors-page \.sector-feature[\s\S]*?grid-template-columns/);
  assert.match(css, /\.all-sectors-page \.sector-media img[\s\S]*?object-fit:\s*cover/);
  assert.match(css, /\.all-sectors-page \[data-sector-tone="2"\][\s\S]*?linear-gradient/);
  assert.match(css, /\.all-sectors-page \[data-sector-tone="5"\][\s\S]*?linear-gradient/);
  assert.doesNotMatch(css, /\.all-sectors-page \.sector-tone-[1-6][^{]*\{[^}]*background(?:-color)?:\s*#(?:20252b|252b33|303841)/i);
});

test("sector redesign preserves all six existing photographs and prevents horizontal overflow on mobile", async () => {
  const content = JSON.parse(await readFile(new URL("../content.json", import.meta.url), "utf8"));
  for (const sector of content.sectors) {
    assert.ok(sectors.includes(sector.image), sector.image + " must be used by the sector page");
    assert.ok(sector.source.startsWith("https://images.unsplash.com/"), sector.id + " source record");
  }
  assert.doesNotMatch(sectors, /images\.unsplash\.com\/photo-/);
  assert.match(css, /@media\s*\(max-width:\s*767px\)[\s\S]*?\.all-sectors-page \.sector-feature[\s\S]*?grid-template-columns:\s*minmax\(0,1fr\)/);
  assert.match(css, /\.all-sectors-page[\s\S]*?overflow-x:\s*clip/);
  assert.match(css, /\.all-sectors-page \.sector-media[\s\S]*?min-width:\s*0/);
});


test("sector page is genuinely edge-to-edge with balanced text and large responsive photography", () => {
  const finalFix = css.slice(css.lastIndexOf("/* RAVUNO sector page — edge-to-edge balance and contrast correction */"));
  assert.match(finalFix, /main\.all-sectors-main\s*\{[^}]*width:\s*100%\s*!important/);
  assert.match(finalFix, /main\.all-sectors-main\s*\{[^}]*padding:\s*0\s*!important/);
  assert.match(finalFix, /\.sector-feature\s*\{[^}]*width:\s*100%\s*!important/);
  assert.match(finalFix, /\.sector-media\s*\{[^}]*min-height:\s*360px/);
  assert.match(finalFix, /\.sector-media\s*\{[^}]*width:\s*100%\s*!important/);
  assert.match(finalFix, /\.all-sectors-page \.sector-copy\s*\{[^}]*padding:\s*clamp\(/);
  assert.match(finalFix, /\.sector-detail-hero\s*\{[^}]*background:\s*transparent\s*!important/);
  assert.match(finalFix, /\[data-sector-tone="2"\][\s\S]*?\.sector-detail-content[\s\S]*?color:\s*#fff\s*!important/);
  assert.match(finalFix, /@media\s*\(max-width:\s*767px\)[\s\S]*?\.sector-media\s*\{[^}]*min-height:\s*240px/);
  assert.match(finalFix, /@media\s*\(max-width:\s*767px\)[\s\S]*?\.sector-feature\s*\{[^}]*display:flex!important;[\s\S]*?flex-direction:column!important/);
});


test("development and distribution uses an expressive sector blue while its form stays pure white with charcoal text", () => {
  const section = css.slice(css.lastIndexOf("/* RAVUNO development and distribution blue treatment */"));
  assert.match(section, /\.distribution-section\s*\{[^}]*background:\s*[\s\S]*?linear-gradient/);
  assert.match(section, /\.distribution-section\s*\{[^}]*color:\s*#fff/);
  assert.match(section, /\.distribution-copy h2\s*\{[^}]*color:\s*#fff/);
  assert.match(section, /\.distribution-copy>p:not\(\.overline\)\s*\{[^}]*color:\s*rgba?\(255,255,255/);
  assert.match(section, /\.distribution-form\s*\{[^}]*background:\s*#fff/);
  assert.match(section, /\.distribution-form\s*\{[^}]*color:\s*#252b33/);
  assert.match(section, /\.distribution-form label[\s\S]*?color:\s*#252b33/);
  assert.match(section, /\.distribution-form input[\s\S]*?color:\s*#252b33/);
  assert.match(section, /\.form-heading[\s\S]*?color:\s*#252b33/);
  assert.match(section, /\.form-note[\s\S]*?color:\s*#252b33/);
});
