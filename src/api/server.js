import express from "express";
import dotenv from "dotenv";
import { getAdaptedMockSource } from "../collectors/mock.js";
import { processRawIngestion } from "../pipeline/index.js";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

app.get("/api/pipeline/test-mock", (req, res) => {
  const source = req.query.source; // har, yahoo, or remoteok
  const adaptedPayload = getAdaptedMockSource(source);

  if (!adaptedPayload) {
    return res.status(400).json({ error: "Invalid source flag configuration." });
  }

  try {
    const processingResult = processRawIngestion(adaptedPayload);
    res.json({
      status: "success",
      pipeline_telemetry: processingResult.telemetry,
      results: processingResult.data
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => console.log(`Pipeline server online on port: ${PORT}`));
