/**
 * Activity Monitor
 * Determines if the user is actively using the browser
 *
 * Tracks three states:
 * 1. idle: Computer is locked or user hasn't interacted
 * 2. windowUnfocused: Browser window is not in focus
 * 3. mediaPlaying: Videos are currently playing
 */

export interface PlayingMedia {
  videoSource: string | null;
  url: string;
  tabId: number;
}

export class ActivityMonitor {
  private idle: boolean = false;
  private windowUnfocused: boolean = false;
  private mediaPlaying: boolean = false;
  private currentlyPlaying: PlayingMedia[] = [];

  constructor() {
    this.setupListeners();
  }

  /**
   * Determine if user is considered "active"
   * Logic: If media is playing, ALWAYS active
   * Otherwise, active only if NOT idle AND window is focused
   */
  public isActive(): boolean {
    // If media is playing, always count as active
    if (this.mediaPlaying) {
      return true;
    }

    // Otherwise, active only if not idle and window is focused
    return !(this.idle || this.windowUnfocused);
  }

  /**
   * Get current activity state for debugging
   */
  public getState() {
    return {
      idle: this.idle,
      windowUnfocused: this.windowUnfocused,
      mediaPlaying: this.mediaPlaying,
      isActive: this.isActive(),
      playingCount: this.currentlyPlaying.length,
    };
  }

  /**
   * Set up all activity listeners
   */
  private setupListeners() {
    // Idle state detection
    chrome.idle.onStateChanged.addListener((state) => {
      this.idle = state === 'locked' || state === 'idle';
      console.log(`Activity: Idle state changed to ${state}`);
    });

    // Window focus detection
    chrome.windows.onFocusChanged.addListener(async (windowId) => {
      if (windowId === chrome.windows.WINDOW_ID_NONE) {
        this.windowUnfocused = true;
        console.log('Activity: Window unfocused');
      } else {
        this.windowUnfocused = false;
        console.log('Activity: Window focused');
      }
    });

    // Video playback detection via messages from content script
    chrome.runtime.onMessage.addListener((message, sender) => {
      if (message.type === 'playingMedia') {
        this.handleMediaMessage(message.playingMedia, sender.tab?.id);
      }
    });

    // Clean up media tracking when tabs are closed
    chrome.tabs.onRemoved.addListener((tabId) => {
      this.removeMediaForTab(tabId);
    });
  }

  /**
   * Handle media playback messages from content scripts
   */
  private handleMediaMessage(media: Omit<PlayingMedia, 'tabId'>, tabId?: number) {
    if (!tabId) return;

    const mediaWithTab: PlayingMedia = { ...media, tabId };

    if (media.videoSource === 'playing') {
      // Add to currently playing list if not already there
      const exists = this.currentlyPlaying.some(
        (item) =>
          item.url === media.url &&
          item.videoSource === media.videoSource &&
          item.tabId === tabId
      );

      if (!exists) {
        this.currentlyPlaying.push(mediaWithTab);
        console.log(`Activity: Media started playing on ${media.url} (tab ${tabId})`);
      }
    } else {
      // Remove from playing list
      this.currentlyPlaying = this.currentlyPlaying.filter(
        (item) =>
          !(item.url === media.url && item.tabId === tabId)
      );
      console.log(`Activity: Media stopped on ${media.url} (tab ${tabId})`);
    }

    this.mediaPlaying = this.currentlyPlaying.length > 0;
    console.log(`Activity: Media playing = ${this.mediaPlaying} (${this.currentlyPlaying.length} videos)`);
  }

  /**
   * Remove all media entries for a specific tab
   */
  private removeMediaForTab(tabId: number) {
    const countBefore = this.currentlyPlaying.length;
    this.currentlyPlaying = this.currentlyPlaying.filter(
      (item) => item.tabId !== tabId
    );

    if (this.currentlyPlaying.length !== countBefore) {
      this.mediaPlaying = this.currentlyPlaying.length > 0;
      console.log(`Activity: Removed media for closed tab ${tabId}`);
    }
  }

  /**
   * Initialize activity state on startup
   */
  public async initialize() {
    // Check idle state
    const idleState = await chrome.idle.queryState(60); // Use default threshold
    this.idle = idleState === 'locked' || idleState === 'idle';

    // Check window focus
    try {
      const currentWindow = await chrome.windows.getCurrent();
      this.windowUnfocused = !currentWindow.focused;
    } catch (error) {
      console.error('Error checking window focus:', error);
      this.windowUnfocused = true; // Assume unfocused on error
    }

    console.log('Activity Monitor initialized:', this.getState());
  }
}
