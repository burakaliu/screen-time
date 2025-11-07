/**
 * Storage Abstraction Layer
 * All chrome.storage interactions go through this module for type safety and maintainability
 */

export interface DayData {
  [domain: string]: number; // domain -> seconds
}

export interface TimeData {
  [dateKey: string]: DayData; // "YYYY-MM-DD" -> DayData
}

export interface Settings {
  idleThreshold: number; // seconds before considering user idle
  ignoreList: string[]; // domains to ignore
}

export interface NudgeRule {
  domain: string;
  durationMinutes: number; // minutes of continuous browsing before nudge
  isEnabled: boolean;
  faviconUrl: string;
}

export type ProductivityTag = 'productive' | 'neutral' | 'distracting';

export interface SiteTag {
  domain: string;
  tag: ProductivityTag;
}

export interface SiteTags {
  [domain: string]: ProductivityTag;
}

export interface StreakData {
  currentStreak: number;
  longestStreak: number;
  lastUpdated: string; // YYYY-MM-DD
}

export interface OnboardingStatus {
  completed: boolean;
  welcomeShown: boolean;
}

export interface TimeLimitRule {
  domain: string;        // e.g., "youtube.com"
  limitInSeconds: number; // e.g., 3600
  isEnabled: boolean;     // To toggle the rule on/off
  faviconUrl: string;    // Cached for the UI
}

const DEFAULT_SETTINGS: Settings = {
  idleThreshold: 60,
  ignoreList: ['newtab', 'extensions', 'chrome'],
};

/**
 * Get data for a specific date
 */
export async function getDayData(dateKey: string): Promise<DayData> {
  const result = await chrome.storage.local.get(dateKey);
  const data = result[dateKey] || {};
  console.debug(`storage.getDayData: date=${dateKey} keys=${Object.keys(data).length}`);
  return data;
}

/**
 * Get data for multiple dates
 */
export async function getMultipleDaysData(dateKeys: string[]): Promise<TimeData> {
  const result = await chrome.storage.local.get(dateKeys);
  return result;
}

/**
 * Increment the time for a specific domain on a specific date
 */
export async function incrementDomainTime(
  dateKey: string,
  domain: string,
  seconds: number
): Promise<void> {
  console.debug(`storage.incrementDomainTime: date=${dateKey} domain=${domain} +${seconds}s`);
  const dayData = await getDayData(dateKey);
  const before = dayData[domain] || 0;
  const after = before + seconds;
  dayData[domain] = after;
  await chrome.storage.local.set({ [dateKey]: dayData });
  console.info(`storage.incrementDomainTime: ${domain} ${before}s -> ${after}s (date=${dateKey})`);
}

/**
 * Get all time data (be careful, this could be large)
 */
export async function getAllTimeData(): Promise<TimeData> {
  const result = await chrome.storage.local.get(null);
  // Filter out any non-date keys if they exist
  const timeData: TimeData = {};
  for (const key in result) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(key)) {
      timeData[key] = result[key];
    }
  }
  return timeData;
}

// Small helper to dump a day's raw stored object for debugging
export async function debugDumpDay(dateKey: string): Promise<void> {
  const result = await chrome.storage.local.get(dateKey);
  console.log('storage.debugDumpDay', dateKey, result[dateKey]);
}

/**
 * Get user settings
 */
export async function getSettings(): Promise<Settings> {
  const result = await chrome.storage.sync.get('settings');
  return result.settings || DEFAULT_SETTINGS;
}

/**
 * Save user settings
 */
export async function saveSettings(settings: Settings): Promise<void> {
  await chrome.storage.sync.set({ settings });
}

/**
 * Clear all time data (for testing or reset)
 */
export async function clearAllTimeData(): Promise<void> {
  const allData = await chrome.storage.local.get(null);
  const dateKeys = Object.keys(allData).filter(key => /^\d{4}-\d{2}-\d{2}$/.test(key));
  await chrome.storage.local.remove(dateKeys);
}

/**
 * Get total time for a specific domain across all dates
 */
export async function getTotalTimeForDomain(domain: string): Promise<number> {
  const allData = await getAllTimeData();
  let total = 0;
  for (const dateKey in allData) {
    total += allData[dateKey][domain] || 0;
  }
  return total;
}

/**
 * Get aggregated data for a date range
 * Returns combined time data across all dates in the range
 */
export async function getDateRangeData(startDate: Date, endDate: Date): Promise<DayData> {
  const dateKeys: string[] = [];
  const currentDate = new Date(startDate);

  // Generate all date keys in the range
  while (currentDate <= endDate) {
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0');
    const day = String(currentDate.getDate()).padStart(2, '0');
    dateKeys.push(`${year}-${month}-${day}`);

    currentDate.setDate(currentDate.getDate() + 1);
  }

  // Fetch all data for these dates
  const timeData = await getMultipleDaysData(dateKeys);

  // Aggregate the data
  const aggregated: DayData = {};

  for (const dateKey of dateKeys) {
    const dayData = timeData[dateKey];
    if (!dayData) continue;

    for (const [domain, seconds] of Object.entries(dayData)) {
      aggregated[domain] = (aggregated[domain] || 0) + seconds;
    }
  }

  return aggregated;
}

/**
 * Format date as YYYY-MM-DD
 */
export function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Check storage quota usage
 */
export async function checkStorageQuota(): Promise<{ usedBytes: number; quotaBytes: number; usedPercentage: number }> {
  const bytesInUse = await chrome.storage.local.getBytesInUse();
  const quotaBytes = chrome.storage.local.QUOTA_BYTES || 10485760; // 10MB default
  const usedPercentage = (bytesInUse / quotaBytes) * 100;

  return { usedBytes: bytesInUse, quotaBytes, usedPercentage };
}

/**
 * Clean up old data beyond retention period
 * @param daysToKeep Number of days of data to keep (default: 90)
 */
export async function cleanupOldData(daysToKeep: number = 90): Promise<number> {
  try {
    const allData = await chrome.storage.local.get(null);
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
    const cutoffKey = formatDateKey(cutoffDate);

    // Find all date keys older than cutoff
    const keysToRemove = Object.keys(allData).filter(key => {
      // Match date format YYYY-MM-DD
      if (/^\d{4}-\d{2}-\d{2}$/.test(key)) {
        return key < cutoffKey;
      }
      // Also remove old blockStatus entries
      if (key.startsWith('blockStatus_')) {
        const dateKey = key.replace('blockStatus_', '');
        return dateKey < cutoffKey;
      }
      return false;
    });

    if (keysToRemove.length > 0) {
      await chrome.storage.local.remove(keysToRemove);
      console.log(`FocusLog: Cleaned up ${keysToRemove.length} old entries`);
    }

    return keysToRemove.length;
  } catch (error) {
    console.error('FocusLog: Error cleaning up old data:', error);
    return 0;
  }
}

/**
 * Check if storage quota is approaching limit and clean up if needed
 */
export async function checkAndCleanupStorage(): Promise<void> {
  try {
    const { usedPercentage } = await checkStorageQuota();

    // If using more than 80% of quota, clean up old data
    if (usedPercentage > 80) {
      console.log(`FocusLog: Storage at ${usedPercentage.toFixed(1)}%, cleaning up...`);
      await cleanupOldData(90); // Keep 90 days

      // Check again after cleanup
      const afterCleanup = await checkStorageQuota();
      console.log(`FocusLog: Storage now at ${afterCleanup.usedPercentage.toFixed(1)}%`);

      // If still over 90%, be more aggressive
      if (afterCleanup.usedPercentage > 90) {
        console.log('FocusLog: Still high, cleaning up to 60 days...');
        await cleanupOldData(60);
      }
    }
  } catch (error) {
    console.error('FocusLog: Error checking/cleaning storage:', error);
  }
}

/**
 * Get all time limit rules
 */
export async function getLimits(): Promise<Record<string, TimeLimitRule>> {
  const result = await chrome.storage.sync.get('focusLogLimits');
  return result.focusLogLimits || {};
}

/**
 * Save time limit rules
 */
export async function saveLimits(limits: Record<string, TimeLimitRule>): Promise<void> {
  await chrome.storage.sync.set({ focusLogLimits: limits });
}

/**
 * Get daily block status for a specific date
 */
export async function getDailyBlockStatus(dateKey: string): Promise<Record<string, boolean>> {
  const key = `blockStatus_${dateKey}`;
  const result = await chrome.storage.local.get(key);
  return result[key] || {};
}

/**
 * Set block status for a specific domain on a specific date
 */
export async function setDomainBlockStatus(
  dateKey: string,
  domain: string,
  isBlocked: boolean
): Promise<void> {
  const key = `blockStatus_${dateKey}`;
  const blockStatus = await getDailyBlockStatus(dateKey);
  blockStatus[domain] = isBlocked;
  await chrome.storage.local.set({ [key]: blockStatus });
}

/**
 * Clear block status for a specific domain on a specific date
 */
export async function clearDomainBlockStatus(
  dateKey: string,
  domain: string
): Promise<void> {
  const key = `blockStatus_${dateKey}`;
  const blockStatus = await getDailyBlockStatus(dateKey);
  delete blockStatus[domain];
  await chrome.storage.local.set({ [key]: blockStatus });
}

/**
 * Get all nudge rules
 */
export async function getNudgeRules(): Promise<Record<string, NudgeRule>> {
  const result = await chrome.storage.sync.get('nudgeRules');
  return result.nudgeRules || {};
}

/**
 * Save nudge rules
 */
export async function saveNudgeRules(rules: Record<string, NudgeRule>): Promise<void> {
  await chrome.storage.sync.set({ nudgeRules: rules });
}

/**
 * Get all site tags (productivity classifications)
 */
export async function getSiteTags(): Promise<SiteTags> {
  const result = await chrome.storage.sync.get('siteTags');
  return result.siteTags || {};
}

/**
 * Save site tags
 */
export async function saveSiteTags(tags: SiteTags): Promise<void> {
  await chrome.storage.sync.set({ siteTags: tags });
}

/**
 * Set tag for a specific domain
 */
export async function setDomainTag(domain: string, tag: ProductivityTag): Promise<void> {
  const tags = await getSiteTags();
  tags[domain] = tag;
  await saveSiteTags(tags);
}

/**
 * Get tag for a specific domain
 */
export async function getDomainTag(domain: string): Promise<ProductivityTag | null> {
  const tags = await getSiteTags();
  return tags[domain] || null;
}

/**
 * Get streak data
 */
export async function getStreakData(): Promise<StreakData> {
  const result = await chrome.storage.local.get('streakData');
  return result.streakData || {
    currentStreak: 0,
    longestStreak: 0,
    lastUpdated: formatDateKey(new Date()),
  };
}

/**
 * Save streak data
 */
export async function saveStreakData(data: StreakData): Promise<void> {
  await chrome.storage.local.set({ streakData: data });
}

/**
 * Get onboarding status
 */
export async function getOnboardingStatus(): Promise<OnboardingStatus> {
  const result = await chrome.storage.local.get('onboardingStatus');
  return result.onboardingStatus || {
    completed: false,
    welcomeShown: false,
  };
}

/**
 * Save onboarding status
 */
export async function saveOnboardingStatus(status: OnboardingStatus): Promise<void> {
  await chrome.storage.local.set({ onboardingStatus: status });
}

/**
 * Get snooze status for a domain
 */
export async function getSnoozeStatus(domain: string): Promise<number | null> {
  const key = `snooze_${domain}`;
  const result = await chrome.storage.local.get(key);
  return result[key] || null;
}

/**
 * Set snooze for a domain (timestamp when snooze expires)
 */
export async function setSnoozeStatus(domain: string, expiresAt: number): Promise<void> {
  const key = `snooze_${domain}`;
  await chrome.storage.local.set({ [key]: expiresAt });
}

/**
 * Clear snooze for a domain
 */
export async function clearSnoozeStatus(domain: string): Promise<void> {
  const key = `snooze_${domain}`;
  await chrome.storage.local.remove(key);
}
