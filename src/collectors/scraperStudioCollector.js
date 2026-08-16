import axios from "axios";
import { BaseCollector } from "./BaseCollector.js";

export class ScraperStudioCollector extends BaseCollector {
  constructor() {
    super();

    this.token = process.env.BRIGHTDATA_API_TOKEN;

    this.collectorId =
      process.env.BRIGHTDATA_COLLECTOR_ID;

    if (!this.token || !this.collectorId) {
      throw new Error(
        "Missing Bright Data credentials."
      );
    }
  }

  async collect(url) {
    const endpoint =
      `https://api.brightdata.com/dca/trigger?collector=${this.collectorId}&queue_next=1`;

    const payload = [{ url }];

    console.log(
      "[Scraper Studio] Dispatching collection request..."
    );

    const response = await axios.post(
      endpoint,
      payload,
      {
        headers: {
          Authorization: `Bearer ${this.token}`,
          "Content-Type": "application/json"
        }
      }
    );

    return response.data;
  }
}
