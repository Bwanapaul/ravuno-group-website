import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import content from "../content.json" with { type: "json" };

test("French is the default language and English is the only secondary language", () => {
  assert.equal(content.defaultLanguage, "fr");
  assert.deepEqual(content.availableLanguages, ["fr", "en"]);
  assert.equal(content.translations.fr.t003, "À propos de nous");
});

test("products and sizes are maintained in the shared content manifest", () => {
  assert.deepEqual(content.products.map(product => product.id), ["dosh", "zuri"]);
  assert.deepEqual(content.products[0].sizes.map(size => size.labelKey), ["s161", "s162", "s163"]);
  assert.deepEqual(content.products[1].sizes.map(size => size.labelKey), ["s164", "s165", "s166"]);
});

test("posters, sector photos and contacts have named data entries", () => {
  assert.equal(content.posters.length, 2);
  assert.equal(content.sectors.length, 6);
  assert.ok(content.sectors.every(sector => sector.image.startsWith("/sectors/") && sector.source.startsWith("https://")));
  assert.equal(content.contacts.whatsapp, "+25764220115");
  assert.equal(content.contacts.email, "info@ravunogroup.com");
});

test("runtime uses the shared JSON manifest and image script uses Sharp", async () => {
  const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
  const script = await readFile(new URL("../scripts/process-images.mjs", import.meta.url), "utf8");
  assert.match(app, /from "\.\/content\.json"/);
  assert.doesNotMatch(app, /translations\.js/);
  assert.match(script, /import sharp from "sharp"/);
  assert.match(script, /\.webp\(/);
});
