# Quick Start Guide - FocusLog

## Installation Steps

### 1. Build the Extension

```bash
npm run build
```

This will create a `dist` folder with the built extension.

### 2. Load into Chrome

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer mode** (toggle in the top right)
3. Click **Load unpacked**
4. Select the `dist` folder from this project

### 3. Start Using FocusLog

- Click the FocusLog icon in your browser toolbar to see the popup
- Browse normally - FocusLog automatically tracks your time
- Click "View Full Dashboard" to see detailed stats

## What Gets Tracked?

- ✅ All websites you visit (except chrome:// and extension pages)
- ✅ Time spent on each tab
- ✅ Switches between tabs and windows
- ❌ Incognito/private browsing (for your privacy)

## Understanding the Dashboard

### Today Page
- Total time spent browsing today
- Number of different sites visited
- Visual chart showing time distribution
- Complete list of all sites with search

### Weekly Page
- Bar chart of the last 7 days
- Daily and weekly averages
- Top sites for the week

### Settings Page
- **Idle Threshold**: How long before FocusLog stops tracking (default: 60 seconds)
- **Ignore List**: Domains to exclude from tracking (e.g., "localhost", "192.168")

## Tips

1. **Idle Detection**: If you step away from your computer, tracking automatically pauses
2. **Privacy**: All data is stored locally - nothing is sent to any server
3. **Performance**: Zero impact on browsing - uses efficient event-driven tracking
4. **Data Storage**: Each day's data is stored separately for easy management

## Troubleshooting

### Extension Not Tracking
1. Check that the extension icon shows in your toolbar
2. Open the popup - it should show today's data
3. Check `chrome://extensions/` - ensure FocusLog is enabled

### No Data Showing
1. The extension needs to be loaded before you start browsing
2. Wait at least 1 minute - data is saved periodically
3. Try reloading the extension and browsing again

### Dashboard Not Opening
1. Right-click the extension icon
2. Select "Options" from the menu
3. Or click "View Full Dashboard" in the popup

## Development Mode

If you want to modify the code:

1. Make your changes in the `src` folder
2. Run `npm run build` to rebuild
3. Click the refresh icon in `chrome://extensions/` for FocusLog
4. Test your changes

## Next Steps

- Customize the ignore list in Settings
- Adjust the idle threshold to match your workflow
- Export your data (feature coming soon!)

---

Enjoy tracking your screen time with FocusLog!
