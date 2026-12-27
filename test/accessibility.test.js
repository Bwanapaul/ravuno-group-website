import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const pages = ["index.html", "about.html", "sectors.html"];
const html = Object.fromEntries(await Promise.all(pages.map(async page => [page, await readFile(new URL("../" + page, import.meta.url), "utf8")])));
const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
const app = await readFile(new URL("../app.js", import.meta.url), "utf8");

test("all public pages declare French by default and expose a skip link to main", () => {
  for (const page of pages) {
    assert.match(html[page], /<html lang="fr">/i, page);
    assert.match(html[page], /<a class="skip-link" href="#main-content">/);
    assert.match(html[page], /<main\b[^>]*id="main-content"/);
  }
});

test("all public pages provide semantic header, navigation, main and footer landmarks", () => {
  for (const page of pages) {
    assert.match(html[page], /<header\b/);
    assert.match(html[page], /<nav\b[^>]*aria-label=/);
    assert.match(html[page], /<main\b/);
    assert.match(html[page], /<footer\b/);
  }
});

test("closed navigation is removed from keyboard focus and Escape restores focus", () => {
  for (const page of pages) {
    assert.match(html[page], /<aside class="navigation-drawer"[^>]*aria-hidden="true"[^>]*inert/);
  }
  assert.match(app, /drawer\.inert\s*=\s*!open/);
  assert.match(app, /event\.key === "Escape"[\s\S]*?setDrawerOpen\(false\)/);
  assert.match(app, /drawerToggle\?\.focus\(\)/);
  assert.match(app, /drawerToggle\.setAttribute\("aria-expanded", String\(open\)\)/);
});

test("language switching updates the document language but never auto-switches on load", () => {
  assert.match(app, /let language = "fr"/);
  assert.match(app, /document\.documentElement\.lang = language/);
  assert.match(app, /language = language === "fr" \? "en" : "fr"/);
  assert.doesNotMatch(app, /navigator\.language|localStorage\.getItem\([^)]*lang|matchMedia\([^)]*lang/i);
});

test("focus is visible for keyboard users across links, buttons and form controls", () => {
  assert.match(css, /:focus-visible/);
  assert.match(css, /select:focus-visible/);
  assert.match(css, /textarea:focus-visible/);
  assert.match(css, /outline:\s*3px solid/);
  assert.match(css, /outline-offset:\s*3px/);
});

test("all primary interactive controls meet the 44px touch target minimum", () => {
  assert.match(css, /button\s*\{[^}]*min-height:\s*44px/s);
  assert.match(css, /\.language-switch\s*\{[^}]*min-width:\s*44px/s);
  assert.match(css, /\.drawer-toggle\s*\{[^}]*min-width:\s*44px/s);
  assert.match(css, /\.button\s*\{[^}]*min-height:\s*48px/s);
  assert.match(css, /\.product-order-button\s*\{[^}]*min-height:\s*48px/s);
  assert.match(css, /\.distribution-form input\s*\{[^}]*min-height:\s*48px/s);
});

test("distribution form fields have explicit visible labels", () => {
  const form = html["index.html"].match(/<form id="distributor-form"[\s\S]*?<\/form>/)?.[0] || "";
  for (const id of ["dist-name", "dist-town", "dist-phone", "dist-volume"]) {
    assert.match(form, new RegExp('<label[^>]+for="' + id + '"'));
    assert.match(form, new RegExp('<input[^>]+id="' + id + '"'));
  }
});

test("text-spacing overrides can be applied without clipping content", () => {
  assert.match(css, /overflow-wrap:\s*break-word/);
  assert.match(css, /max-width:\s*100%/);
  assert.match(css, /@media\s*\(max-width:\s*760px\)/);
  assert.match(css, /:focus-visible/);
});
