// Test Datasets mimicking HAR, Yahoo Finance, and RemoteOK raw fields
const rawHarPayload = [{ "id": "har-992", "price": "$502,000", "address": "2623 Pomeran Dr" }];
const rawYahooPayload = [{ "symbol": "AAPL", "price": "$234.12", "company_name": "Apple Inc." }];
const rawRemoteOkPayload = [{ "job_id": "remote-77", "salary": "$185,000", "position": "Software Engineer" }];

/**
 * Universal Source Adapter Layer translating source-specific fields to our pipeline interface
 */
export function getAdaptedMockSource(source) {
  if (source === "har") {
    return rawHarPayload.map(item => ({ id: item.id, value: item.price, label: item.address }));
  }
  if (source === "yahoo") {
    return rawYahooPayload.map(item => ({ id: item.symbol, value: item.price, label: item.company_name }));
  }
  if (source === "remoteok") {
    return rawRemoteOkPayload.map(item => ({ id: item.job_id, value: item.salary, label: item.position }));
  }
  return null;
}
