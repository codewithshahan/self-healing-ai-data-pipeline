// src/pipeline/compare.js
/**
 * Executes a delta analysis matrix pass between two independent historical runs.
 * 
 * Stacking nested array loops (forEach inside find) scales with quadratic O(N^2) 
 * time complexity, which chokes the Node.js event loop thread when processing 
 * thousands of harvested elements. By pre-indexing arrays into highly efficient 
 * O(1) hash maps, we achieve linear O(N) execution speeds.
 * 
 * @param {Array<Object>} yesterdayBaseline - The data loaded from our snapshot storage disk.
 * @param {Array<Object>} todayIncoming - The fresh canonical dataset array from the scraper adapter.
 * @returns {Object} - An isolated collection split into created, updated, and removed states.
 */

export function computeHistoricalDelta(yesterdayBaseline, todayIncoming) {
  // Guard against malformed parameters to keep processing loops safe
  const baselineArray = Array.isArray(yesterdayBaseline) ? yesterdayBaseline : [];
  const incomingArray = Array.isArray(todayIncoming) ? todayIncoming : [];

  // Pre-index collections into highly efficient O(1) maps to avoid O(N^2) array scan stalls
  const baselineMap = new Map(baselineArray.map(item => [item.id, item]));
  const incomingMap = new Map(incomingArray.map(item => [item.id, item]));

  const created = [];
  const updated = [];
  const removed = [];

  // Stage 1: Isolate additions and modifications by scanning today's fresh input keys
  for (const [id, incomingItem] of incomingMap.entries()) {
    const historicalItem = baselineMap.get(id);

    // If item doesn't exist in baseline, it's a new lifecycle record
    if (!historicalItem) {
      created.push(incomingItem);
      continue;
    }

    // Identify value metric variance since the previous system sweep
    if (incomingItem.value !== historicalItem.value) {
      const numericDelta = incomingItem.value - historicalItem.value;

      // Senior Practice: Guard against division-by-zero crashes if historical value is 0
      const baseDivisor = historicalItem.value === 0 ? 1 : historicalItem.value;
      const percentageShift = (numericDelta / baseDivisor) * 100;

      updated.push({
        id,
        label: incomingItem.label,
        previous_value: historicalItem.value,
        current_value: incomingItem.value,
        delta: numericDelta,
        // Safely invoke toFixed now that non-finite Infinity properties are blocked
        percent_change: Number(percentageShift.toFixed(2))
      });
    }
  }

  // Stage 2: Isolate deletions by verifying which historical items are missing today
  for (const [id, historicalItem] of baselineMap.entries()) {
    if (!incomingMap.has(id)) {
      removed.push(historicalItem);
    }
  }

  return { created, updated, removed };
}
