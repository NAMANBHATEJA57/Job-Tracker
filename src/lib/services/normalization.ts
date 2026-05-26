/**
 * Normalizes a company name for accurate deduplication.
 * E.g., "Meta Platforms, Inc." -> "meta"
 */
export function normalizeCompanyName(name: string): string {
  if (!name) return '';
  return name
    .toLowerCase()
    .replace(/\b(inc\.?|llc|ltd|corp|corporation|pte|limited)\b/g, '') // Remove legal entities
    .replace(/[^a-z0-9]/g, '') // Remove all non-alphanumeric chars (spaces, commas, periods)
    .trim();
}

/**
 * Normalizes a job title for deduplication.
 * E.g., "Sr. Product Designer - Remote" -> "senior product designer"
 */
export function normalizeJobTitle(title: string): string {
  if (!title) return '';
  return title
    .toLowerCase()
    .replace(/\b(sr\.?|senior)\b/g, 'senior')
    .replace(/\b(jr\.?|junior)\b/g, 'junior')
    .replace(/\b(ui\/ux|ux\/ui)\b/g, 'product designer') // standardize common terms
    .replace(/[^a-z0-9 ]/g, ' ') // replace punctuation with spaces
    .replace(/\s+/g, ' ') // collapse multiple spaces
    .trim();
}

/**
 * Normalizes location strings.
 */
export function normalizeLocation(location: string): string {
  if (!location) return '';
  const lower = location.toLowerCase();
  if (lower.includes('remote') || lower.includes('anywhere')) {
    return 'remote';
  }
  return lower
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
