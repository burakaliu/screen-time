/**
 * Service Worker Entry Point
 * Background script with continuous 1-second time tracking (Manifest V3)
 *
 * Key Features:
 * - Continuous 1-second interval tracking (like browser-screen-time)
 * - Activity monitoring (idle, window focus, video playback)
 * - Simple and reliable - no session management needed
 * - Periodic save checkpoints every 15 seconds
 * - Day transition handling
 */

import {
  initializeTracking,
  handleTabActivated,
  handleWindowFocusChanged,
  handleIdleStateChanged,
  handleNavigation,
  iterateCounter,
  saveCurrentData,
  setActivityMonitor,
  extractDomain,
} from './timeTracker';
import {
  getSettings,
  getDailyBlockStatus,
  getLimits,
  checkAndCleanupStorage,
  setDomainTag,
  getOnboardingStatus,
  saveOnboardingStatus,
  getStreakData,
  saveStreakData,
  getDayData,
  getSiteTags,
  formatDateKey,
  getSnoozeStatus,
  clearSnoozeStatus,
} from './storage';
import { ActivityMonitor } from './activityMonitor';
import { startNudgeSession, stopNudgeSession, checkAndSendNudge } from './nudgeTracker';

console.log('FocusLog service worker loaded');

// Initialize activity monitor
const activityMonitor = new ActivityMonitor();
setActivityMonitor(activityMonitor);

/**
 * Get today's date in YYYY-MM-DD format (local timezone)
 */
function getTodayDateString(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Get the timestamp for next midnight
 */
function getNextMidnight(): number {
  const now = new Date();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return tomorrow.getTime(); // Timestamp for midnight
}

/**
 * Set up daily reset alarm
 */
function setupDailyReset(): void {
  // Create an alarm named "dailyReset"
  chrome.alarms.create('dailyReset', {
    when: getNextMidnight(),
    periodInMinutes: 1440, // 24 hours
  });
  console.log('FocusLog: Daily reset alarm configured.');
}

/**
 * Set up context menu for productivity tagging
 */
function setupContextMenu(): void {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'focuslog-tag-productive',
      title: 'Mark as Productive',
      contexts: ['page', 'frame'],
    });
    chrome.contextMenus.create({
      id: 'focuslog-tag-neutral',
      title: 'Mark as Neutral',
      contexts: ['page', 'frame'],
    });
    chrome.contextMenus.create({
      id: 'focuslog-tag-distracting',
      title: 'Mark as Distracting',
      contexts: ['page', 'frame'],
    });
    console.log('FocusLog: Context menu configured.');
  });
}

/**
 * Handle context menu clicks
 */
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!tab?.url) return;

  const domain = extractDomain(tab.url);
  if (!domain) return;

  let tag: 'productive' | 'neutral' | 'distracting' | null = null;

  if (info.menuItemId === 'focuslog-tag-productive') {
    tag = 'productive';
  } else if (info.menuItemId === 'focuslog-tag-neutral') {
    tag = 'neutral';
  } else if (info.menuItemId === 'focuslog-tag-distracting') {
    tag = 'distracting';
  }

  if (tag) {
    await setDomainTag(domain, tag);
    console.log(`FocusLog: Tagged ${domain} as ${tag}`);

    // Show a notification
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon-128.png',
      title: 'Site Tagged',
      message: `${domain} marked as ${tag}`,
    });
  }
});

/**
 * Initialize on installation
 */
chrome.runtime.onInstalled.addListener(async (details) => {
  console.log('FocusLog installed');

  // Initialize activity monitor
  await activityMonitor.initialize();

  // Initialize settings with defaults if they don't exist
  const result = await chrome.storage.sync.get('settings');
  if (!result.settings || Object.keys(result.settings).length === 0) {
    console.log('Initializing default settings');
    await chrome.storage.sync.set({
      settings: {
        idleThreshold: 60,
        ignoreList: ['newtab', 'extensions', 'chrome'],
      }
    });
  } else {
    // Merge existing settings with defaults to ensure all fields exist
    const mergedSettings = {
      idleThreshold: 60,
      ignoreList: ['newtab', 'extensions', 'chrome'],
      ...result.settings,
    };
    await chrome.storage.sync.set({ settings: mergedSettings });
    console.log('Merged settings with defaults:', mergedSettings);
  }

  // Set up idle detection
  const settings = await getSettings();
  chrome.idle.setDetectionInterval(settings.idleThreshold);

  // Set up daily reset alarm
  setupDailyReset();

  // Set up context menu
  setupContextMenu();

  // Set up main tracking alarm (every 1 second in dev mode)
  // Note: Chrome allows short intervals for unpacked extensions in development
  // In production (packed extensions), minimum is ~1 minute
  chrome.alarms.create('trackingTick', {
    delayInMinutes: 1/60, // ~1 second
    periodInMinutes: 1/60  // ~1 second
  });

  // Set up periodic save checkpoint alarm (every 15 seconds)
  chrome.alarms.create('saveSession', { periodInMinutes: 0.25 }); // 15 seconds

  // Verify alarms were created
  chrome.alarms.getAll((alarms) => {
    console.log('FocusLog: Active alarms:', alarms.map(a => a.name));
  });

  // Check and cleanup storage if needed
  await checkAndCleanupStorage();

  // Initialize tracking
  await initializeTracking();

  console.log('FocusLog: Setup complete (installed)');

  // Show welcome page on first install
  if (details.reason === 'install') {
    const onboardingStatus = await getOnboardingStatus();
    if (!onboardingStatus.welcomeShown) {
      chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') });
      await saveOnboardingStatus({ ...onboardingStatus, welcomeShown: true });
    }
  }
});

/**
 * Initialize on startup
 */
chrome.runtime.onStartup.addListener(async () => {
  console.log('Browser started');

  // Initialize activity monitor
  await activityMonitor.initialize();

  // Set up idle detection
  const settings = await getSettings();
  chrome.idle.setDetectionInterval(settings.idleThreshold);

  // Set up daily reset alarm
  setupDailyReset();

  // Set up context menu
  setupContextMenu();

  // Set up main tracking alarm (every 1 second in dev mode)
  // Note: Chrome allows short intervals for unpacked extensions in development
  // In production (packed extensions), minimum is ~1 minute
  chrome.alarms.create('trackingTick', {
    delayInMinutes: 1/60, // ~1 second
    periodInMinutes: 1/60  // ~1 second
  });

  // Set up periodic save checkpoint alarm (every 15 seconds)
  chrome.alarms.create('saveSession', { periodInMinutes: 0.25 }); // 15 seconds

  // Verify alarms were created
  chrome.alarms.getAll((alarms) => {
    console.log('FocusLog: Active alarms:', alarms.map(a => a.name));
  });

  // Check and cleanup storage if needed
  await checkAndCleanupStorage();

  // Initialize tracking
  await initializeTracking();

  console.log('FocusLog: Setup complete (startup)');
});

/**
 * Tab activation listener
 */
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  try {
    await handleTabActivated(activeInfo.tabId);

    // Handle nudge tracking
    const tab = await chrome.tabs.get(activeInfo.tabId);
    if (tab.url) {
      const url = new URL(tab.url);
      const domain = url.hostname.replace(/^www\./, '');
      await startNudgeSession(domain);
    } else {
      stopNudgeSession();
    }
  } catch (error) {
    console.error('FocusLog: Error handling tab activation:', error);
  }
});

/**
 * Window focus change listener
 */
chrome.windows.onFocusChanged.addListener(async (windowId) => {
  try {
    await handleWindowFocusChanged(windowId);

    // Handle nudge tracking
    if (windowId === chrome.windows.WINDOW_ID_NONE) {
      stopNudgeSession();
    } else {
      const tabs = await chrome.tabs.query({ active: true, windowId });
      if (tabs.length > 0 && tabs[0].url) {
        const url = new URL(tabs[0].url);
        const domain = url.hostname.replace(/^www\./, '');
        await startNudgeSession(domain);
      } else {
        stopNudgeSession();
      }
    }
  } catch (error) {
    console.error('FocusLog: Error handling window focus change:', error);
  }
});

/**
 * Idle state change listener
 */
chrome.idle.onStateChanged.addListener(async (newState: chrome.idle.IdleState) => {
  try {
    await handleIdleStateChanged(newState);

    // Handle nudge tracking - stop nudge when idle or locked
    if (newState === 'idle' || newState === 'locked') {
      stopNudgeSession();
    } else if (newState === 'active') {
      // Restart nudge session for current tab
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tabs.length > 0 && tabs[0].url) {
        const url = new URL(tabs[0].url);
        const domain = url.hostname.replace(/^www\./, '');
        await startNudgeSession(domain);
      }
    }
  } catch (error) {
    console.error('FocusLog: Error handling idle state change:', error);
  }
});

/**
 * Navigation listener (URL change in same tab)
 */
chrome.webNavigation.onCompleted.addListener(async (details) => {
  try {
    // Only track main frame navigation (not iframes)
    if (details.frameId === 0) {
      await handleNavigation(details.tabId, details.url);

      // Handle nudge tracking - restart session on navigation
      const tab = await chrome.tabs.get(details.tabId);
      if (tab.active && details.url) {
        const url = new URL(details.url);
        const domain = url.hostname.replace(/^www\./, '');
        await startNudgeSession(domain);
      }
    }
  } catch (error) {
    console.error('FocusLog: Error handling navigation completion:', error);
  }
});

/**
 * History state updated (for SPA navigation)
 */
chrome.webNavigation.onHistoryStateUpdated.addListener(async (details) => {
  try {
    // Only track main frame navigation
    if (details.frameId === 0) {
      await handleNavigation(details.tabId, details.url);
    }
  } catch (error) {
    console.error('FocusLog: Error handling history state update:', error);
  }
});

/**
 * Tab URL update listener (for cases not caught by webNavigation)
 */
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  try {
    // Only handle URL changes
    if (changeInfo.url && tab.active) {
      await handleNavigation(tabId, changeInfo.url);
    }
  } catch (error) {
    console.error('FocusLog: Error handling tab URL update:', error);
  }
});

/**
 * Navigation blocking listener - The "enforcer"
 * Intercepts navigation BEFORE the page loads and blocks if limit exceeded
 */
chrome.webNavigation.onBeforeNavigate.addListener(async (details) => {
  // Ignore sub-frame navigations (iframes, etc.)
  if (details.frameId !== 0) return;

  try {
    const url = new URL(details.url);
    const domain = url.hostname.replace(/^www\./, ''); // Clean domain
    if (!domain) return;

    const dateKey = getTodayDateString();
    const blockStatus = await getDailyBlockStatus(dateKey);

    // CHECK: Is this domain blocked for today?
    if (blockStatus[domain]) {
      // Check if domain is snoozed
      const snoozeUntil = await getSnoozeStatus(domain);
      if (snoozeUntil && Date.now() < snoozeUntil) {
        console.log(`FocusLog: ${domain} is snoozed until ${new Date(snoozeUntil).toLocaleTimeString()}`);
        return; // Allow navigation during snooze
      }

      // Clear expired snooze
      if (snoozeUntil) {
        await clearSnoozeStatus(domain);
      }

      // Also verify the rule is still enabled
      const limits = await getLimits();
      const rule = limits[domain];

      // If no rule exists or it's disabled, don't block
      if (!rule || !rule.isEnabled) {
        console.log(`FocusLog: Rule for ${domain} is disabled, not blocking`);
        return;
      }

      console.log(`FocusLog: Blocking navigation to ${domain}`);

      // Get the block page URL
      const blockPageUrl = chrome.runtime.getURL('block.html');

      // Get favicon from saved limits
      const favicon = rule.faviconUrl || `https://www.google.com/s2/favicons?domain=${domain}`;

      // Redirect to block page with domain and favicon as URL parameters
      chrome.tabs.update(details.tabId, {
        url: `${blockPageUrl}?domain=${domain}&favicon=${encodeURIComponent(favicon)}`
      });
    }
  } catch (error) {
    console.error('FocusLog: Error in navigation blocking:', error);
  }
}, {
  // Only care about http/https navigation
  url: [{ schemes: ["http", "https"] }]
});

/**
 * Update streak based on yesterday's performance
 */
async function updateStreak(): Promise<void> {
  try {
    const yesterday = new Date(Date.now() - 86400000); // 24h ago
    const yesterdayKey = formatDateKey(yesterday);
    const todayKey = formatDateKey(new Date());

    // Get yesterday's data
    const yesterdayData = await getDayData(yesterdayKey);
    const limits = await getLimits();
    const tags = await getSiteTags();

    // Check if user stayed under all distracting site limits
    let streakValid = true;

    for (const [domain, limitRule] of Object.entries(limits)) {
      // Only check enabled limits for distracting sites
      if (!limitRule.isEnabled) continue;

      const tag = tags[domain];
      const isDistracting = tag === 'distracting';

      // If it's tagged as distracting (or has a limit), check if they exceeded
      const timeSpent = yesterdayData[domain] || 0;
      if (isDistracting && timeSpent > limitRule.limitInSeconds) {
        streakValid = false;
        break;
      }
    }

    // Update streak data
    const streakData = await getStreakData();

    if (streakValid) {
      // Increment streak
      streakData.currentStreak += 1;
      if (streakData.currentStreak > streakData.longestStreak) {
        streakData.longestStreak = streakData.currentStreak;
      }
      console.log(`FocusLog: Streak increased to ${streakData.currentStreak}`);
    } else {
      // Reset streak
      if (streakData.currentStreak > 0) {
        console.log(`FocusLog: Streak broken at ${streakData.currentStreak} days`);
      }
      streakData.currentStreak = 0;
    }

    streakData.lastUpdated = todayKey;
    await saveStreakData(streakData);
  } catch (error) {
    console.error('FocusLog: Error updating streak:', error);
  }
}

/**
 * Alarm listener for tracking ticks, periodic saves, and daily reset
 */
chrome.alarms.onAlarm.addListener(async (alarm) => {
  console.log(`FocusLog: Alarm fired: ${alarm.name}`);

  if (alarm.name === 'trackingTick') {
    // Main tracking loop - runs every second
    await iterateCounter();
  } else if (alarm.name === 'saveSession') {
    // Just a checkpoint - data is already being saved on each iteration
    await saveCurrentData();

    // Check if a nudge should be sent
    await checkAndSendNudge();

    console.log('Periodic save checkpoint completed');
  } else if (alarm.name === 'dailyReset') {
    console.log('FocusLog: Running daily reset.');

    // Update streak based on yesterday's performance
    await updateStreak();

    // Clear yesterday's block status for cleanup
    const yesterday = new Date(Date.now() - 86400000); // 24h ago
    const yesterdayKey = getTodayDateString(yesterday);

    chrome.storage.local.remove(`blockStatus_${yesterdayKey}`, () => {
      console.log(`FocusLog: Cleared block status for ${yesterdayKey}`);
    });
  }
});

/**
 * Listen for settings changes and update idle detection
 */
chrome.storage.onChanged.addListener(async (changes, areaName) => {
  if (areaName === 'sync' && changes.settings) {
    const newSettings = changes.settings.newValue;
    if (newSettings && newSettings.idleThreshold) {
      chrome.idle.setDetectionInterval(newSettings.idleThreshold);
      console.log('Idle threshold updated to', newSettings.idleThreshold);
    }
  }
});

// Keep service worker alive by responding to messages
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'ping') {
    sendResponse({ status: 'alive' });
  }
  return true;
});
