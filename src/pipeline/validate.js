/**
 * Evaluates core schema boundaries for an individual normalized record.
 */
export function validateRecord(record) {
  const infractions = [];

  if (!record.id || record.id.startsWith("entity-")) {
    infractions.push("Contract Failure: Missing primary unique identification parameter.");
  }
  if (record.value === null || record.value <= 0) {
    infractions.push("Contract Failure: Invalid or zero numeric metric value.");
  }

  return {
    valid: infractions.length === 0,
    errors: infractions
  };
}

export function validateCollection(records) {
  if (!Array.isArray(records)) return [];
  return records.map((record) => ({
    record,
    ...validateRecord(record)
  }));
}
