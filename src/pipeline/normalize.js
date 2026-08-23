/**
 * Strips formatting artifacts and typecasts values to strict numeric floats.
 */
export function toNumber(value) {
  if (value === null || value === undefined) return null;
  const cleaned = String(value).replace(/,/g, "").replace(/[^0-9.]/g, "");
  if (!cleaned) return null;
  const number = Number(cleaned);
  return Number.isFinite(number) ? number : null;
}

/**
 * Normalizes an individual raw payload token into our unified application envelope.
 */
export function normalizeRecord(record, index) {
  return {
    id: record.id ?? `entity-${index + 1}`,
    value: toNumber(record.value),
    label: typeof record.label === "string" ? record.label.replace(/\s+/g, " ").trim() : "Untitled Entry",
    metadata: record.metadata && typeof record.metadata === "object" ? record.metadata : {},
    captured_at: new Date().toISOString()
  };
}
export function normalizeCollection(records) {
  if (!Array.isArray(records)) return [];
  return records.map((record, index) => normalizeRecord(record, index));
}
