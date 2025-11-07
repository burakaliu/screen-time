import { useState, useEffect } from 'react';
import { DayData } from '../../background/storage';

/**
 * Hook to fetch and listen for time data for a specific date
 */
export function useTimeData(dateKey: string) {
  const [data, setData] = useState<DayData>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const fetchData = async () => {
      try {
        setLoading(true);
        const result = await chrome.storage.local.get(dateKey);
        if (mounted) {
          setData(result[dateKey] || {});
          setError(null);
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Failed to fetch data');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchData();

    // Listen for changes
    const handleStorageChange = (
      changes: { [key: string]: chrome.storage.StorageChange },
      areaName: string
    ) => {
      if (areaName === 'local' && changes[dateKey]) {
        setData(changes[dateKey].newValue || {});
      }
    };

    chrome.storage.onChanged.addListener(handleStorageChange);

    return () => {
      mounted = false;
      chrome.storage.onChanged.removeListener(handleStorageChange);
    };
  }, [dateKey]);

  return { data, loading, error };
}

/**
 * Hook to fetch time data for multiple dates
 */
export function useMultipleDaysData(dateKeys: string[]) {
  const [data, setData] = useState<{ [dateKey: string]: DayData }>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const fetchData = async () => {
      try {
        setLoading(true);
        const result = await chrome.storage.local.get(dateKeys);
        if (mounted) {
          setData(result);
          setError(null);
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Failed to fetch data');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchData();

    // Listen for changes
    const handleStorageChange = (
      changes: { [key: string]: chrome.storage.StorageChange },
      areaName: string
    ) => {
      if (areaName === 'local') {
        // Use functional update to avoid stale closure
        setData(prevData => {
          const updatedData = { ...prevData };
          let hasChanges = false;

          dateKeys.forEach((key) => {
            if (changes[key]) {
              updatedData[key] = changes[key].newValue || {};
              hasChanges = true;
            }
          });

          return hasChanges ? updatedData : prevData;
        });
      }
    };

    chrome.storage.onChanged.addListener(handleStorageChange);

    return () => {
      mounted = false;
      chrome.storage.onChanged.removeListener(handleStorageChange);
    };
  }, [dateKeys.join(',')]); // Use join to create a stable dependency

  return { data, loading, error };
}
