/**
 * Get favicon URL for a domain
 */
export function getFaviconUrl(domain: string): string {
  return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
}

/**
 * Capitalize first letter of a string
 */
export function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Get display name for a domain
 * Removes www. and capitalizes
 */
export function getDisplayName(domain: string): string {
  const cleaned = domain.replace(/^www\./, '');
  return capitalize(cleaned);
}

/**
 * Sort domains by time spent
 */
export function sortDomainsByTime(data: { [domain: string]: number }): Array<[string, number]> {
  return Object.entries(data).sort((a, b) => b[1] - a[1]);
}

/**
 * Get top N domains by time
 */
export function getTopDomains(
  data: { [domain: string]: number },
  n: number
): Array<[string, number]> {
  const sorted = sortDomainsByTime(data);
  return sorted.slice(0, n);
}

/**
 * Calculate total time from domain data
 */
export function calculateTotalTime(data: { [domain: string]: number }): number {
  return Object.values(data).reduce((sum, time) => sum + time, 0);
}

/**
 * Get "Other" category time (all domains beyond top N)
 */
export function getOtherTime(data: { [domain: string]: number }, topN: number): number {
  const sorted = sortDomainsByTime(data);
  const others = sorted.slice(topN);
  return others.reduce((sum, [, time]) => sum + time, 0);
}
