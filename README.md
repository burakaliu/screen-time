# FocusLog - Browser Screen Time Tracker

A modern, beautiful Chrome extension that tracks your browsing time like iPhone's Screen Time. Built with React, TypeScript, and Tailwind CSS following Manifest V3 standards.

## Features

- **Passive Time Tracking**: Automatically tracks time spent on each website
- **Smart Idle Detection**: Stops tracking when you're away from your computer
- **Beautiful Dashboard**: View your browsing stats by day and week
- **Privacy First**: All data is stored locally on your device
- **Zero Performance Impact**: Event-driven architecture using Manifest V3

## Tech Stack

- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS v4
- **Charts**: Recharts
- **Routing**: React Router v6
- **Architecture**: Manifest V3 service worker

## Installation

### For Development

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Build the extension**:
   ```bash
   npm run build
   ```

3. **Load in Chrome**:
   - Open Chrome and navigate to `chrome://extensions/`
   - Enable "Developer mode" in the top right
   - Click "Load unpacked"
   - Select the `dist` folder

### For Production

Simply load the `dist` folder as an unpacked extension in Chrome.

## Development Commands

- **Build**: `npm run build` - Build the extension for production
- **Dev**: `npm run dev` - Start development mode (with watch)
- **Generate Icons**: `npm run generate-icons` - Create extension icons
- **Lint**: `npm run lint` - Check code quality

## How It Works

### Time Tracking Architecture

FocusLog uses a **100% event-driven architecture** to comply with Manifest V3:

1. **Tab Switches**: Tracks when you switch between tabs
2. **Window Focus**: Detects when you switch away from the browser
3. **Navigation**: Monitors URL changes within tabs
4. **Idle Detection**: Uses Chrome's idle API to detect inactivity
5. **Periodic Saves**: Saves session data every minute to prevent data loss

### Data Storage

- **chrome.storage.local**: Stores time data by date (format: `"YYYY-MM-DD": { "domain": seconds }`)
- **chrome.storage.sync**: Stores user settings (synced across devices)

## UI Components

### Popup
- Quick view of today's screen time
- Doughnut chart of top 5 sites
- List of all tracked sites
- Link to full dashboard

### Dashboard
Three main pages:

1. **Today**: Detailed view of today's browsing with charts and searchable site list
2. **Weekly**: Last 7 days overview with bar chart and top sites
3. **Settings**: Configure idle threshold and domain ignore list

## Project Structure

```
src/
├── background/           # Service worker (tracking logic)
│   ├── index.ts         # Event listeners
│   ├── timeTracker.ts   # Core tracking logic
│   └── storage.ts       # Storage abstraction
├── ui/                  # React UI
│   ├── components/      # Reusable components
│   ├── pages/          # Dashboard pages
│   ├── hooks/          # Custom React hooks
│   └── lib/            # Utility functions
├── popup.tsx           # Popup entry point
└── dashboard.tsx       # Dashboard entry point
```

## Branding

- **Primary**: `#3B82F6` (Blue)
- **Secondary**: `#10B981` (Green)
- **Font**: Inter

## License

MIT License - Use this code however you want!

---

**Version**: 1.0.0

hello
