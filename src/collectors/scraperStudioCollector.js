// src/collectors/ScraperStudioCollector.js
import { BaseCollector } from "./BaseCollector.js";

const TRIGGER_ENDPOINT = "https://api.brightdata.com/dca/trigger";
const DATASET_ENDPOINT = "https://api.brightdata.com/dca/dataset";

const POLL_INTERVAL_MS = 5000;              // how often we check in
const REQUEST_TIMEOUT_MS = 10000;           // how long ONE http call may hang
const MAX_COLLECTION_WAIT_MS = 20 * 60 * 1000; // how long the WHOLE job may take

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class ScraperStudioCollector extends BaseCollector {
  constructor() {
    super();
    this.token = process.env.BRIGHTDATA_API_TOKEN;
    this.collectorId = process.env.BRIGHTDATA_COLLECTOR_ID;

    if (!this.token || !this.collectorId) {
      throw new Error("Missing BRIGHTDATA_API_TOKEN or BRIGHTDATA_COLLECTOR_ID in your .env file.");
    }
  }

  /**
   * Fires one HTTP request with its own short timeout. This protects us
   * against a dead socket — it has nothing to do with how long the
   * overall scraping job is allowed to run.
   */
  async #request(url, options = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  async collect(url) {
    const collectionId = await this.#trigger(url);
    return this.#waitForDataset(collectionId);
  }

  async #trigger(targetUrl) {
    const triggerUrl = `${TRIGGER_ENDPOINT}?collector=${this.collectorId}&queue_next=1`;

    const response = await this.#request(triggerUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify([{ url: targetUrl, max_page: 2 }])
    });

    if ([401, 403, 407].includes(response.status)) {
      throw new Error(`Scraper Studio rejected the request credentials [HTTP ${response.status}]. Check BRIGHTDATA_API_TOKEN.`);
    }
    if (!response.ok) {
      throw new Error(`Scraper Studio trigger failed [HTTP ${response.status}]`);
    }

    const body = await response.json();
    const collectionId = body.collection_id || body.id;
    if (!collectionId) {
      throw new Error("Trigger response did not include a collection id.");
    }

    console.log(`[Scraper Studio] Job triggered. Collection ID: ${collectionId}`);
    return collectionId;
  }

  async #waitForDataset(collectionId) {
    const datasetUrl = `${DATASET_ENDPOINT}?id=${collectionId}`;
    const startedAt = Date.now();
    let lastStatus = "INITIALIZING";

    while (Date.now() - startedAt < MAX_COLLECTION_WAIT_MS) {
      const elapsedSec = Math.floor((Date.now() - startedAt) / 1000);
      process.stdout.write(`\r[Scraper Studio] ${lastStatus.padEnd(12)} elapsed: ${elapsedSec}s   `);

      let response;
      try {
        response = await this.#request(datasetUrl, {
          headers: { Authorization: `Bearer ${this.token}` }
        });
      } catch (requestError) {
        // A single request timing out or dropping is a network hiccup,
        // not a job failure — try again on the next polling pass.
        await sleep(POLL_INTERVAL_MS);
        continue;
      }

      // Auth problems are a request problem, not a "still running" state.
      // Fail immediately instead of burning the 20-minute budget on a
      // token that will never work.
      if ([401, 403, 407].includes(response.status)) {
        process.stdout.write("\n");
        throw new Error(`Scraper Studio rejected the dataset request [HTTP ${response.status}]. Check BRIGHTDATA_API_TOKEN.`);
      }

      // A brief 404 right after triggering (before the snapshot id has
      // fully registered) is normal and self-resolves within a poll or
      // two. Any other 4xx means something about the request is wrong
      // and won't fix itself by waiting, so we fail fast on those.
      if (response.status === 404 && elapsedSec < 30) {
        lastStatus = "INITIALIZING";
        await sleep(POLL_INTERVAL_MS);
        continue;
      }
      if (response.status >= 400 && response.status < 500) {
        process.stdout.write("\n");
        throw new Error(`Scraper Studio rejected the dataset request [HTTP ${response.status}]`);
      }

      // 5xx and anything else non-2xx is treated as transient — the job
      // itself is still fine, only this one poll failed.
      if (!response.ok) {
        lastStatus = "RETRYING";
        await sleep(POLL_INTERVAL_MS);
        continue;
      }

      const body = await response.json();

      // Bright Data's documented contract: a plain JSON array means the
      // snapshot is finished. Anything else — e.g. { status: "building" }
      // — means the job is still running.
      if (Array.isArray(body)) {
        process.stdout.write("\n");
        console.log(`[Scraper Studio] Collection complete. Records received: ${body.length}`);
        return body;
      }

      lastStatus = body.status ? String(body.status).toUpperCase() : "BUILDING";
      await sleep(POLL_INTERVAL_MS);
    }

    process.stdout.write("\n");
    throw new Error(`Scraper Studio job ${collectionId} did not finish within the 20-minute wait budget.`);
  }
}