/**
 * Time Tracker Module
 * Core tracking logic using continuous 1-second interval tracking (like browser-screen-time)
 *
 * Key improvements:
 * - Continuous 1-second tracking (no session management needed)
 * - Activity-aware tracking (idle, window focus, video playback)
 * - Periodic saves to prevent data loss
 * - Day transition handling
 * - Simple and reliable approach
 */

import {
  incrementDomainTime,
  getSettings,
  getLimits,
  getDailyBlockStatus,
  setDomainBlockStatus,
  getDayData,
} from './storage';
import { ActivityMonitor } from './activityMonitor';

// Activity monitor instance
let activityMonitor: ActivityMonitor | null = null;

// Current date tracking for day transitions
let currentDate = new Date();

/**
 * Extract domain from a URL
 */
export function extractDomain(url: string): string | null {
  try {
    const urlObj = new URL(url);

    // Ignore chrome:// and other special URLs
    if (
      urlObj.protocol === 'chrome:' ||
      urlObj.protocol === 'chrome-extension:' ||
      urlObj.protocol === 'about:' ||
      urlObj.protocol === 'edge:' ||
      urlObj.protocol === 'file:'
    ) {
      return null;
    }

    // Return the hostname (e.g., "www.google.com" -> "google.com")
    const hostname = urlObj.hostname;

    // Remove www. prefix if present
    return hostname.replace(/^www\./, '');
  } catch (error) {
    console.error('Error extracting domain:', error);
    return null;
  }
}

/**
 * Check if a domain should be ignored based on settings
 */
async function shouldIgnoreDomain(domain: string | null): Promise<boolean> {
  if (!domain) return true;

  const settings = await getSettings();

  // Check if domain is in ignore list
  return settings.ignoreList.some(ignored =>
    domain.includes(ignored) || ignored.includes(domain)
  );
}

/**
 * Get current date key in YYYY-MM-DD format
 */
function getCurrentDateKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Set the activity monitor instance
 */
export function setActivityMonitor(monitor: ActivityMonitor): void {
  activityMonitor = monitor;
}

/**
 * Get the activity monitor instance
 */
export function getActivityMonitor(): ActivityMonitor | null {
  return activityMonitor;
}

/**
 * Main tracking iteration - called every second
 * This is the core tracking logic similar to browser-screen-time
 */
export async function iterateCounter(): Promise<void> {
  // Check if it's a new day
  if (new Date().getDate() !== currentDate.getDate()) {
    currentDate = new Date();
    console.log('Day changed, resetting tracking');
    return;
  }

  // Log activity monitor state for debugging
  if (activityMonitor) {
    try {
      console.log('iterateCounter: Activity state', activityMonitor.getState());
    } catch (e) {
      console.log('iterateCounter: Error reading activity state', e);
    }
  }

  // Check if user is active
  if (!activityMonitor || !activityMonitor.isActive()) {
    console.log('iterateCounter: user inactive - skipping increment');
    return; // Don't count time if user is inactive
  }

  try {
    // Get the currently active tab
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });

    if (tabs.length === 0 || !tabs[0].url) {
      console.log('iterateCounter: no active tab or url');
      return; // No valid tab
    }

    console.log('iterateCounter: active tab url=', tabs[0].url);

    const domain = extractDomain(tabs[0].url);

    // Check if domain should be ignored
    const shouldIgnore = await shouldIgnoreDomain(domain);
    if (!domain || shouldIgnore) {
      return;
    }

    const dateKey = getCurrentDateKey();

    // Increment time by 1 second
    await incrementDomainTime(dateKey, domain, 1);

    // Read back today's value to log current total for debugging
    try {
      const dayData = await getDayData(dateKey);
      console.log(`iterateCounter: incremented ${domain}, total today = ${dayData[domain] || 0} seconds`);
    } catch (e) {
      console.warn('iterateCounter: could not read dayData after increment', e);
    }

    // Check time limits
    await checkAndEnforceLimits(dateKey, domain);
  } catch (error) {
    console.error('Error in iterateCounter:', error);
  }
}

/**
 * Check if a domain has exceeded its limit and enforce blocking if needed
 */
async function checkAndEnforceLimits(dateKey: string, domain: string): Promise<void> {
  try {
    const allLimits = await getLimits();
    const rule = allLimits[domain];

    // If no rule exists or it's disabled, we're done
    if (!rule || !rule.isEnabled) {
      return;
    }

    // Check if this domain is already blocked for the day
    const blockStatus = await getDailyBlockStatus(dateKey);
    if (blockStatus[domain]) {
      // Already blocked, verify rule is still enabled
      if (rule && rule.isEnabled) {
        await blockOpenTabsForDomain(domain);
      }
      return;
    }

    // Check if the limit has been exceeded
    const dayData = await getDayData(dateKey);
    const totalTimeToday = dayData[domain] || 0;

    if (totalTimeToday >= rule.limitInSeconds) {
      // LIMIT EXCEEDED!
      console.log(`FocusLog: Time limit exceeded for ${domain}`);
      // Mark as blocked for the rest of the day
      await setDomainBlockStatus(dateKey, domain, true);
      // Actively block all currently open tabs for this domain
      await blockOpenTabsForDomain(domain);
    }
  } catch (error) {
    console.error('Error checking limits:', error);
  }
}

/**
 * Save current data to storage
 * Called periodically to prevent data loss
 */
export async function saveCurrentData(): Promise<void> {
  // No need to do anything special here since incrementDomainTime
  // already saves to storage. This function exists for compatibility.
  console.log('Periodic save checkpoint');
}

/**
 * Handle tab activation (user switches tabs)
 * No longer needs to record sessions, just a placeholder for nudge tracking
 */
export async function handleTabActivated(tabId: number): Promise<void> {
  // No action needed for time tracking
  // The 1-second loop will handle it automatically
}

/**
 * Handle window focus change
 * No longer needs to record sessions, just a placeholder for nudge tracking
 */
export async function handleWindowFocusChanged(windowId: number): Promise<void> {
  // No action needed for time tracking
  // The 1-second loop will handle it automatically
}

/**
 * Handle idle state change
 * No longer needs to record sessions, just a placeholder for activity monitor
 */
export async function handleIdleStateChanged(newState: chrome.idle.IdleState): Promise<void> {
  // No action needed for time tracking
  // The activity monitor already tracks this state
  // The 1-second loop will check activityMonitor.isActive()
  console.log(`User is now ${newState}`);
}

/**
 * Handle navigation (URL change in same tab)
 * No longer needs to record sessions, just a placeholder
 */
export async function handleNavigation(tabId: number, url: string): Promise<void> {
  // No action needed for time tracking
  // The 1-second loop will handle it automatically
}

/**
 * Block all currently open tabs for a specific domain
 */
async function blockOpenTabsForDomain(domain: string): Promise<void> {
  try {
    // Query for all tabs matching this domain
    const tabs = await chrome.tabs.query({ url: `*://*.${domain}/*` });
    if (tabs.length === 0) return;

    // Get the URL for our static block page
    const blockPageUrl = chrome.runtime.getURL('block.html');

    // Get limits to fetch favicon
    const limits = await getLimits();
    const favicon = limits[domain]?.faviconUrl || `https://www.google.com/s2/favicons?domain=${domain}`;

    for (const tab of tabs) {
      if (tab.id) {
        // Redirect the tab to our block page.
        // We pass the blocked domain and favicon as URL parameters.
        await chrome.tabs.update(tab.id, {
          url: `${blockPageUrl}?domain=${domain}&favicon=${encodeURIComponent(favicon)}`,
        });
      }
    }
  } catch (e) {
    console.error('FocusLog: Error blocking open tabs.', e);
  }
}

/**
 * Initialize tracking - no longer needs to start sessions
 * The 1-second loop handles everything
 */
export async function initializeTracking(): Promise<void> {
  console.log('Tracking initialized - continuous 1-second loop will handle time tracking');
}
