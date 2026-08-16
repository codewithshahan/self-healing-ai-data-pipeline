import { BaseCollector } from "./BaseCollector.js";

/**
 * Alternative Web Crawler Provider Class to demonstrate architecture multi-vendor capabilities.
 */
export class FirecrawlCollector extends BaseCollector {
  async collect(url) {
    // If you switch configuration keys, this block instantly replaces Bright Data with zero pipeline impact
    throw new Error("Firecrawl Infrastructure Pipeline Placeholder. Activate via configuration parameters.");
  }
}
