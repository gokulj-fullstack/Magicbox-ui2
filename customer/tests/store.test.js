import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { collectionImage, CATEGORIES_FALLBACK, getShopSettings } from "../src/data/storeData.js";
import { destinations, loadRates, parseRates, convert } from "../src/api/markets.js";

test("local homepage content is independent of optional checkout settings", () => {
  const local = getShopSettings();
  assert.equal(local.occasions.length, 11);
  assert.equal(local.benefits.length, 4);
  assert.ok(local.benefits.every(item => item.title && item.description));
  const updated = getShopSettings({ occasions: [], benefits: null, standard_shipping_fee: 10 });
  assert.deepEqual(updated.occasions, local.occasions);
  assert.deepEqual(updated.benefits, local.benefits);
  assert.equal(updated.standard_shipping_fee, 10);
});

test("local images exist and remain mapped by slug after sorting and filtering", () => {
  const rows = CATEGORIES_FALLBACK.filter(item => item.slug !== "plush")
    .sort((a, b) => b.slug.localeCompare(a.slug));
  for (const { slug, image } of rows) {
    assert.equal(collectionImage({ slug }), image);
  }
  for (const item of [...CATEGORIES_FALLBACK, {}]) {
    assert.ok(existsSync(new URL("../public" + collectionImage(item), import.meta.url)));
  }
});

test("collection image precedence survives reorder, filter and missing images", () => {
  const rows = [{slug:"plush"}, {slug:"custom", image:"/media/item.jpg"}, {slug:"unknown"}];
  const expected = new Map([["plush", "/images/collections/plush.webp"],
    ["custom", "/media/item.jpg"], ["unknown", "/images/collection-default.svg"]]);
  for (const row of [...rows.reverse(), ...rows.filter(item => item.image).sort((a,b) => a.slug.localeCompare(b.slug))]) {
    assert.equal(collectionImage(row), expected.get(row.slug));
  }
  assert.equal(collectionImage({slug:"soft-toys"}), expected.get("plush"));
  assert.equal(collectionImage({slug:"plush", image:" /media/new.jpg "}), "/media/new.jpg");
  assert.equal(collectionImage({slug:"unknown", image:null}), expected.get("unknown"));
});

test("country mappings, currency metadata and flags", () => {
  assert.equal(destinations.length, 248);
  assert.equal(new Set(destinations.map(item => item.code)).size, 248);
  for (const entry of destinations) {
    assert.match(entry.code, /^[A-Z]{2}$/);
    assert.match(entry.currency, /^[A-Z]{3}$/);
    assert.ok(entry.symbol && entry.name);
    assert.equal(entry.flag, String.fromCodePoint(...[...entry.code].map(c => c.charCodeAt(0) + 127397)));
  }
  for (const [code, currency] of Object.entries({IN:"INR", US:"USD", GB:"GBP", DE:"EUR", JP:"JPY"})) {
    const entry = destinations.find(item => item.code === code);
    assert.equal(entry.currency, currency);
    assert.ok(entry.symbol && entry.flag && entry.name);
  }
});

test("reject missing, stale and invalid quotes, keep latest date", () => {
  const now = Date.parse("2026-01-20");
  const row = {base:"INR", quote:"USD", date:"2026-01-20", rate:2};
  for (const change of [{rate:0}, {rate:-1}, {date:"2025-12-01"}, {base:"EUR"}, {date:"invalid"}]) {
    assert.throws(() => parseRates([{...row, ...change}], now));
  }
  const rates = parseRates([row, {...row, date:"2026-01-19", rate:3}], now);
  assert.equal(convert(5, "USD", rates), "10.00");
  assert.equal(convert(5, "EUR", rates), null);
  assert.equal(convert(5, "INR", {}), "5.00");
});

test("cache, concurrent loads, expiry and provider failure", async t => {
  let saved;
  Object.defineProperty(globalThis, "localStorage", {configurable:true, value:{
    getItem: () => saved, setItem: (_, data) => { saved = data; }
  }});
  t.after(() => delete globalThis.localStorage);
  const fetcher = t.mock.method(globalThis, "fetch", async () =>
    Response.json([{base:"INR", quote:"JPY", date:new Date().toISOString(), rate:3}]));
  const [rates] = await Promise.all([loadRates(), loadRates()]);
  assert.equal(convert(2, "JPY", rates), "6");
  await loadRates();
  assert.equal(fetcher.mock.callCount(), 1);
  const start = JSON.parse(saved).saved;
  const clock = t.mock.method(Date, "now", () => start + 3599999);
  await loadRates();
  assert.equal(fetcher.mock.callCount(), 1);
  clock.mock.mockImplementation(() => start + 3600000);
  fetcher.mock.mockImplementation(async () => new Response(null,{status:503}));
  await assert.rejects(loadRates(), /unavailable/);
});
