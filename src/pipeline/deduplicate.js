/**
 * Filters out duplicate records from the collection using our unique identifier.
 */
export function deduplicateCollection(records) {
  if (!Array.isArray(records)) return [];
  const uniqueKeys = new Set();

  return records.filter((record) => {
    if (uniqueKeys.has(record.id)) return false;
    uniqueKeys.add(record.id);
    return true;
  });
}
