/**
 * Video Detection Content Script
 * Monitors HTML5 video elements and reports playback state to background script
 */

// Track which videos we're already monitoring
const monitoredVideos = new WeakSet<HTMLVideoElement>();

/**
 * Send video state message to background script
 */
function sendVideoState(video: HTMLVideoElement, state: 'playing' | 'paused') {
  const message = {
    type: 'playingMedia',
    playingMedia: {
      videoSource: state,
      url: window.location.hostname,
    },
  };

  chrome.runtime.sendMessage(message).catch((error) => {
    // Ignore errors (extension might be reloading)
    console.debug('Failed to send video state:', error);
  });
}

/**
 * Attach event listeners to a video element
 */
function monitorVideo(video: HTMLVideoElement) {
  if (monitoredVideos.has(video)) {
    return; // Already monitoring this video
  }

  monitoredVideos.add(video);

  // Video starts playing
  video.addEventListener('play', () => {
    console.log('FocusLog: Video started playing');
    sendVideoState(video, 'playing');
  });

  // Video pauses
  video.addEventListener('pause', () => {
    console.log('FocusLog: Video paused');
    sendVideoState(video, 'paused');
  });

  // Video ends
  video.addEventListener('ended', () => {
    console.log('FocusLog: Video ended');
    sendVideoState(video, 'paused');
  });

  // Video source is emptied/changed
  video.addEventListener('emptied', () => {
    console.log('FocusLog: Video emptied');
    sendVideoState(video, 'paused');
  });

  // Check if video is already playing when we start monitoring
  if (!video.paused && !video.ended) {
    console.log('FocusLog: Found already-playing video');
    sendVideoState(video, 'playing');
  }
}

/**
 * Scan the page for video elements
 */
function scanForVideos() {
  const videos = document.querySelectorAll('video');
  videos.forEach((video) => monitorVideo(video as HTMLVideoElement));
}

/**
 * Set up MutationObserver to watch for new video elements
 */
function setupVideoObserver() {
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      // Check added nodes for video elements
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          const element = node as Element;

          // Check if the node itself is a video
          if (element.tagName === 'VIDEO') {
            monitorVideo(element as HTMLVideoElement);
          }

          // Check if any children are videos
          const videos = element.querySelectorAll('video');
          videos.forEach((video) => monitorVideo(video as HTMLVideoElement));
        }
      });
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  return observer;
}

/**
 * Initialize video detection
 */
function init() {
  // Scan for existing videos
  scanForVideos();

  // Watch for new videos
  setupVideoObserver();

  // Send "paused" message when page unloads to clean up state
  window.addEventListener('beforeunload', () => {
    const message = {
      type: 'playingMedia',
      playingMedia: {
        videoSource: 'paused',
        url: window.location.hostname,
      },
    };
    chrome.runtime.sendMessage(message).catch(() => {
      // Ignore errors on unload
    });
  });

  console.log('FocusLog: Video detection initialized');
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
