/**
 * Audits a single property entity against strict contract schema boundaries.
 */
export function validateListing(listing) {
  const complianceErrors = [];

  if (!listing.address) complianceErrors.push("Missing primary address data.");
  if (!listing.price || listing.price <= 0) complianceErrors.push("Invalid or non-positive price value.");
  if (listing.square_feet !== null && listing.square_feet <= 0) complianceErrors.push("Invalid non-positive square footage.");
  if (!listing.listing_url) complianceErrors.push("Missing absolute asset route verification URL.");

  return {
    valid: complianceErrors.length === 0,
    errors: complianceErrors
  };
}

export function validateListings(listings) {
  if (!Array.isArray(listings)) return [];
  return listings.map((listing) => ({
    listing,
    ...validateListing(listing)
  }));
}
