import { useState, useMemo, useEffect } from 'react';
import { formatTime } from '../lib/formatTime';
import { getFaviconUrl, sortDomainsByTime } from '../lib/domainUtils';
import { Input } from './ui/input';
import { CheckCircle2, MinusCircle, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';

interface SiteListProps {
  data: { [domain: string]: number };
  showSearch?: boolean;
  colorMap?: { [domain: string]: string };
}

type ProductivityTag = 'productive' | 'neutral' | 'distracting';

const SiteList = ({ data, showSearch = false, colorMap = {} }: SiteListProps) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedDomain, setExpandedDomain] = useState<string | null>(null);
  const [domainTags, setDomainTags] = useState<{ [domain: string]: ProductivityTag }>({});

  // Load tags from storage
  useEffect(() => {
    chrome.storage.sync.get('siteTags', (result) => {
      if (result.siteTags) {
        setDomainTags(result.siteTags);
      }
    });

    // Listen for tag changes
    const handleStorageChange = (changes: any, areaName: string) => {
      if (areaName === 'sync' && changes.siteTags) {
        setDomainTags(changes.siteTags.newValue || {});
      }
    };

    chrome.storage.onChanged.addListener(handleStorageChange);
    return () => chrome.storage.onChanged.removeListener(handleStorageChange);
  }, []);

  const sortedData = useMemo(() => {
    const sorted = sortDomainsByTime(data);
    if (!searchTerm) return sorted;

    return sorted.filter(([domain]) =>
      domain.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [data, searchTerm]);

  const handleDomainClick = (domain: string) => {
    setExpandedDomain(expandedDomain === domain ? null : domain);
  };

  const handleTagSelect = async (domain: string, tag: ProductivityTag) => {
    try {
      // Update local state immediately for responsiveness
      setDomainTags((prev) => ({ ...prev, [domain]: tag }));

      // Save to storage
      const result = await chrome.storage.sync.get('siteTags');
      const tags = result.siteTags || {};
      tags[domain] = tag;
      await chrome.storage.sync.set({ siteTags: tags });

      console.log(`Tagged ${domain} as ${tag}`);
    } catch (error) {
      console.error('Error setting domain tag:', error);
    }
  };

  if (sortedData.length === 0 && !searchTerm) {
    return (
      <div className="text-center py-8 text-muted">
        No sites tracked yet. Start browsing!
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {showSearch && (
        <Input
          type="text"
          placeholder="Search sites..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full"
        />
      )}

      {sortedData.length === 0 ? (
        <div className="text-center py-4 text-muted">No sites match your search</div>
      ) : (
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {sortedData.map(([domain, time], index) => {
            const isExpanded = expandedDomain === domain;
            const currentTag = domainTags[domain];

            return (
              <div key={domain} className="bg-white border border-border rounded-lg overflow-hidden">
                {/* Main row - clickable */}
                <div
                  className="flex items-center justify-between p-3 hover:bg-gray-50 cursor-pointer transition-colors"
                  onClick={() => handleDomainClick(domain)}
                >
                  <div className="flex items-center space-x-3 flex-1 min-w-0">
                    <span className="text-muted font-medium text-sm w-6">{index + 1}</span>
                    {colorMap[domain] && (
                      <div
                        className="w-3 h-3 rounded-full flex-shrink-0"
                        style={{ backgroundColor: colorMap[domain] }}
                      />
                    )}
                    <img
                      src={getFaviconUrl(domain)}
                      alt={`${domain} favicon`}
                      className="w-6 h-6 flex-shrink-0"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                    <span className="font-medium text-dark truncate">{domain}</span>

                    {/* Current tag indicator */}
                    {currentTag && (
                      <span className="flex-shrink-0">
                        {currentTag === 'productive' && (
                          <CheckCircle2 className="w-4 h-4 text-green-500" />
                        )}
                        {currentTag === 'neutral' && (
                          <MinusCircle className="w-4 h-4 text-gray-500" />
                        )}
                        {currentTag === 'distracting' && (
                          <AlertCircle className="w-4 h-4 text-red-500" />
                        )}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 ml-4">
                    <span className="font-semibold text-primary">{formatTime(time)}</span>
                    {isExpanded ? (
                      <ChevronUp className="w-5 h-5 text-muted" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-muted" />
                    )}
                  </div>
                </div>

                {/* Expanded content - tag selection */}
                {isExpanded && (
                  <div className="px-3 pb-3 pt-1 border-t border-gray-100 bg-gray-50">
                    <p className="text-xs text-muted mb-2">Tag this site:</p>
                    <div className="flex gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleTagSelect(domain, 'productive');
                        }}
                        className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all ${
                          currentTag === 'productive'
                            ? 'bg-green-500 text-white shadow-md'
                            : 'bg-white text-green-700 border border-green-200 hover:bg-green-50'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Productive
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleTagSelect(domain, 'neutral');
                        }}
                        className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all ${
                          currentTag === 'neutral'
                            ? 'bg-gray-500 text-white shadow-md'
                            : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        <MinusCircle className="w-4 h-4" />
                        Neutral
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleTagSelect(domain, 'distracting');
                        }}
                        className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all ${
                          currentTag === 'distracting'
                            ? 'bg-red-500 text-white shadow-md'
                            : 'bg-white text-red-700 border border-red-200 hover:bg-red-50'
                        }`}
                      >
                        <AlertCircle className="w-4 h-4" />
                        Distracting
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SiteList;
