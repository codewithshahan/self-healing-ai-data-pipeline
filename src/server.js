import express from "express";
import dotenv from "dotenv";
import { runIngestionPipeline } from "./pipeline.js";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.get("/api/listings", async (req, res) => {
  try {
    const executionSummary = await runIngestionPipeline();
    let listings = executionSummary.data;

    const maxPrice = Number(req.query.maxPrice);
    const bedrooms = Number(req.query.bedrooms);

    if (Number.isFinite(maxPrice)) {
      listings = listings.filter(item => item.price <= maxPrice);
    }
    if (Number.isFinite(bedrooms)) {
      listings = listings.filter(item => item.bedrooms >= bedrooms);
    }

    res.json({
      count: listings.length,
      telemetry: executionSummary.summary,
      results: listings
    });

  } catch (error) {
    res.status(500).json({ error: "Failed to process internal data pipeline." });
  }
});

app.listen(PORT, () => {
  console.log(`Pipeline API server executing actively at: http://localhost:${PORT}`);
});
