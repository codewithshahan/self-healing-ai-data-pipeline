import express from "express";
import readline from "node:readline/promises";
import dotenv from "dotenv";
import { cityRegistry, DatasetAdapter } from "../pipeline/adapters.js";
import { ScraperStudioCollector } from "../collectors/ScraperStudioCollector.js";
import { processRawIngestion } from "../pipeline/index.js";
import { loadSnapshot, saveSnapshot } from "../pipeline/snapshot.js";
import { computeHistoricalDelta } from "../pipeline/compare.js";
import { classifySystemEvents } from "../pipeline/classify.js";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

app.get("/health", (req, res) => res.json({ status: "healthy" }));

// REST API Sync Endpoint for external systems / AI Agents
app.post("/api/tracker/:city/sync", async (req, res) => {
  const cityKey = req.params.city.toLowerCase();
  const cityConfig = cityRegistry[cityKey];

  if (!cityConfig) {
    return res.status(400).json({ error: `Unsupported city selector: [${cityKey}]` });
  }

  try {
    const collector = new ScraperStudioCollector();
    const rawData = await collector.collect(cityConfig.url, 2);
    const adaptedData = DatasetAdapter.transform(rawData);
    const pipelineResult = processRawIngestion(adaptedData);

    const historicalBaseline = await loadSnapshot(cityConfig.name);
    const deltas = computeHistoricalDelta(historicalBaseline, pipelineResult.data);
    const activeAlerts = classifySystemEvents(deltas);

    await saveSnapshot(cityConfig.name, pipelineResult.data);

    return res.json({
      status: "success",
      city: cityConfig.name,
      telemetry: pipelineResult.telemetry,
      deltas: {
        created: deltas.created.length,
        updated: deltas.updated.length,
        removed: deltas.removed.length
      },
      alerts: activeAlerts
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// Start Express and launch the CLI interface side-by-side
const server = app.listen(PORT, async () => {
  console.log(`Pipeline Sync Gateway listening on port: ${PORT}`);
  await runTrackerCLI();
});

// Interactive Terminal App
async function runTrackerCLI() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  console.log(`\n======================================================================`);
  console.log(`                 TEXAS REAL ESTATE PRICE COMPARISON TRACKER            `);
  console.log(`======================================================================`);
  console.log(`Select a target Texas city to monitor:`);
  console.log(`1) Houston, TX`);
  console.log(`2) Dallas, TX`);
  console.log(`----------------------------------------------------------------------`);

  const cityChoice = await rl.question("Select city (1-2):\n> ");
  const cityKey = cityChoice === "1" ? "houston" : cityChoice === "2" ? "dallas" : null;
  const city = cityRegistry[cityKey];

  if (!city) {
    console.error("❌ Invalid selection parameter. Exiting.");
    rl.close();
    server.close();
    process.exit(1);
  }

  console.log(`\nSelect bedroom filtering parameter:`);
  console.log(`2) 2 Bedrooms`);
  console.log(`3) 3 Bedrooms`);
  console.log(`a) Any / No Filter`);
  console.log(`----------------------------------------------------------------------`);
  
  const bedChoice = await rl.question("Select option (2, 3, or a):\n> ");
  const filterBeds = bedChoice === "a" ? null : Number(bedChoice);

  console.log(`\n[Pipeline] Bootstrap City : ${city.name}`);
  if (filterBeds) {
    console.log(`[Pipeline] Filtering to   : ${filterBeds} Bedrooms`);
  }

  try {
    // 1. Fetch historical snapshot baseline from dynamic disk storage
    const historicalBaseline = await loadSnapshot(city.name);
    console.log(`[Storage] Loaded ${historicalBaseline.length} records for ${city.name} baseline snapshot.`);

    // 2. Fetch live data programmatically via our programmatic collector
    const collector = new ScraperStudioCollector();
    const rawData = await collector.collect(city.url, 2);
    console.log(`[Ingest] Raw cloud records retrieved: ${rawData.length}`);

    // 3. Transform deeply nested playground fields into stable Data Contract keys
    const adaptedData = DatasetAdapter.transform(rawData);

    // 4. Run data through our universal typecasting and validation filters
    const pipelineResult = processRawIngestion(adaptedData);

    // 5. Apply bedroom filters in the Application Layer
    let targetRecords = pipelineResult.data;
    if (filterBeds !== null) {
      targetRecords = targetRecords.filter(item => item.metadata?.bedrooms === filterBeds);
    }

    // Slice display results to top 10 for terminal cleanliness
    const displayRecords = targetRecords.slice(0, 10);
    console.log(`[Pipeline] Normalized and narrowed view to first ${displayRecords.length} records.`);

    if (displayRecords.length === 0) {
      console.warn(`⚠️ [Warning] No valid records survived validation. Check parser selectors.`);
      rl.close();
      server.close();
      process.exit(0);
    }

    // 6. Compute mutations across lifecycle boundaries and calculate delta changes in O(N)
    const deltas = computeHistoricalDelta(historicalBaseline, displayRecords);

    // 7. Render Split-Screen Console Dashboard
    console.log(`\n======================================================================`);
    console.log(`               LIVE METRIC SHIFT & PRICE CHANGE ANALYSIS               `);
    console.log(`======================================================================`);
    
    // Part A: Value Mutations (Price drops or rises)
    console.log(`▲ ACTIVE VALUE MUTATIONS (PRICE CHANGED):`);
    console.log(`----------------------------------------------------------------------`);
    let mutationCount = 0;
    
    for (const record of displayRecords) {
      const match = historicalBaseline.find(item => item.id === record.id);
      if (match && record.value !== match.value) {
        const delta = record.value - match.value;
        const percentChange = ((delta / match.value) * 100).toFixed(2);
        mutationCount++;

        console.log(`   [MLS: ${record.id}] Price Shift: ${delta >= 0 ? '📈 +' : '📉 '}$${delta.toLocaleString()} (${percentChange}%)`);
        console.log(`   Current Valuation  : $${record.value.toLocaleString()}`);
        console.log(`   Previous Valuation : $${match.value.toLocaleString()}`);
        console.log(`   Listing Address    : ${record.label}`);
        console.log(`   ------------------------------------------------------------------`);
      }
    }

    if (mutationCount === 0) {
      console.log(`   (No price fluctuations detected since the previous collection run.)`);
      console.log(`   ------------------------------------------------------------------`);
    }

    // Part B: Stable and Idle Listings
    console.log(`\n■ STABLE BASELINE LISTINGS (IDLE):`);
    console.log(`----------------------------------------------------------------------`);
    for (const record of displayRecords) {
      const match = historicalBaseline.find(item => item.id === record.id);
      if (!match || record.value === match.value) {
        console.log(`   • [MLS: ${record.id}] Stable Price: $${record.value.toLocaleString()} | ${record.label}`);
      }
    }
    console.log(`======================================================================`);

    // 8. Merge active records and save today's array as tomorrow's baseline reference snapshot file
    const baselineMap = new Map(historicalBaseline.map(item => [item.id, item]));
    for (const record of displayRecords) {
      baselineMap.set(record.id, record);
    }
    await saveSnapshot(city.name, [...baselineMap.values()]);
    console.log(`[Storage] Snapshot successfully committed to snapshot_${city.name.toLowerCase()}.json`);
    console.log(`\n🎉 Ingestion cycle completed successfully.\n`);

  } catch (error) {
    console.error(`\n❌ [Fatal Exception] Pipeline failed: ${error.message}`);
  } finally {
    rl.close();
    server.close();
    process.exit(0);
  }
}