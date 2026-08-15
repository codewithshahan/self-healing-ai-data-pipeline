import fs from "node:fs/promises";
import path from "node:path";

const snapshotDir = path.join(process.cwd(), "src", "storage", "snapshots");
const snapshotFile = path.join(snapshotDir, "latest_snapshot.json");

/**
 * Commits a processed canonical dataset directly onto our local disk storage.
 */
export async function saveSnapshot(records) {
  try {
    await fs.mkdir(snapshotDir, { recursive: true });
    await fs.writeFile(snapshotFile, JSON.stringify(records, null, 2), "utf8");
    return true;
  } catch (err) {
    console.error(`[Snapshot Write Failure] Disk IO stalled: ${err.message}`);
    return false;
  }
}

/**
 * Loads the previous historical baseline snapshot array back into system memory.
 */
export async function loadSnapshot() {
  try {
    const rawBuffer = await fs.readFile(snapshotFile, "utf8");
    return JSON.parse(rawBuffer);
  } catch (notFoundError) {
    // Return a clean fallback array if this is the initial project execution pass
    return [];
  }
}
