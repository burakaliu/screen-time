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

interface AddNudgeRuleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (domain: string, durationMinutes: number) => Promise<void>;
  existingDomains: string[];
}

export const AddNudgeRuleDialog = ({ open, onOpenChange, onAdd, existingDomains }: AddNudgeRuleDialogProps) => {
  const [domain, setDomain] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(20);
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

    // Check if domain already exists
    if (existingDomains.includes(cleanDomain)) {
      setError('A nudge rule for this website already exists');
      return;
    }

    // Validate duration
    if (durationMinutes < 1 || durationMinutes > 120) {
      setError('Duration must be between 1 and 120 minutes');
      return;
    }

    setIsSubmitting(true);
    try {
      await onAdd(cleanDomain, durationMinutes);
      // Clear form on success
      setDomain('');
      setDurationMinutes(20);
      // Close the dialog
      onOpenChange(false);
    } catch (err) {
      setError('An error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="w-5 h-5 text-blue-500" />
            Add Nudge Rule
          </DialogTitle>
          <DialogDescription>
            Set a gentle reminder for a specific website
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Domain Input */}
          <div>
            <label htmlFor="domain" className="block text-sm font-medium text-dark mb-2">
              Website
            </label>
            <Input
              id="domain"
              type="text"
              placeholder="e.g., youtube.com or twitter.com"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              disabled={isSubmitting}
              className="w-full"
            />
            <p className="text-xs text-muted mt-1">
              Enter just the domain without https:// or www.
            </p>
          </div>

          {/* Duration Input */}
          <div>
            <label className="block text-sm font-medium text-dark mb-2">
              Nudge after continuous browsing for:
            </label>
            <div className="flex items-center gap-3">
              <Input
                type="number"
                min="1"
                max="120"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                disabled={isSubmitting}
                className="w-24 text-center text-lg font-semibold"
              />
              <span className="text-dark font-medium">minutes</span>
            </div>
            <p className="text-xs text-muted mt-1">
              You'll get a notification if you stay on this site for this long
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
                onClick={() => setDurationMinutes(10)}
                disabled={isSubmitting}
              >
                10 min
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setDurationMinutes(20)}
                disabled={isSubmitting}
              >
                20 min
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setDurationMinutes(30)}
                disabled={isSubmitting}
              >
                30 min
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setDurationMinutes(60)}
                disabled={isSubmitting}
              >
                1 hour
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
                Add Rule
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
