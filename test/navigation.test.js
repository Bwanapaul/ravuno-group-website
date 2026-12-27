import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const pages = ["index.html", "about.html", "src/pages/index.astro"];
const expected = [
  ['index.html#top', 'data-fr="Accueil" data-en="Home"'],
  ['about.html', 'data-fr="À propos de nous" data-en="About Us"'],
  ['index.html#dosh', 'data-fr="DOSH" data-en="DOSH"'],
  ['index.html#distribution', 'data-fr="Distribution" data-en="Distribution"'],
  ['index.html#contact', 'data-fr="Contact" data-en="Contact"'],
];

test("all site pages use the same popup navigation and working destinations", async () => {
  const drawers = await Promise.all(pages.map(async path => {
    const html = await readFile(new URL(`../${path}`, import.meta.url), "utf8");
    const drawer = html.match(/<aside class="navigation-drawer"[\s\S]*?<\/aside>/)?.[0];
    assert.ok(drawer, `${path} must contain the navigation drawer`);
    return drawer;
  }));

  for (const drawer of drawers) {
    for (const [href, label] of expected) {
      assert.ok(drawer.includes(`href="${href}"`), `missing destination ${href}`);
      assert.ok(drawer.includes(label), `missing consistent label ${label}`);
    }
    assert.doesNotMatch(drawer, /Gallery|Galerie|data-gallery-nav/);
    assert.equal((drawer.match(/<a\s/g) || []).length, expected.length);
  }
  assert.equal(new Set(drawers).size, 1, "popup navigation markup must be identical on every page");
});
