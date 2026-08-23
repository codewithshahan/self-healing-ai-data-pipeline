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