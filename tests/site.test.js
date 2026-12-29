import test from "node:test";
import assert from "node:assert/strict";
import {
  buildWhatsAppUrl,
  buildProductEnquiryMessage,
  buildOrderMessage,
  buildDistributorMessage,
  getInitialScrollPolicy,
  shouldShowReadMore,
  READ_MORE_THRESHOLD,
  WHATSAPP_NUMBER
} from "../app.js";
import siteContent from "../content.json" with { type: "json" };

test("WhatsApp links use the RAVUNO contact number and safely encode messages", () => {
  const url = new URL(buildWhatsAppUrl("Bonjour DOSH & RAVUNO"));
  assert.equal(WHATSAPP_NUMBER, "25764220115");
  assert.equal(url.origin + url.pathname, "https://wa.me/25764220115");
  assert.equal(url.searchParams.get("text"), "Bonjour DOSH & RAVUNO");
});

test("product enquiry messages follow the selected language", () => {
  const french = buildProductEnquiryMessage("DOSH", "600 g", "fr");
  const english = buildProductEnquiryMessage("DOSH", "600 g", "en");
  assert.match(french, /DOSH — 600 g/);
  assert.match(english, /DOSH — 600 g/);
  assert.notEqual(french, english);
});

test("order messages include only positive whole-number quantities", () => {
  const message = buildOrderMessage([
    { name: "DOSH 600 g", quantity: 2 },
    { name: "DOSH 1 kg", quantity: 0 },
    { name: "Zuri 125 g", quantity: 1.5 }
  ]);
  assert.match(message, /DOSH 600 g: 2/);
  assert.doesNotMatch(message, /DOSH 1 kg|Zuri 125 g/);
  assert.equal(buildOrderMessage([{ name: "DOSH", quantity: 0 }]), "");
});

test("distributor enquiry includes the required fields and only adds volume when supplied", () => {
  const fields = {
    contactType: "distributor",
    product: "both",
    name: "Aline",
    town: "Bujumbura",
    phone: "+25760000000",
    volume: "50 cartons"
  };
  const french = buildDistributorMessage(fields, "fr");
  const english = buildDistributorMessage(fields, "en");
  for (const value of ["Aline", "Bujumbura", "+25760000000", "50 cartons"]) {
    assert.ok(french.includes(value));
    assert.ok(english.includes(value));
  }
  assert.notEqual(french, english);
  assert.doesNotMatch(buildDistributorMessage({ ...fields, volume: "" }), /Volume|Quantité/);
});

test("fresh navigation starts at the top while hash links and history retain their positions", () => {
  assert.deepEqual(getInitialScrollPolicy({ navigationType: "navigate" }), { scrollToTop: true, scrollRestoration: "manual" });
  assert.deepEqual(getInitialScrollPolicy({ navigationType: "reload" }), { scrollToTop: true, scrollRestoration: "manual" });
  assert.deepEqual(getInitialScrollPolicy({ hash: "#footer-contact" }), { scrollToTop: false, scrollRestoration: "manual" });
  assert.deepEqual(getInitialScrollPolicy({ navigationType: "back_forward" }), { scrollToTop: false, scrollRestoration: "auto" });
});

test("Read More uses a stable text threshold", () => {
  assert.equal(READ_MORE_THRESHOLD, 320);
  assert.equal(shouldShowReadMore("Short company copy."), false);
  assert.equal(shouldShowReadMore("Company information. ".repeat(20)), true);
  assert.equal(shouldShowReadMore(null), false);
});

test("the shared manifest owns the French-first language and contact configuration", () => {
  assert.equal(siteContent.defaultLanguage, "fr");
  assert.deepEqual(siteContent.availableLanguages, ["fr", "en"]);
  assert.equal(siteContent.contacts.whatsapp, "+25764220115");
  assert.equal(siteContent.contacts.email, "info@ravunogroup.com");
});

test("the sectors hero status note has readable contrast on its light background", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /\.all-sectors-page \.sectors-hero \.sector-status-note\s*\{[^}]*color:\s*#(?:20252b|252b33|303841|142d70)\s*!important/i);
  assert.match(css, /\.all-sectors-page \.sectors-hero \.sector-status-note\s*\{[^}]*background:\s*#(?:eef2fa|f3f6fa|ffffff)\s*!important/i);
});

test("the sectors hero overrides later white-on-white shared heading styles", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /\.all-sectors-page \.all-sectors-heading\.sectors-hero h1\s*\{[^}]*color:\s*#142d70\s*!important/i);
  assert.match(css, /\.all-sectors-page \.all-sectors-heading\.sectors-hero>p\.sector-status-note\s*\{[^}]*color:\s*#303841\s*!important/i);
  assert.match(css, /\.all-sectors-page \.all-sectors-heading\.sectors-hero\s*\{[^}]*padding:\s*32px 20px 24px\s*!important/i);
});

test("the sectors hero keeps its original blue visual background while text stays readable", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  const heroFix = css.slice(css.lastIndexOf("/* Restore the original image-led sectors hero"));
  assert.match(heroFix, /background:\s*radial-gradient[\s\S]*linear-gradient/i);
  assert.match(heroFix, /\.sectors-hero:before[\s\S]*display:\s*block/i);
  assert.match(heroFix, /\.sectors-hero h1\s*\{[^}]*color:\s*#fff!important/i);
  assert.match(heroFix, /\.sector-status-note\s*\{[^}]*color:\s*#fff!important/i);
});
