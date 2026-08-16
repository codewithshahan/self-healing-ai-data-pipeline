import { ScraperStudioCollector } from "./ScraperStudioCollector.js";
import { FirecrawlCollector } from "./firecrawlCollector.js";

export class CollectorFactory {
  /**
   * Instantiates a concrete data provider dynamically based on environment targets.
   * @param {string} providerType - The collector identifier string.
   */
  static create(providerType) {
    const type = String(providerType).toUpperCase();
    if (type === "SCRAPER_STUDIO") return new ScraperStudioCollector();
    if (type === "FIRECRAWL") return new FirecrawlCollector();
    throw new Error(`Factory Exception: Unsupported collector provider type [${providerType}]`);
  }
}
