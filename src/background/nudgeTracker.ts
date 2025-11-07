/**
 * Nudge Tracker Module
 * Monitors continuous browsing time on specific websites and sends gentle reminders
 */

import { getNudgeRules, type NudgeRule } from './storage';

interface NudgeSession {
  domain: string;
  startTime: number;
  hasBeenNudged: boolean;
  durationMinutes: number; // Store the duration for this specific domain
}

// In-memory nudge session tracker
let nudgeSession: NudgeSession | null = null;

/**
 * Get nudge rule for a domain if it exists and is enabled
 */
async function getNudgeRuleForDomain(domain: string | null): Promise<NudgeRule | null> {
  if (!domain) return null;

  const rules = await getNudgeRules();

  // Check if there's a rule for this domain
  const rule = rules[domain];

  if (!rule || !rule.isEnabled) {
    return null;
  }

  return rule;
}

/**
 * Start tracking a nudge session for a domain
 */
export async function startNudgeSession(domain: string | null): Promise<void> {
  // Check if this domain has a nudge rule
  const rule = await getNudgeRuleForDomain(domain);

  if (!rule) {
    // Clear any existing session
    nudgeSession = null;
    return;
  }

  // Start a new nudge session with the domain's specific duration
  nudgeSession = {
    domain: domain!,
    startTime: Date.now(),
    hasBeenNudged: false,
    durationMinutes: rule.durationMinutes,
  };

  console.log(`FocusLog: Started nudge session for ${domain} (${rule.durationMinutes} min)`);
}

/**
 * Stop the current nudge session
 */
export function stopNudgeSession(): void {
  if (nudgeSession) {
    console.log(`FocusLog: Stopped nudge session for ${nudgeSession.domain}`);
    nudgeSession = null;
  }
}

/**
 * Check if a nudge should be sent
 * This should be called periodically (e.g., every 30 seconds)
 */
export async function checkAndSendNudge(): Promise<void> {
  if (!nudgeSession || nudgeSession.hasBeenNudged) {
    return;
  }

  const elapsedMinutes = (Date.now() - nudgeSession.startTime) / (1000 * 60);

  if (elapsedMinutes >= nudgeSession.durationMinutes) {
    // Send the nudge!
    await sendNudgeNotification(nudgeSession.domain, Math.floor(elapsedMinutes));
    nudgeSession.hasBeenNudged = true;
  }
}

/**
 * Send a browser notification to nudge the user
 */
async function sendNudgeNotification(domain: string, minutes: number): Promise<void> {
  try {
    await chrome.notifications.create({
      type: 'basic',
      iconUrl: chrome.runtime.getURL('icon-128.png'),
      title: '⏰ Focus Nudge',
      message: `You've been on ${domain} for ${minutes} minutes. Time for a break?`,
      priority: 1,
      requireInteraction: false,
    });

    console.log(`FocusLog: Sent nudge for ${domain} after ${minutes} minutes`);
  } catch (error) {
    console.error('FocusLog: Error sending nudge notification:', error);
  }
}

/**
 * Get current nudge session info (for debugging)
 */
export function getNudgeSessionInfo(): NudgeSession | null {
  return nudgeSession;
}
