import { useState } from 'react';
import { Trash2, Clock } from 'lucide-react';
import { Button } from './ui/button';
import { Switch } from './ui/switch';
import type { TimeLimitRule } from '../../background/storage';

interface LimitItemProps {
  rule: TimeLimitRule;
  onToggle: (domain: string, isEnabled: boolean) => Promise<void>;
  onDelete: (domain: string) => Promise<void>;
}

/**
 * Format seconds into a readable time string
 */
function formatTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours > 0 && minutes > 0) {
    return `${hours}h ${minutes}m`;
  } else if (hours > 0) {
    return `${hours}h`;
  } else if (minutes > 0) {
    return `${minutes}m`;
  } else {
    return '< 1m';
  }
}

export const LimitItem = ({ rule, onToggle, onDelete }: LimitItemProps) => {
  const [isToggling, setIsToggling] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleToggle = async (checked: boolean) => {
    setIsToggling(true);
    try {
      await onToggle(rule.domain, checked);
    } finally {
      setIsToggling(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await onDelete(rule.domain);
    } catch (error) {
      setIsDeleting(false);
    }
  };

  return (
    <div
      className={`flex items-center justify-between p-4 bg-gradient-to-r border rounded-lg transition-all group ${
        rule.isEnabled
          ? 'from-white to-red-50 border-red-200 hover:border-red-400'
          : 'from-white to-gray-50 border-border hover:border-primary/50 opacity-60'
      }`}
    >
      {/* Left side: Favicon, Domain, and Time Limit */}
      <div className="flex items-center gap-4 flex-1">
        {/* Favicon */}
        <img
          src={rule.faviconUrl}
          alt={`${rule.domain} icon`}
          className="w-8 h-8 rounded"
          onError={(e) => {
            // Fallback to a default icon if favicon fails to load
            e.currentTarget.src = `https://www.google.com/s2/favicons?domain=${rule.domain}`;
          }}
        />

        {/* Domain and Time */}
        <div className="flex flex-col">
          <span className="font-semibold text-dark">{rule.domain}</span>
          <div className="flex items-center gap-1 text-sm text-muted">
            <Clock className="w-3.5 h-3.5" />
            <span>{formatTime(rule.limitInSeconds)} per day</span>
          </div>
        </div>
      </div>

      {/* Right side: Toggle and Delete */}
      <div className="flex items-center gap-4">
        {/* Toggle Switch */}
        <div className="flex items-center gap-2">
          <Switch
            checked={rule.isEnabled}
            onCheckedChange={handleToggle}
            disabled={isToggling}
            aria-label={rule.isEnabled ? `${rule.domain} enabled` : `${rule.domain} disabled`}
          />
        </div>

        {/* Delete Button */}
        <Button
          onClick={handleDelete}
          disabled={isDeleting}
          variant="ghost"
          size="icon"
          className="text-red-500 hover:text-red-700"
          title="Delete limit"
          aria-label={`Delete ${rule.domain} time limit`}
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
};
