import express from "express";
import dotenv from "dotenv";
import { saveSnapshot, loadSnapshot } from "../pipeline/snapshot.js";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

app.get("/health", (req, res) => res.json({ status: "ok" }));

// Snapshot Persistence Verification Route
app.post("/api/pipeline/snapshot-test", async (req, res) => {
  const rawPayload = req.body.records;

  if (!Array.isArray(rawPayload)) {
    return res.status(400).json({ error: "Invalid Request: Input must be a 'records' array." });
  }

  try {
    // Self-contained inline adapter map to keep things simple for testing
    const processedData = rawPayload.map((item, idx) => {
      // Pull value metrics from either 'price', 'salary', or standard 'value' keys on the fly
      const rawValue = item.value ?? item.price ?? item.salary;
      const cleanedValue = String(rawValue || "").replace(/[^0-9.]/g, "");
      
      return {
        id: item.id ?? item.symbol ?? item.job_id ?? `entity-${idx + 1}`,
        value: cleanedValue ? Number(cleanedValue) : null,
        label: item.label ?? item.address ?? item.title ?? "Untitled Entry",
        captured_at: new Date().toISOString()
      };
    });

    // Inline safety validation check
    const validData = processedData.filter(item => item.id && item.value > 0);

    if (validData.length === 0) {
      return res.status(422).json({ error: "No valid data survived local validation." });
    }

    // Commit the dataset directly to the snapshot disk file
    await saveSnapshot(validData);

    // Immediately read from disk to verify persistence integrity
    const diskRecords = await loadSnapshot();

    res.json({
      status: "success",
      message: "Data snapshot successfully verified and persisted to disk.",
      records_saved: diskRecords.length,
      disk_payload: diskRecords
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => console.log(`Pipeline Server running on port: ${PORT}`));
