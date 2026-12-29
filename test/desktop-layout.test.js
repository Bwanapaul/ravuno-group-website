import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const [css, home, about, sectors] = await Promise.all(
  ["styles.css", "index.html", "about.html", "sectors.html"].map(path => readFile(new URL(path, root), "utf8"))
);

test("desktop layout tokens and explicit 768px and 1024px breakpoints are defined", () => {
  assert.match(css, /--site-container:\s*1200px/);
  assert.match(css, /--site-gutter-phone:\s*20px/);
  assert.match(css, /--site-gutter-tablet:\s*32px/);
  assert.match(css, /--site-gutter-desktop:\s*48px/);
  assert.match(css, /--section-space-phone:\s*56px/);
  assert.match(css, /--section-space-desktop:\s*96px/);
  assert.match(css, /@media\s*\(min-width:\s*768px\)/);
  assert.match(css, /@media\s*\(min-width:\s*1024px\)/);
});

test("desktop navigation is present on all three pages without changing the mobile drawer", () => {
  for (const [page, html] of [["Home", home], ["About", about], ["Sectors", sectors]]) {
    assert.match(html, /class="desktop-nav"/, page + " must have desktop navigation");
    assert.match(html, /class="drawer-toggle"/, page + " must retain its mobile menu button");
  }
  assert.match(css, /@media\s*\(min-width:\s*768px\)[\s\S]*?\.desktop-nav[\s\S]*?display:\s*flex/);
  assert.match(css, /@media\s*\(min-width:\s*768px\)[\s\S]*?\.drawer-toggle[\s\S]*?display:\s*none/);
});

test("desktop page layouts cover products, distributor form, sector grids and About content", () => {
  assert.match(css, /@media\s*\(min-width:\s*1024px\)[\s\S]*?\.product-grid[\s\S]*?grid-template-columns/);
  assert.match(css, /@media\s*\(min-width:\s*1024px\)[\s\S]*?\.distribution-content[\s\S]*?grid-template-columns/);
  assert.match(css, /@media\s*\(min-width:\s*1024px\)[\s\S]*?\.corporate-sector-grid[\s\S]*?grid-template-columns:\s*repeat\(3/);
  assert.match(css, /@media\s*\(min-width:\s*1024px\)[\s\S]*?\.about-direction-grid[\s\S]*?grid-template-columns/);
  assert.match(css, /@media\s*\(min-width:\s*1024px\)[\s\S]*?\.about-values-grid[\s\S]*?grid-template-columns:\s*repeat\(2/);
  assert.match(css, /@media\s*\(min-width:\s*1024px\)[\s\S]*?\.all-sectors-page \.sector-feature[\s\S]*?grid-template-columns/);
});

test("desktop layout has four footer columns, readable measure, focus and hover states", () => {
  assert.match(css, /@media\s*\(min-width:\s*1024px\)[\s\S]*?\.footer-main[\s\S]*?grid-template-columns:\s*repeat\(4/);
  assert.match(css, /max-width:\s*65ch/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /:hover/);
});

test("key image groups provide responsive srcset candidates", () => {
  for (const [page, html] of [["Home", home], ["About", about], ["Sectors", sectors]]) {
    assert.match(html, /\bsrcset="/, page + " images need responsive source candidates");
  }
});
