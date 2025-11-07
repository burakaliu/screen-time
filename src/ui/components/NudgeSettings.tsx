import { useEffect, useState } from 'react';
import { Bell, Plus, Loader2, Trash2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Switch } from './ui/switch';
import { AddNudgeRuleDialog } from './AddNudgeRuleDialog';
import { getNudgeRules, saveNudgeRules, type NudgeRule } from '../../background/storage';

export const NudgeSettings = () => {
  const [rules, setRules] = useState<Record<string, NudgeRule>>({});
  const [loading, setLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);

  // Load rules on mount
  useEffect(() => {
    loadRules();
  }, []);

  // Listen for changes to nudge rules in storage
  useEffect(() => {
    const handleStorageChange = (
      changes: { [key: string]: chrome.storage.StorageChange },
      areaName: string
    ) => {
      if (areaName === 'sync' && changes.nudgeRules) {
        const newRules = changes.nudgeRules.newValue;
        if (newRules) {
          setRules(newRules);
        }
      }
    };

    chrome.storage.onChanged.addListener(handleStorageChange);

    return () => {
      chrome.storage.onChanged.removeListener(handleStorageChange);
    };
  }, []);

  const loadRules = async () => {
    try {
      setLoading(true);
      const loadedRules = await getNudgeRules();
      setRules(loadedRules);
    } catch (err) {
      console.error('Error loading nudge rules:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddRule = async (domain: string, durationMinutes: number) => {
    const faviconUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;

    const newRule: NudgeRule = {
      domain,
      durationMinutes,
      isEnabled: true,
      faviconUrl,
    };

    const updatedRules = { ...rules, [domain]: newRule };
    await saveNudgeRules(updatedRules);
    setRules(updatedRules);
  };

  const handleToggleRule = async (domain: string, checked: boolean) => {
    const updatedRules = {
      ...rules,
      [domain]: { ...rules[domain], isEnabled: checked },
    };
    await saveNudgeRules(updatedRules);
    setRules(updatedRules);
  };

  const handleUpdateDuration = async (domain: string, durationMinutes: number) => {
    if (durationMinutes < 1 || durationMinutes > 120) return;

    const updatedRules = {
      ...rules,
      [domain]: { ...rules[domain], durationMinutes },
    };
    await saveNudgeRules(updatedRules);
    setRules(updatedRules);
  };

  const handleDeleteRule = async (domain: string) => {
    const updatedRules = { ...rules };
    delete updatedRules[domain];
    await saveNudgeRules(updatedRules);
    setRules(updatedRules);
  };

  const ruleArray = Object.values(rules);

  if (loading) {
    return (
      <Card className="border-2">
        <CardContent className="pt-6">
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Add Nudge Rule Dialog */}
      <AddNudgeRuleDialog
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
        onAdd={handleAddRule}
        existingDomains={Object.keys(rules)}
      />

      {/* Nudge Rules List */}
      <Card className="border-2 hover:border-primary/50 transition-colors">
        <CardHeader>
            <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-blue-500" />
              <div>
                <CardTitle>Focus Nudge</CardTitle>
                <CardDescription className="mt-1">
                  Get gentle reminders when browsing specific sites too long
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                onClick={() => setShowAddDialog(true)}
                size="sm"
                className="flex items-center"
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {ruleArray.length === 0 ? (
            <div className="text-center py-12 text-muted bg-gray-50 rounded-lg border border-dashed border-border">
              <Bell className="w-16 h-16 mx-auto mb-3 opacity-20" />
              <p className="text-lg font-semibold">No nudge rules set</p>
              <p className="text-sm mt-1">Click "Add Rule" to start getting gentle reminders</p>
            </div>
          ) : (
            <div className="space-y-3">
              {ruleArray.map((rule) => (
                <div
                  key={rule.domain}
                  className={`flex items-center justify-between p-4 bg-gradient-to-r border rounded-lg transition-all ${
                    rule.isEnabled
                      ? 'from-white to-blue-50 border-blue-200 hover:border-blue-400'
                      : 'from-white to-gray-50 border-border hover:border-primary/50 opacity-60'
                  }`}
                >
                  {/* Left: Favicon and Domain */}
                  <div className="flex items-center gap-4 flex-1">
                    <img
                      src={rule.faviconUrl}
                      alt={`${rule.domain} icon`}
                      className="w-8 h-8 rounded"
                      onError={(e) => {
                        e.currentTarget.src = `https://www.google.com/s2/favicons?domain=${rule.domain}`;
                      }}
                    />
                    <div className="flex flex-col">
                      <span className="font-semibold text-dark">{rule.domain}</span>
                      <div className="flex items-center gap-2 text-sm text-muted mt-1">
                        <span>Nudge after</span>
                        <Input
                          type="number"
                          min="1"
                          max="120"
                          value={rule.durationMinutes}
                          onChange={(e) => handleUpdateDuration(rule.domain, Number(e.target.value))}
                          disabled={!rule.isEnabled}
                          className="w-16 h-7 text-center text-sm font-semibold"
                        />
                        <span>minutes</span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Toggle and Delete */}
                  <div className="flex items-center gap-4">
                    {/* Toggle Switch */}
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={rule.isEnabled}
                        onCheckedChange={(checked) => handleToggleRule(rule.domain, checked)}
                        aria-label={rule.isEnabled ? `${rule.domain} enabled` : `${rule.domain} disabled`}
                      />
                    </div>

                    {/* Delete Button */}
                    <Button
                      onClick={() => handleDeleteRule(rule.domain)}
                      variant="ghost"
                      size="icon"
                      className="text-red-500 hover:text-red-700"
                      aria-label={`Delete ${rule.domain} nudge rule`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {ruleArray.length > 0 && (
            <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-700">
              <p className="font-semibold mb-1">How it works:</p>
              <ul className="text-xs space-y-1 list-disc list-inside">
                <li>Timer only runs on websites with active rules</li>
                <li>Resets when you switch tabs or become idle</li>
                <li>Non-blocking - you can dismiss and continue browsing</li>
              </ul>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
