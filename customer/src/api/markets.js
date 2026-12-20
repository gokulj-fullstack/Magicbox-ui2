import { countries, getEmojiFlag } from "countries-list";

export const destinations = Object.entries(countries)
  // Exclude the dataset's reserved and user-assigned territory codes.
  .filter(([code, entry]) => entry.currency.length && !["AC", "TA", "XK"].includes(code))
  .map(([code, { name, currency: [currency] }]) => ({
    code, name, currency, flag: getEmojiFlag(code),
    symbol: new Intl.NumberFormat("en", { style: "currency", currency })
      .formatToParts(0).find(part => part.type === "currency")?.value || currency
  }))
  .sort((a, b) => a.name.localeCompare(b.name, "en"));

const currencies = new Set(destinations.map(item => item.currency));
const cacheKey = "magix-frankfurter-inr-v1";
const hour = 3600000;
let pending;

export function parseRates(rows, now = Date.now()) {
  const quotes = new Map();
  if (!Array.isArray(rows)) throw new Error("Invalid rates response");
  for (const row of rows) {
    if (row?.base !== "INR" || !currencies.has(row.quote) || row.quote === "INR" ||
        !Number.isFinite(row.rate) || row.rate <= 0) continue;
    const date = Date.parse(row.date);
    // Allow for weekends and bank holidays, but reject stale or future quotes.
    if (!Number.isFinite(date) || date > now || now - date > 7 * 24 * hour) continue;
    if (!quotes.has(row.quote) || date > quotes.get(row.quote).date) {
      quotes.set(row.quote, { date, rate: row.rate });
    }
  }
  if (!quotes.size) throw new Error("No current exchange rates");
  return Object.fromEntries(Array.from(quotes, ([code, item]) => [code, item.rate]));
}

export async function loadRates() {
  if (pending) return pending;
  try {
    const cached = JSON.parse(localStorage.getItem(cacheKey));
    const age = Date.now() - cached?.saved;
    if (age >= 0 && age < hour) return parseRates(cached.rows);
  } catch {
    // Missing, invalid or blocked storage. Fetch directly.
  }
  pending = fetch("https://api.frankfurter.dev/v2/rates?base=INR", {
    signal: AbortSignal.timeout(10000), cache: "no-store", credentials: "omit"
  }).then(async response => {
    if (!response.ok) throw new Error("Rates unavailable");
    const rows = await response.json();
    const rates = parseRates(rows);
    try {
      localStorage.setItem(cacheKey, JSON.stringify({ saved: Date.now(), rows }));
    } catch {
      // Conversion still works without persistent storage.
    }
    return rates;
  }).finally(() => { pending = undefined; });
  return pending;
}

export function convert(amount, currency, rates) {
  const value = Number(amount ?? 0);
  if (!Number.isFinite(value)) return null;
  if (currency === "INR") return value.toFixed(2);
  if (!Number.isFinite(rates?.[currency]) || rates[currency] <= 0) return null;
  const digits = new Intl.NumberFormat("en", { style: "currency", currency })
    .resolvedOptions().maximumFractionDigits;
  return (value * rates[currency]).toFixed(digits);
}
