import { normalizeCollection } from "./normalize.js";
import { deduplicateCollection } from "./deduplicate.js";
import { validateCollection } from "./validate.js";

/**
 * Runs raw extraction arrays through our universal processing middle tier.
 */
export function processRawIngestion(rawData) {
  const normalized = normalizeCollection(rawData);
  const unique = deduplicateCollection(normalized);
  const validationReport = validateCollection(unique);

  const cleanRecords = validationReport.filter(item => item.valid).map(item => item.record);
  const quarantineRecords = validationReport.filter(item => !item.valid);

  return {
    pipeline_state: quarantineRecords.length > 0 ? "WARNING" : "HEALTHY",
    telemetry: {
      raw_processed: normalized.length,
      purged_duplicates: normalized.length - unique.length,
      passed_compliance: cleanRecords.length,
      failed_compliance: quarantineRecords.length
    },
    data: cleanRecords,
    quarantine: quarantineRecords
  };
}
