// src/cli/trackTexas.js
import readline from "node:readline/promises";
import dotenv from "dotenv";
import { CollectorFactory } from "../collectors/CollectorFactory.js";
import { cityRegistry, DatasetAdapter, filterByBedrooms } from "../pipeline/adapters.js";
import { processRawIngestion } from "../pipeline/index.js";
import { loadSnapshot, saveSnapshot } from "../pipeline/snapshot.js";
import { computeHistoricalDelta } from "../pipeline/compare.js";
import { classifySystemEvents } from "../pipeline/classify.js";

dotenv.config();

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

function formatMoney(amount) {
  return `$${Number(amount).toLocaleString()}`;
}

function movementIcon(percentChange) {
  if (percentChange > 0) return "📈";
  if (percentChange < 0) return "📉";
  return "➖";
}

async function main() {
  console.log("======================================================================");
  console.log("                     TEXAS REAL ESTATE PRICE TRACKER                  ");
  console.log("======================================================================");
  console.log("1) Houston");
  console.log("2) Dallas");
  const cityChoice = await rl.question("Select a city (1-2): ");
  const city = cityRegistry[cityChoice.trim()];

  if (!city) {
    console.error("Invalid selection.");
    rl.close();
    process.exit(1);
  }

  console.log("\nBedroom filter:");
  console.log("1) 2 bedrooms");
  console.log("2) 3 bedrooms");
  console.log("3) Any");
  const bedroomChoice = await rl.question("Select a filter (1-3): ");
  const bedrooms = { 1: 2, 2: 3, 3: "any" }[bedroomChoice.trim()] ?? "any";

  console.log(`\n[Tracker] City: ${city.name}`);
  console.log(`[Tracker] Bedroom filter: ${bedrooms}`);

  try {
    const baseline = await loadSnapshot(city.key);
    console.log(`[Tracker] Loaded ${baseline.length} record(s) from ${city.key}'s previous snapshot.`);

    const provider = process.env.COLLECTOR_PROVIDER || "SCRAPER_STUDIO";
    const collector = CollectorFactory.create(provider);

    const rawData = await collector.collect(city.url);
    console.log(`[Tracker] Raw records received: ${rawData.length}`);

    const standardized = DatasetAdapter.transform(rawData, city.key);
    const processed = processRawIngestion(standardized);
    console.log("[Tracker] Pipeline telemetry:", processed.telemetry);

    const filtered = filterByBedrooms(processed.data, bedrooms);
    console.log(`[Tracker] Records after bedroom filter: ${filtered.length}`);

    if (filtered.length === 0) {
      console.warn("[Tracker] Nothing left after filtering. Nothing to compare or save.");
      return;
    }

    const deltas = computeHistoricalDelta(baseline, filtered);
    const events = classifySystemEvents(deltas);

    console.log("\n----------------------------------------------------------------------");
    console.log(`   ${city.name.toUpperCase()} — FIRST ${Math.min(10, filtered.length)} RECORDS`);
    console.log("----------------------------------------------------------------------");

    for (const record of filtered.slice(0, 10)) {
      const previous = baseline.find((item) => item.id === record.id);
      console.log(`  [${record.id}] ${record.label}`);
      console.log(`    Price: ${formatMoney(record.value)}  |  Beds: ${record.metadata.bedrooms ?? "?"}  |  Status: ${record.metadata.listing_status ?? "unknown"}`);
      if (previous) {
        const change = record.value - previous.value;
        const percent = previous.value ? (change / previous.value) * 100 : 0;
        console.log(`    Previous: ${formatMoney(previous.value)}  ${movementIcon(percent)} ${change >= 0 ? "+" : ""}${formatMoney(change)} (${percent.toFixed(2)}%)`);
      } else {
        console.log("    Previous: [no baseline yet]");
      }
    }

    console.log("\n----------------------------------------------------------------------");
    console.log(`   CREATED: ${deltas.created.length}  |  UPDATED: ${deltas.updated.length}  |  REMOVED: ${deltas.removed.length}`);
    console.log("----------------------------------------------------------------------");

    for (const event of events) {
      console.log(`  [${event.severity}] ${event.type}: ${event.message}`);
    }

    const merged = new Map(baseline.map((item) => [item.id, item]));
    for (const record of filtered) {
      merged.set(record.id, record);
    }
    await saveSnapshot(city.key, [...merged.values()]);
    console.log(`\n[Tracker] Snapshot saved: snapshot_${city.key}.json`);
  } catch (error) {
    console.error(`\n[Tracker Error] ${error.message}`);
  } finally {
    rl.close();
  }
}

main();