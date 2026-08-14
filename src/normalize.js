/**
 * Sanitizes and extracts numeric primitives from raw string fields.
 */
export function toNumber(value) {
  if (value === null || value === undefined) return null;

  const cleaned = String(value)
    .replace(/,/g, "")
    .replace(/[^0-9.]/g, "");

  if (!cleaned) return null;

  const number = Number(cleaned);
  return Number.isFinite(number) ? number : null;
}

/**
 * Maps an individual incoming extraction token to our internal canonical model structure.
 */
export function normalizeListing(record, index) {
  return {
    id: record.id ?? record.mls_number ?? `property-${index + 1}`,
    address: typeof record.address === "string" ? record.address.replace(/\s+/g, " ").trim() : null,
    city: typeof record.city === "string" ? record.city.trim() : null,
    state: typeof record.state === "string" ? record.state.trim() : null,
    price: toNumber(record.price),
    bedrooms: toNumber(record.bedrooms),
    bathrooms: toNumber(record.bathrooms) ?? toNumber(record.bathrooms_full),
    square_feet: toNumber(record.square_feet),
    listing_url: typeof record.listing_url === "string" ? record.listing_url.trim() : record.url?.trim() ?? null
  };
}

export function normalizeListings(records) {
  if (!Array.isArray(records)) return [];
  return records.map((record, index) => normalizeListing(record, index));
}
