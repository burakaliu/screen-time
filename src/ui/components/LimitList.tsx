import { useEffect, useState } from 'react';
import { Shield, Loader2, Plus } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { LimitItem } from './LimitItem';
import { AddLimitForm } from './AddLimitForm';
import { AlertDialog, ConfirmDialog } from './ConfirmDialog';
import { Button } from './ui/button';
import { getLimits, saveLimits, clearDomainBlockStatus, formatDateKey, type TimeLimitRule } from '../../background/storage';

interface DialogState {
  type: 'alert' | 'confirm' | null;
  title: string;
  message: string;
  onConfirm?: () => void;
}

export const LimitList = () => {
  const [limits, setLimits] = useState<Record<string, TimeLimitRule>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [dialog, setDialog] = useState<DialogState>({
    type: null,
    title: '',
    message: '',
  });

  // Load limits on mount
  useEffect(() => {
    loadLimits();
  }, []);

  // Listen for changes to limits in storage
  useEffect(() => {
    const handleStorageChange = (
      changes: { [key: string]: chrome.storage.StorageChange },
      areaName: string
    ) => {
      if (areaName === 'sync' && changes.focusLogLimits) {
        const newLimits = changes.focusLogLimits.newValue;
        if (newLimits) {
          setLimits(newLimits);
        }
      }
    };

    chrome.storage.onChanged.addListener(handleStorageChange);

    return () => {
      chrome.storage.onChanged.removeListener(handleStorageChange);
    };
  }, []);

  const loadLimits = async () => {
    try {
      setLoading(true);
      setError('');
      const loadedLimits = await getLimits();
      setLimits(loadedLimits);
    } catch (err) {
      setError('Failed to load time limits');
      console.error('Error loading limits:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddLimit = async (domain: string, limitInSeconds: number): Promise<boolean> => {
    try {
      // Check if limit already exists
      if (limits[domain]) {
        setDialog({
          type: 'alert',
          title: 'Time Limit Already Exists',
          message: `A time limit for ${domain} already exists. Delete it first to create a new one.`,
        });
        return false;
      }

      // Fetch favicon URL
      const faviconUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;

      // Create new limit rule
      const newRule: TimeLimitRule = {
        domain,
        limitInSeconds,
        isEnabled: true,
        faviconUrl,
      };

      // Add to limits object and save
      const updatedLimits = { ...limits, [domain]: newRule };
      await saveLimits(updatedLimits);
      setLimits(updatedLimits);

      return true;
    } catch (err) {
      console.error('Error adding limit:', err);
      return false;
    }
  };

  const handleToggleLimit = async (domain: string, isEnabled: boolean) => {
    try {
      const updatedLimits = {
        ...limits,
        [domain]: { ...limits[domain], isEnabled },
      };
      await saveLimits(updatedLimits);
      setLimits(updatedLimits);

      // If disabling the limit, clear today's block status for this domain
      if (!isEnabled) {
        const today = formatDateKey(new Date());
        await clearDomainBlockStatus(today, domain);
        console.log(`Cleared block status for ${domain} on ${today}`);
      }
    } catch (err) {
      console.error('Error toggling limit:', err);
    }
  };

  const handleDeleteLimit = async (domain: string) => {
    setDialog({
      type: 'confirm',
      title: 'Delete Time Limit',
      message: `Are you sure you want to delete the time limit for ${domain}? This action cannot be undone.`,
      onConfirm: async () => {
        try {
          const updatedLimits = { ...limits };
          delete updatedLimits[domain];
          await saveLimits(updatedLimits);
          setLimits(updatedLimits);
          setDialog({ type: null, title: '', message: '' });
        } catch (err) {
          console.error('Error deleting limit:', err);
          setDialog({ type: null, title: '', message: '' });
        }
      },
    });
  };

  const limitArray = Object.values(limits);

  if (loading) {
    return (
      <Card className="border-2">
        <CardContent className="pt-6">
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="border-2 border-red-200">
        <CardContent className="pt-6">
          <div className="text-center py-4 text-red-600">
            {error}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Add Limit Dialog */}
      <AddLimitForm 
        open={showForm} 
        onOpenChange={setShowForm}
        onAdd={handleAddLimit} 
      />

      {/* Current Limits */}
      <Card className="border-2 hover:border-primary/50 transition-colors">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              <div>
                <CardTitle>Time Limits</CardTitle>
                <CardDescription className="mt-1">
                  Manage your daily time limits for specific websites
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button onClick={() => setShowForm(!showForm)} size="sm" className="flex items-center">
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {limitArray.length === 0 ? (
            <div className="text-center py-12 text-muted bg-gray-50 rounded-lg border border-dashed border-border">
              <Shield className="w-16 h-16 mx-auto mb-3 opacity-20" />
              <p className="text-lg font-semibold">No time limits set</p>
              <p className="text-sm mt-1">
                Click "Add Limit" above to start managing your browsing time
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {limitArray.map((rule) => (
                <LimitItem
                  key={rule.domain}
                  rule={rule}
                  onToggle={handleToggleLimit}
                  onDelete={handleDeleteLimit}
                />
              ))}
            </div>
          )}

          {limitArray.length > 0 && (
            <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-700">
              💡 <strong>Tip:</strong> Time limits reset daily at midnight. Toggle the switch to temporarily disable a limit without deleting it.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Custom Dialogs */}
      <AlertDialog
        isOpen={dialog.type === 'alert'}
        title={dialog.title}
        message={dialog.message}
        variant="warning"
        onClose={() => setDialog({ type: null, title: '', message: '' })}
      />

      <ConfirmDialog
        isOpen={dialog.type === 'confirm'}
        title={dialog.title}
        message={dialog.message}
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
        onConfirm={() => dialog.onConfirm?.()}
        onCancel={() => setDialog({ type: null, title: '', message: '' })}
      />
    </div>
  );
};
