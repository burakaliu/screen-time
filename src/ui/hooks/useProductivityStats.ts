import { useState, useEffect } from 'react';
import { getSiteTags, type SiteTags } from '../../background/storage';

export interface ProductivityStats {
  productive: number;
  neutral: number;
  distracting: number;
  total: number;
  productivePercentage: number;
}

export function useProductivityStats(data: { [domain: string]: number }): {
  stats: ProductivityStats;
  tags: SiteTags;
  loading: boolean;
} {
  const [tags, setTags] = useState<SiteTags>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadTags = async () => {
      try {
        const siteTags = await getSiteTags();
        setTags(siteTags);
      } catch (error) {
        console.error('Error loading site tags:', error);
      } finally {
        setLoading(false);
      }
    };

    loadTags();

    // Listen for tag changes
    const handleChange = (changes: { [key: string]: chrome.storage.StorageChange }, areaName: string) => {
      if (areaName === 'sync' && changes.siteTags) {
        setTags(changes.siteTags.newValue || {});
      }
    };

    chrome.storage.onChanged.addListener(handleChange);

    return () => {
      chrome.storage.onChanged.removeListener(handleChange);
    };
  }, []);

  const stats: ProductivityStats = {
    productive: 0,
    neutral: 0,
    distracting: 0,
    total: 0,
    productivePercentage: 0,
  };

  Object.entries(data).forEach(([domain, seconds]) => {
    const tag = tags[domain];
    if (tag === 'productive') {
      stats.productive += seconds;
    } else if (tag === 'distracting') {
      stats.distracting += seconds;
    } else {
      stats.neutral += seconds;
    }
    stats.total += seconds;
  });

  // Calculate productivity percentage based only on productive + distracting time
  // Neutral sites don't impact the score
  const scorableTime = stats.productive + stats.distracting;
  stats.productivePercentage = scorableTime > 0 ? Math.round((stats.productive / scorableTime) * 100) : 0;

  return { stats, tags, loading };
}
