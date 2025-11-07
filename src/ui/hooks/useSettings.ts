import { useState, useEffect } from 'react';
import { Settings } from '../../background/storage';

const DEFAULT_SETTINGS: Settings = {
  idleThreshold: 60,
  ignoreList: ['newtab', 'extensions', 'chrome'],
};

/**
 * Hook to manage user settings
 */
export function useSettings() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const fetchSettings = async () => {
      try {
        setLoading(true);
        const result = await chrome.storage.sync.get('settings');
        console.log('Fetched settings from storage:', result.settings);
        if (mounted) {
          // Merge with defaults to ensure all fields are present
          const loadedSettings = result.settings || {};
          const mergedSettings = {
            ...DEFAULT_SETTINGS,
            ...loadedSettings,
          };
          setSettings(mergedSettings);
          setError(null);
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Failed to fetch settings');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchSettings();

    // Listen for changes
    const handleStorageChange = (
      changes: { [key: string]: chrome.storage.StorageChange },
      areaName: string
    ) => {
      if (areaName === 'sync' && changes.settings) {
        const newSettings = changes.settings.newValue || {};
        // Merge with defaults to ensure all fields are present
        const mergedSettings = {
          ...DEFAULT_SETTINGS,
          ...newSettings,
        };
        setSettings(mergedSettings);
      }
    };

    chrome.storage.onChanged.addListener(handleStorageChange);

    return () => {
      mounted = false;
      chrome.storage.onChanged.removeListener(handleStorageChange);
    };
  }, []);

  const updateSettings = async (newSettings: Partial<Settings>) => {
    try {
      const updated = { ...settings, ...newSettings };
      console.log('Updating settings to:', updated);
      await chrome.storage.sync.set({ settings: updated });
      console.log('Settings saved to chrome.storage.sync');
      setSettings(updated);
      setError(null);
      return true;
    } catch (err) {
      console.error('Failed to update settings:', err);
      setError(err instanceof Error ? err.message : 'Failed to update settings');
      return false;
    }
  };

  return { settings, loading, error, updateSettings };
}
