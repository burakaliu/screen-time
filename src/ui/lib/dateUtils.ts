/**
 * Get current date key in YYYY-MM-DD format
 */
export function getCurrentDateKey(): string {
  const now = new Date();
  return formatDateKey(now);
}

/**
 * Format a Date object into YYYY-MM-DD
 */
export function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Get date key for N days ago
 */
export function getDateKeyDaysAgo(daysAgo: number): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return formatDateKey(date);
}

/**
 * Get array of date keys for the last N days
 */
export function getLastNDaysKeys(n: number): string[] {
  const keys: string[] = [];
  for (let i = 0; i < n; i++) {
    keys.push(getDateKeyDaysAgo(i));
  }
  return keys.reverse(); // Return in chronological order
}

/**
 * Parse a date key (YYYY-MM-DD) into a Date object
 */
export function parseDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/**
 * Format a date key for display (e.g., "Mon, Oct 24")
 */
export function formatDateForDisplay(dateKey: string): string {
  const date = parseDateKey(dateKey);
  const options: Intl.DateTimeFormatOptions = {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  };
  return date.toLocaleDateString('en-US', options);
}

/**
 * Check if a date key is today
 */
export function isToday(dateKey: string): boolean {
  return dateKey === getCurrentDateKey();
}

/**
 * Get the start of the week (Sunday) for a given date
 */
export function getWeekStart(date: Date): Date {
  const day = date.getDay();
  const diff = date.getDate() - day;
  const weekStart = new Date(date);
  weekStart.setDate(diff);
  return weekStart;
}

/**
 * Get array of date keys for the current week
 */
export function getCurrentWeekKeys(): string[] {
  const today = new Date();
  const weekStart = getWeekStart(today);
  const keys: string[] = [];

  for (let i = 0; i < 7; i++) {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + i);
    keys.push(formatDateKey(date));
  }

  return keys;
}
