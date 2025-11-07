# Development Guide - FocusLog

## Architecture Overview

FocusLog is built with a clean separation between the **background service worker** (tracking logic) and the **React UI** (popup and dashboard).

### Key Design Principles

1. **Event-Driven**: No persistent background processes (Manifest V3 requirement)
2. **Type-Safe**: TypeScript throughout with strict type checking
3. **Modular**: Clear separation of concerns
4. **Performance**: Minimal overhead, no polling

## Project Structure

```
src/
├── background/
│   ├── index.ts           # Main service worker entry point
│   ├── timeTracker.ts     # Core tracking logic and state management
│   └── storage.ts         # Chrome storage abstraction layer
├── ui/
│   ├── components/        # Reusable React components
│   │   ├── BarChart.tsx
│   │   ├── DoughnutChart.tsx
│   │   ├── SiteList.tsx
│   │   └── StatCard.tsx
│   ├── pages/             # Full-page dashboard views
│   │   ├── Today.tsx
│   │   ├── Weekly.tsx
│   │   └── Settings.tsx
│   ├── hooks/             # Custom React hooks
│   │   ├── useTimeData.ts
│   │   └── useSettings.ts
│   ├── lib/               # Pure utility functions
│   │   ├── formatTime.ts
│   │   ├── dateUtils.ts
│   │   └── domainUtils.ts
│   ├── App.tsx            # Dashboard app with routing
│   └── Popup.tsx          # Popup view
├── popup.tsx              # Popup entry point
└── dashboard.tsx          # Dashboard entry point
```

## Background Service Worker

### Core Files

#### `background/index.ts`
The main entry point that registers all event listeners:
- `chrome.runtime.onInstalled` - Initialize on install
- `chrome.tabs.onActivated` - Tab switches
- `chrome.windows.onFocusChanged` - Window focus changes
- `chrome.idle.onStateChanged` - Idle detection
- `chrome.webNavigation.*` - URL changes
- `chrome.alarms.onAlarm` - Periodic saves

#### `background/timeTracker.ts`
Manages the active tracking session:
- `activeSession` - In-memory state of current session
- `startNewSession()` - Begin tracking a domain
- `recordCurrentSession()` - Save current session to storage
- `extractDomain()` - Parse domain from URL
- Event handlers for each Chrome API event

#### `background/storage.ts`
Abstraction layer for all Chrome storage operations:
- Type-safe storage interfaces
- `getDayData()` - Fetch data for a specific date
- `incrementDomainTime()` - Add time to a domain
- `getSettings()` / `saveSettings()` - User preferences

### Data Flow

```
User browses → Chrome event → Event listener (index.ts)
                                      ↓
                         Call appropriate handler (timeTracker.ts)
                                      ↓
                         Update activeSession or save to storage
                                      ↓
                         Chrome storage (storage.ts)
```

## UI Architecture

### React Components

#### Popup (`ui/Popup.tsx`)
- Lightweight view for browser action
- Shows today's summary
- Links to full dashboard

#### Dashboard (`ui/App.tsx`)
- Full-featured SPA with React Router
- HashRouter for Chrome extension compatibility
- Three main pages (Today, Weekly, Settings)

### Custom Hooks

#### `useTimeData(dateKey)`
Fetches and subscribes to time data for a specific date:
- Returns `{ data, loading, error }`
- Automatically updates on storage changes

#### `useMultipleDaysData(dateKeys)`
Fetches data for multiple dates (used in Weekly view):
- More efficient than multiple `useTimeData` calls
- Returns aggregated data object

#### `useSettings()`
Manages user settings with sync:
- Returns `{ settings, loading, error, updateSettings }`
- Syncs across devices via `chrome.storage.sync`

### Utility Libraries

#### `lib/formatTime.ts`
Time formatting functions:
- `formatTime(seconds)` → "1h 30m"
- `formatTimeDetailed(seconds)` → "1h 30m 45s"
- `formatHours(seconds)` → "1.5h"

#### `lib/dateUtils.ts`
Date manipulation:
- `getCurrentDateKey()` → "2025-10-24"
- `getLastNDaysKeys(n)` → ["2025-10-24", "2025-10-23", ...]
- `formatDateForDisplay(dateKey)` → "Mon, Oct 24"

#### `lib/domainUtils.ts`
Domain-related utilities:
- `getFaviconUrl(domain)` - Get favicon for a domain
- `sortDomainsByTime(data)` - Sort domains by time spent
- `getTopDomains(data, n)` - Get top N domains

## Build System

### Vite Configuration

The `vite.config.ts` handles multiple entry points:

```typescript
{
  input: {
    popup: 'public/popup.html',
    dashboard: 'public/dashboard.html',
    background: 'src/background/index.ts',
  }
}
```

### Build Pipeline

1. TypeScript compilation (`tsc -b`)
2. Vite bundling (with React Fast Refresh)
3. Post-build cleanup (`post-build.js`)

Output structure:
```
dist/
├── popup.html
├── dashboard.html
├── background.js
├── manifest.json
├── icons/
└── assets/
```

## TypeScript Configuration

### `tsconfig.app.json`
- Chrome types included (`"types": ["chrome"]`)
- Strict mode disabled for faster development
- Module resolution: "bundler"

## Styling

### Tailwind CSS v4
- Utility classes throughout
- Custom theme with brand colors
- Component classes defined in `src/index.css`

### Color Scheme
```css
--primary: #3B82F6   /* Blue */
--secondary: #10B981 /* Green */
--dark: #1A202C      /* Near-black */
--light: #F7FAFC     /* Off-white */
--border: #CBD5E0    /* Grey */
```

## Testing Workflow

### Manual Testing

1. **Build the extension**:
   ```bash
   npm run build
   ```

2. **Load in Chrome**:
   - Go to `chrome://extensions/`
   - Enable Developer mode
   - Load unpacked → select `dist` folder

3. **Test scenarios**:
   - Browse multiple tabs
   - Switch between windows
   - Go idle (wait for idle threshold)
   - Check popup and dashboard
   - Modify settings

### Debugging

#### Background Service Worker
1. Go to `chrome://extensions/`
2. Find FocusLog
3. Click "service worker" link
4. Opens DevTools for background script

#### Popup / Dashboard
1. Right-click the extension icon
2. Select "Inspect popup" or "Inspect options"
3. DevTools opens for UI

### Common Issues

**Service worker inactive**
- Chrome hibernates service workers after 30 seconds of inactivity
- This is normal - it reactivates on events
- Check console logs to verify events are firing

**Storage not updating**
- Check `chrome://extensions/` → FocusLog → "Errors"
- Inspect storage: DevTools → Application → Storage → Extensions

## Adding New Features

### Example: Add a "Clear Data" Button

1. **Add storage function** (`storage.ts`):
   ```typescript
   export async function clearAllData(): Promise<void> {
     const allData = await chrome.storage.local.get(null);
     const dateKeys = Object.keys(allData).filter(key =>
       /^\d{4}-\d{2}-\d{2}$/.test(key)
     );
     await chrome.storage.local.remove(dateKeys);
   }
   ```

2. **Add UI button** (`Settings.tsx`):
   ```tsx
   const handleClearData = async () => {
     if (confirm('Clear all tracking data?')) {
       // Import and call clearAllData
     }
   };
   ```

3. **Rebuild and test**:
   ```bash
   npm run build
   ```

## Performance Considerations

### Service Worker
- No `setInterval` - use `chrome.alarms` instead
- Minimize in-memory state
- Batch storage writes when possible

### React UI
- Use `useMemo` for expensive calculations
- Lazy load components with `React.lazy()` if needed
- Optimize re-renders with `React.memo()`

### Storage
- Keep day data structure flat
- Use `chrome.storage.local` for large data
- Use `chrome.storage.sync` only for settings

## Resources

- [Chrome Extension Documentation](https://developer.chrome.com/docs/extensions/)
- [Manifest V3 Migration Guide](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)
- [React Documentation](https://react.dev/)
- [Vite Documentation](https://vite.dev/)

---

Happy coding!
