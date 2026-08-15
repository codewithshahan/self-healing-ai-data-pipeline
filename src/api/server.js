import express from "express";
import dotenv from "dotenv";
import { triggerRemoteScraper } from "../collectors/scraperStudio.js";
import { processRawIngestion } from "../pipeline/index.js";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

app.get("/health", (req, res) => res.json({ status: "ok" }));

// Asynchronous Trigger Endpoint Route
app.get("/api/collect", async (req, res) => {
  const baselineUrl = "https://www.har.com/houston/realestate/for_sale";
  const targetUrl = req.query.url || baselineUrl;

  try {
    const triggerReceipt = await triggerRemoteScraper(targetUrl);
    res.json(triggerReceipt);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => console.log(`Pipeline Server actively running on port: ${PORT}`));
