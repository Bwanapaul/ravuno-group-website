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
