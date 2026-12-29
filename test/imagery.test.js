import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const index = await readFile(new URL("../index.html", import.meta.url), "utf8");
const sectors = await readFile(new URL("../sectors.html", import.meta.url), "utf8");

test("homepage sector cards use local WebP files with explicit intrinsic dimensions", () => {
  const cards = [...index.matchAll(/<a class="sector-card"[\\s\\S]*?<\\/a>/g)].map(match => match[0]);
  assert.equal(cards.length, 6);
  for (const card of cards) {
    assert.match(card, /<picture[\\s\\S]*?<\\/picture>/);
    assert.match(card, /<img[^>]+src="\\/sectors\\/[a-z-]+\\.webp"[^>]+width="\\d+"[^>]+height="\\d+"[^>]+alt="[^"]+"/);
    assert.match(card, /loading="lazy"/);
    assert.doesNotMatch(card, /images\\.unsplash\\.com/);
  }
});

test("sector detail sections use their matching local WebP image and accurate alt text", () => {
  const sections = [...sectors.matchAll(/<section class="all-sector-entry"[\\s\\S]*?(?=<section class="all-sector-entry"|<\\/main>)/g)].map(match => match[0]);
  assert.equal(sections.length, 6);
  for (const section of sections) {
    assert.match(section, /src="\\/sectors\\/[a-z-]+\\.webp"/);
    assert.match(section, /width="\\d+" height="\\d+"/);
    assert.match(section, /alt="[^"]+" data-i18n-alt=/);
    assert.doesNotMatch(section, /images\\.unsplash\\.com/);
  }
  assert.match(sections[0], /fetchpriority="high"/);
  for (const section of sections.slice(1)) assert.match(section, /loading="lazy"/);
});

test("the sector page preloads only its first local WebP hero image", () => {
  const head = sectors.slice(0, sectors.indexOf("</head>"));
  assert.match(head, /<link rel="preload" as="image" href="\\/sectors\\/manufacturing\\.webp" fetchpriority="high"/);
  assert.equal((head.match(/rel="preload" as="image"/g) || []).length, 1);
});

test("the homepage preloads its real headquarters hero, not a below-fold product", () => {
  const head = index.slice(0, index.indexOf("</head>"));
  assert.match(head, /rel="preload" as="image" href="\/file_00000000db54921183a967b781807ccb\.png" fetchpriority="high"/);
  assert.doesNotMatch(index, /product-photo-slot"><img[^>]+fetchpriority="high"/);
});

test("all homepage images retain descriptive alternative text", () => {
  const images = [...index.matchAll(/<img\b[^>]*>/g)].map(match => match[0]);
  for (const img of images) assert.match(img, /\balt="[^"]+"/);
});

test("sector image alternative text follows the selected French or English language", async () => {
  const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
  const content = JSON.parse(await readFile(new URL("../content.json", import.meta.url), "utf8"));
  for (const html of [index, sectors]) {
    const keys = [...html.matchAll(/data-i18n-alt="([^"]+)"/g)].map(match => match[1]);
    assert.ok(keys.length > 0);
    for (const key of keys) {
      assert.ok(content.translations.fr[key] !== undefined, "missing French alt text: " + key);
      assert.ok(content.translations.en[key] !== undefined, "missing English alt text: " + key);
    }
  }
  assert.match(app, /querySelectorAll\("\[data-i18n-alt\]"\)/);
  assert.match(app, /node\.alt\s*=\s*value/);
});


test("every shipped page has review noindex and the correct browser theme color", async () => {
  const pages = [
    ["index.html", "#ffffff"],
    ["about.html", "#142d70"],
    ["sectors.html", "#142d70"],
    ["contact.html", "#142d70"],
    ["distributors.html", "#142d70"],
    ["products.html", "#142d70"]
  ];
  for (const [path, theme] of pages) {
    const html = await readFile(new URL("../" + path, import.meta.url), "utf8");
    assert.match(html, /<meta\s+name="robots"\s+content="noindex, nofollow"\s*\/?\s*>/i, path + " must stay out of search indexes on review");
    assert.ok(html.includes(`<meta name="theme-color" content="${theme}">`), path + " theme color");
  }
  const astro = await readFile(new URL("../src/pages/index.astro", import.meta.url), "utf8");
  assert.match(astro, /<meta\s+name="robots"\s+content="noindex, nofollow"/i);
  assert.match(astro, /<meta\s+name="theme-color"\s+content="#ffffff"/i);
});
