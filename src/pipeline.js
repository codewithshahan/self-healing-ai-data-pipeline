import fs from "node:fs/promises";
import path from "node:path";
import { normalizeListings } from "./normalize.js";
import { deduplicateListings } from "./deduplicate.js";
import { validateListings } from "./validate.js";

/**
 * Orchestrates local file extraction, maps fields, filters entries, and compiles data quality telemetry.
 */
export async function runIngestionPipeline() {
  const filePath = path.join(process.cwd(), "data", "listings.json");
  
  try {
    const fileContent = await fs.readFile(filePath, "utf8");
    const parsedData = JSON.parse(fileContent);

    const normalized = normalizeListings(parsedData);
    const unique = deduplicateListings(normalized);
    const validationReport = validateListings(unique);

    const validRecords = validationReport.filter(item => item.valid).map(item => item.listing);
    const rejectedRecords = validationReport.filter(item => !item.valid);

    return {
      health_state: rejectedRecords.length > 0 ? "WARNING" : "HEALTHY",
      summary: {
        raw_count: normalized.length,
        purged_duplicates: normalized.length - unique.length,
        passed_checks: validRecords.length,
        failed_checks: rejectedRecords.length
      },
      data: validRecords,
      quarantine: rejectedRecords
    };

  } catch (err) {
    console.error(`[Pipeline Process Failure] Ingestion aborted: ${err.message}`);
    throw err;
  }
}
