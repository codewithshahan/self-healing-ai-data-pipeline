/**
 * Executes a delta analysis matrix pass between two independent historical runs.
 * @param {Array<Object>} yesterdayBaseline - The data loaded from our snapshot storage disk.
 * @param {Array<Object>} todayIncoming - The fresh canonical dataset array from the scraper adapter.
 * @returns {Object} - An isolated collection split into created, updated, and removed states.
 */
export function computeHistoricalDelta(yesterdayBaseline, todayIncoming) {
  // Pre-index collections into highly efficient O(1) hash maps to avoid O(N^2) array scan stalls
  const baselineMap = new Map(yesterdayBaseline.map(item => [item.id, item]));
  const incomingMap = new Map(todayIncoming.map(item => [item.id, item]));

  const created = [];
  const updated = [];
  const removed = [];

  // Stage 1: Isolate additions and modifications by scanning today's fresh input keys
  for (const [id, incomingItem] of incomingMap.entries()) {
    const historicalItem = baselineMap.get(id);

    if (!historicalItem) {
      created.push(incomingItem);
      continue;
    }

    // Identify value metric variance since the previous system sweep
    if (incomingItem.value !== historicalItem.value) {
      const numericDelta = incomingItem.value - historicalItem.value;
      const percentageShift = (numericDelta / historicalItem.value) * 100;

      updated.push({
        id,
        label: incomingItem.label,
        previous_value: historicalItem.value,
        current_value: incomingItem.value,
        delta: numericDelta,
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
