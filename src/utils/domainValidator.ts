/**
 * Checks if a search key is a country's top-level domain, with or without the leading period.
 * Every TLD is a period followed by the country's alpha-2 code, so there is no list of domains to look through.
 */
export const matchesCleanedDomain = (
  searchKey: string,
  alpha2: string,
): boolean => {
  // Country domains are all 2 letters plus the leading dot/period. If it is longer than that, no chance.
  if (searchKey.length > 3) return false;

  const cleanKey = searchKey.toLowerCase().replace(/[^a-z0-9]/g, "");

  return cleanKey === alpha2.toLowerCase();
};
