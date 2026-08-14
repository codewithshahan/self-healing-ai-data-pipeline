/**
 * Standardizes dataset unique criteria by purging matching listing URLs or fingerprint hashes.
 */
export function deduplicateListings(records) {
  if (!Array.isArray(records)) return [];
  const uniqueKeys = new Set();

  return records.filter((record) => {
    const trackingKey = record.listing_url || `${record.address}|${record.city}`;

    if (uniqueKeys.has(trackingKey)) {
      return false; // Evict duplicate item from the dataset collection
    }

    uniqueKeys.add(trackingKey);
    return true;
  });
}
