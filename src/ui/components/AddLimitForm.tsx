import { useState } from 'react';
import { Plus, Loader2 } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';

interface AddLimitFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (domain: string, limitInSeconds: number) => Promise<boolean>;
}

export const AddLimitForm = ({ open, onOpenChange, onAdd }: AddLimitFormProps) => {
  const [domain, setDomain] = useState('');
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(30);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validate domain
    const cleanDomain = domain.trim().replace(/^(https?:\/\/)?(www\.)?/, '');
    if (!cleanDomain) {
      setError('Please enter a domain');
      return;
    }

    // Validate time
    const totalSeconds = hours * 3600 + minutes * 60;
    if (totalSeconds <= 0) {
      setError('Time limit must be greater than 0');
      return;
    }

    // Maximum limit of 12 hours
    const MAX_SECONDS = 12 * 3600; // 12 hours
    if (totalSeconds > MAX_SECONDS) {
      setError('Time limit cannot exceed 12 hours per day');
      return;
    }

    setIsSubmitting(true);
    try {
      const success = await onAdd(cleanDomain, totalSeconds);
      if (success) {
        // Clear form on success
        setDomain('');
        setHours(0);
        setMinutes(30);
        // Close the dialog
        onOpenChange(false);
      } else {
        setError('Failed to add time limit. Please try again.');
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="w-5 h-5 text-blue-500" />
            Add Time Limit
          </DialogTitle>
          <DialogDescription>
            Set a daily time limit for a specific website
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Domain Input */}
          <div>
            <label htmlFor="domain" className="block text-sm font-medium text-dark mb-2">
              Domain
            </label>
            <Input
              id="domain"
              type="text"
              placeholder="e.g., youtube.com or reddit.com"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              disabled={isSubmitting}
              className="w-full"
            />
            <p className="text-xs text-muted mt-1">
              Enter just the domain without https:// or www.
            </p>
          </div>

          {/* Time Limit Inputs */}
          <div>
            <label className="block text-sm font-medium text-dark mb-2">
              Daily Time Limit
            </label>
            <div className="flex gap-3">
              {/* Hours */}
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min="0"
                    max="12"
                    value={hours}
                    onChange={(e) => setHours(Number(e.target.value))}
                    disabled={isSubmitting}
                    className="w-full text-center text-lg font-semibold"
                  />
                  <span className="text-dark font-medium">hours</span>
                </div>
              </div>

              {/* Minutes */}
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min="0"
                    max="59"
                    step="5"
                    value={minutes}
                    onChange={(e) => setMinutes(Number(e.target.value))}
                    disabled={isSubmitting}
                    className="w-full text-center text-lg font-semibold"
                  />
                  <span className="text-dark font-medium">minutes</span>
                </div>
              </div>
            </div>
            <p className="text-xs text-muted mt-1">
              Access will be blocked once this limit is reached each day (max: 12 hours)
            </p>
          </div>

          {/* Quick Preset Buttons */}
          <div className="pt-2 border-t border-border">
            <p className="text-xs text-muted mb-2">Quick presets:</p>
            <div className="flex gap-2 flex-wrap">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => { setHours(0); setMinutes(30); }}
                disabled={isSubmitting}
              >
                30 min
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => { setHours(1); setMinutes(0); }}
                disabled={isSubmitting}
              >
                1 hour
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => { setHours(2); setMinutes(0); }}
                disabled={isSubmitting}
              >
                2 hours
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => { setHours(3); setMinutes(0); }}
                disabled={isSubmitting}
              >
                3 hours
              </Button>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {error}
            </div>
          )}
        </form>

        <DialogFooter>
          <Button
            type="button"
            variant="secondary"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
            onClick={handleSubmit}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Adding...
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 mr-2" />
                Add Limit
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
