import test from "node:test";
import assert from "node:assert/strict";
import { buildWhatsAppUrl, buildOrderMessage, buildDistributorMessage, WHATSAPP_NUMBER } from "../app.js";

test("WhatsApp links encode the message and use the RAVUNO number", () => {
  const url = new URL(buildWhatsAppUrl("Bonjour DOSH & RAVUNO"));
  assert.equal(url.origin + url.pathname, "https://wa.me/25764220115");
  assert.equal(url.searchParams.get("text"), "Bonjour DOSH & RAVUNO");
  assert.equal(WHATSAPP_NUMBER, "25764220115");
});

test("order message includes only positive whole-number quantities", () => {
  const message = buildOrderMessage([
    { name: "DOSH 1kg Sky Blue", quantity: 2 },
    { name: "DOSH 1kg White", quantity: 0 },
    { name: "DOSH 800g", quantity: 1.5 }
  ]);
  assert.match(message, /DOSH 1kg Sky Blue: 2/);
  assert.doesNotMatch(message, /DOSH 1kg White/);
  assert.doesNotMatch(message, /DOSH 800g/);
});

test("empty product selection does not create an enquiry", () => {
  assert.equal(buildOrderMessage([{ name: "DOSH 800g", quantity: 0 }]), "");
});

test("distributor message contains the four agreed enquiry fields", () => {
  const message = buildDistributorMessage({ name: "Amina", town: "Bujumbura", phone: "+25760000000", volume: "12" });
  assert.match(message, /Nom: Amina/);
  assert.match(message, /Ville \/ localité: Bujumbura/);
  assert.match(message, /Téléphone: \+25760000000/);
  assert.match(message, /Cartons par semaine: 12/);
});

test("all public pages declare French as their default language and have mobile viewport", async () => {
  const { readFile } = await import("node:fs/promises");
  for (const page of ["index.html", "products.html", "about.html", "distributors.html", "contact.html"]) {
    const html = await readFile(new URL(`../${page}`, import.meta.url), "utf8");
    assert.match(html, /<html lang="fr">/i, `${page} must default to French`);
    assert.match(html, /name="viewport" content="width=device-width,initial-scale=1"/i, `${page} must declare a mobile viewport`);
  }
});
test("responsive stylesheet prevents horizontal overflow and provides phone navigation layout", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /overflow-x:clip/);
  assert.match(css, /@media\s*\(max-width:\s*760px\)/);
  assert.match(css, /@media/);
  assert.match(css, /grid-template-columns:minmax\(0,1fr\)/);
});
test("product enquiry labels retain their input controls when switching language", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../products.html", import.meta.url), "utf8");
  assert.match(html, /<span data-fr="Quantité" data-en="Quantity">Quantité<\/span>\s*<input/);
  assert.doesNotMatch(html, /<label data-fr="Quantité"/);
});

test("French product names are used in French WhatsApp enquiries", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../products.html", import.meta.url), "utf8");
  assert.match(html, /data-product-fr="DOSH 1 kg – Bleu ciel"/);
  assert.match(html, /data-product-fr="DOSH 1 kg – Blanc"/);
  assert.match(html, /data-product-fr="DOSH 800 g"/);
  assert.doesNotMatch(html, /data-product="DOSH 1kg Sky Blue"/);
});


test("homepage follows a simple editorial flow without repeated contact panels", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.doesNotMatch(html, /class="feature-band"|class="closing-cta"/);
  assert.doesNotMatch(html, /Un contact direct|Direct contact|Prendre contact|Get in touch/);
  assert.match(html, /class="home-products"/);
  assert.match(html, /class="distributor-invitation"/);
});


test("site is a single editorial landing page with three simple section links", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /id="entreprise"/);
  assert.match(html, /id="dosh"/);
  assert.match(html, /id="distribution"/);
  assert.doesNotMatch(html, /href="(?:products|about|distributors|contact)\\.html"/);
  assert.doesNotMatch(html, /class="menu-toggle"|class="main-nav"/);
  assert.equal((html.match(/class="site-header"/g) || []).length, 0);
});

test("legacy page URLs redirect into the landing page rather than presenting five separate sites", async () => {
  const { readFile } = await import("node:fs/promises");
  for (const [page, anchor] of [["products.html", "#dosh"], ["about.html", "#entreprise"], ["distributors.html", "#distribution"], ["contact.html", "#distribution"]]) {
    const html = await readFile(new URL("../" + page, import.meta.url), "utf8");
    assert.ok(html.includes(anchor));
    assert.match(html, /http-equiv="refresh"/i);
  }
});
