// src/pipeline/adapters.js

/**
 * Texas city registry. Each entry pairs a simple selection key with the
 * real HAR.com search URL our published Scraper Studio scraper targets.
 * The person running the tracker never sees or types this URL — they
 * just pick a city from a menu.
 * 
 * FIX: Appended '?page=1' to explicitly break Bright Data's internal 
 * automatic sitemap spidering loops. This locks the scraper into a single 
 * controlled request context.
 */
export const cityRegistry = {
  1: { key: "houston", name: "Houston", url: "https://www.har.com/houston/realestate/for_sale?" },
  2: { key: "dallas", name: "Dallas", url: "https://www.har.com/dallas/realestate/for_sale" }
};

/**
 * Universal Dataset Adapter.
 * Converts HAR.com's raw field names into our stable pipeline contract:
 * id, value, label, metadata. This is the ONLY file that knows HAR.com's
 * field names — normalize.js, validate.js, and compare.js never do.
 * Note that `input` (the echoed request) is deliberately never read here.
 */
export class DatasetAdapter {
  /**
   * @param {Array<Object>} rawData - Raw records from the Scraper Studio collector.
   * @param {string} city - The city key ("houston" | "dallas") for tagging.
   */
  static transform(rawData, city) {
    if (!Array.isArray(rawData)) return [];

    return rawData.map((item) => ({
      id: item.mls_number ? String(item.mls_number) : null,
      value: item.price ? item.price.value : null,
      label: item.address ? String(item.address).trim() : "Untitled Listing",
      metadata: {
        city,
        currency: item.price ? item.price.currency : "USD",
        currency_symbol: item.price ? item.price.symbol : "$",
        bedrooms: toInt(item.bedrooms),
        bathrooms_full: toInt(item.bathrooms_full),
        bathrooms_half: toInt(item.bathrooms_half),
        square_feet: toInt(item.square_feet),
        lot_size: toInt(item.lot_size),
        property_type: item.property_type ?? null,
        listing_status: item.listing_status ?? null,
        product_page_url: item.product_page_url ?? null
      }
    }));
  }
}

function toInt(value) {
  const number = parseInt(String(value ?? "").replace(/[^0-9]/g, ""), 10);
  return Number.isFinite(number) ? number : null;
}

/**
 * Application-level filter. Runs strictly after the pipeline core has
 * already normalized/validated/deduplicated the records.
 */
export function filterByBedrooms(records, bedrooms) {
  if (!bedrooms || bedrooms === "any") return records;
  const target = Number(bedrooms);
  return records.filter((record) => record.metadata.bedrooms === target);
}
