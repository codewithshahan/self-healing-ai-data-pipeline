/**
 * Dispatches an asynchronous trigger call to Scraper Studio's cloud queue.
 * @param {string} targetUrl - The target public layout URL path to scrape.
 * @returns {Promise<Object>} - The asynchronous trigger tracking token response.
 */
export async function triggerRemoteScraper(targetUrl) {
  const token = process.env.BRIGHTDATA_API_TOKEN;
  const collectorId = process.env.BRIGHTDATA_COLLECTOR_ID;

  if (!token || !collectorId) {
    throw new Error("Adapter Error: Missing valid Bright Data workspace credentials inside .env file.");
  }

  const triggerEndpoint = `https://api.brightdata.com/dca/trigger?collector=${collectorId}&queue_next=1`;
  
  const parameterPayload = JSON.stringify([
    {
      url: targetUrl,
      max_page: 2 // Bound pagination limits during sandbox evaluation passes
    }
  ]);

  console.log(`[Cloud Post] Triggering remote automation collection for target: ${targetUrl}`);

  const response = await fetch(triggerEndpoint, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: parameterPayload
  });

  if (!response.ok) {
    throw new Error(`Cloud Trigger Rejection: HTTP status code [${response.status}]`);
  }

  return await response.json();
}
