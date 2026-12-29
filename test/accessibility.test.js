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
    assert.match(html[page], /<a class="skip-link" href="#main-content"[^>]*>/);
    assert.match(html[page], /<main\b[^>]*id="main-content"[^>]*tabindex="-1"/);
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
  assert.match(app, /drawerToggle\.focus\(\)/);
  assert.match(app, /drawerToggle\.setAttribute\("aria-expanded", String\(open\)\)/);
});

test("saved language is applied before first paint without a language flash", () => {
  for (const page of pages) {
    const head = html[page].slice(0, html[page].indexOf("</head>"));
    assert.match(head, /ravunoSavedLanguage/);
    assert.match(head, /language-pending/);
  }
  assert.match(app, /let language = document\\.documentElement\\.lang === "en"/);
  assert.match(app, /localStorage\\.getItem\\("ravuno-language"\\)/);
  assert.match(app, /document\\.documentElement\\.classList\\.remove\\("language-pending"\\)/);
  assert.match(app, /language = language === "fr" \\? "en" : "fr"/);
});

test("focus is visible for keyboard users across links, buttons and form controls", () => {
  assert.match(css, /:focus-visible/);
  assert.match(css, /:where\(select,textarea\):focus-visible/);
  assert.match(css, /outline:\s*3px solid/);
  assert.match(css, /outline-offset:\s*3px/);
});

test("all primary interactive controls meet the 44px touch target minimum", () => {
  assert.match(css, /button\s*\{[^}]*min-height:\s*44px/s);
  assert.match(css, /\.language-switch\s*\{[^}]*min-width:\s*44px/s);
  assert.match(css, /\.site-header \.drawer-toggle\s*\{[^}]*min-width:\s*44px/s);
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

function relativeLuminance(hex) {
  const rgb = hex.replace("#", "").match(/.{2}/g).map(value => parseInt(value, 16) / 255);
  const linear = rgb.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}
function contrastRatio(foreground, background) {
  const values = [relativeLuminance(foreground), relativeLuminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}
test("small gold text and green action labels meet WCAG AA contrast on white", () => {
  assert.match(css, /--gold-accessible:\s*#80601c/i);
  assert.match(css, /--action-green:\s*#0b6b5f/i);
  assert.ok(contrastRatio("#80601c", "#ffffff") >= 4.5);
  assert.ok(contrastRatio("#0b6b5f", "#ffffff") >= 4.5);
});
test("the homepage has one unique top anchor and all skip links resolve to one main landmark", () => {
  assert.equal((html["index.html"].match(/id="top"/g) || []).length, 1);
  for (const page of pages) {
    assert.equal((html[page].match(/id="main-content"/g) || []).length, 1);
    assert.match(html[page], /href="#main-content"/);
  }
});

test("each page has one main heading and sector sections use second-level headings", () => {
  for (const page of pages) {
    assert.equal((html[page].match(/<h1\b/g) || []).length, 1, page);
  }
  assert.match(html["sectors.html"], /<section class="all-sector-entry"[\s\S]*?<h2/);
});
