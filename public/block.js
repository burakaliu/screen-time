/**
 * Block Page Script
 * Handles URL parameters and button interactions
 */

document.addEventListener('DOMContentLoaded', () => {
    // Parse URL parameters
    const params = new URLSearchParams(window.location.search);
    const domain = params.get('domain');
    const favicon = params.get('favicon');

    // Update domain name if provided
    if (domain) {
        document.getElementById('domain-name').textContent = domain;
        document.title = `Time's Up for ${domain}!`;
    }

    // Update favicon if provided
    if (favicon) {
        const faviconElement = document.getElementById('favicon');
        const decodedFavicon = decodeURIComponent(favicon);

        // Set the favicon with error handling
        faviconElement.src = decodedFavicon;
        faviconElement.onerror = () => {
            // Fallback to extension icon if favicon fails to load
            faviconElement.src = 'icons/icon-128.png';
        };
    }

    // "Snooze" button - gives user 5 more minutes
    document.getElementById('snooze-btn').addEventListener('click', async () => {
        if (!domain) return;

        try {
            // Calculate snooze expiry time (5 minutes from now)
            const snoozeUntil = Date.now() + (5 * 60 * 1000); // 5 minutes

            // Save snooze status to storage
            await chrome.storage.local.set({
                [`snooze_${domain}`]: snoozeUntil
            });

            // Go back to the previous page
            window.history.back();
        } catch (error) {
            console.error('FocusLog: Error setting snooze:', error);
        }
    });

    // "Go Back" button - navigates to previous page
    document.getElementById('go-back-btn').addEventListener('click', () => {
        window.history.back();
    });

    // "Adjust Limits" button - opens the extension settings page
    document.getElementById('settings-btn').addEventListener('click', () => {
        // Open the options page defined in manifest.json
        chrome.runtime.openOptionsPage();
    });
});
