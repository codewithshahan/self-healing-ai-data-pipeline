// src/pipeline/snapshot.js
import fs from "node:fs/promises";
import path from "node:path";

const snapshotDir = path.join(process.cwd(), "src", "storage", "snapshots");

function snapshotFileFor(city) {
  return path.join(snapshotDir, `snapshot_${city}.json`);
}

export async function saveSnapshot(city, records) {
  try {
    await fs.mkdir(snapshotDir, { recursive: true });
    await fs.writeFile(snapshotFileFor(city), JSON.stringify(records, null, 2), "utf8");
    return true;
  } catch (err) {
    console.error(`[Snapshot Write Failure] ${city}: ${err.message}`);
    return false;
  }
}

export async function loadSnapshot(city) {
  try {
    const rawBuffer = await fs.readFile(snapshotFileFor(city), "utf8");
    return JSON.parse(rawBuffer);
  } catch (notFoundError) {
    // First run for this city — start from an empty baseline.
    return [];
  }
}

/**
 * Drops any record we have not seen again in maxAgeDays.
 * A record missing from one run is normal (small pagination window,
 * site reordering results). A record missing for weeks is not — it is
 * safe to assume it is gone and stop carrying it forever [1].
 */

export function pruneStaleRecords(records, maxAgeDays = 30) {
  const cutoff = Date.now() - (maxAgeDays * 24 * 60 * 60 * 1000);
  return records.filter((record) => {
    const seenAt = new Date(record.captured_at).getTime();
    return Number.isFinite(seenAt) && seenAt >= cutoff;
  });
}