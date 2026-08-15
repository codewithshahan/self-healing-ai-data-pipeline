import express from "express";
import dotenv from "dotenv";
import { saveSnapshot, loadSnapshot } from "../pipeline/snapshot.js";
import { computeHistoricalDelta } from "../pipeline/compare.js";
import { classifySystemEvents } from "../pipeline/classify.js";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

app.post("/api/events", async (req, res) => {
  const incomingRecords = req.body.records;

  if (!Array.isArray(incomingRecords)) {
    return res.status(400).json({ error: "Invalid Payload." });
  }

  try {
    const historicalBaseline = await loadSnapshot();
    const deltaAnalysis = computeHistoricalDelta(historicalBaseline, incomingRecords);
    
    // Classify calculated changes into structured system events and risk profiles
    const structuredAlertsTimeline = classifySystemEvents(deltaAnalysis);

    await saveSnapshot(incomingRecords);

    // Filter to isolate the single highest severity event currently active in the stream
    const criticalAnomaly = structuredAlertsTimeline.find(event => event.severity === "CRITICAL");

    if (criticalAnomaly) {
      return res.json({
        severity: "CRITICAL",
        message: `${criticalAnomaly.details.label} lost ${Math.abs(criticalAnomaly.details.percent_change)}% of its value.`,
        timeline: structuredAlertsTimeline
      });
    }

    res.json({
      severity: "HEALTHY",
      message: "Ingestion finalized with no critical anomalies registered.",
      timeline: structuredAlertsTimeline
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => console.log(`Event Classification server active on port: ${PORT}`));
