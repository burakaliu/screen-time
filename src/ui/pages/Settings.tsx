import { useState, useEffect } from 'react';
import { useSettings } from '../hooks/useSettings';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Settings as SettingsIcon, Clock, EyeOff, Loader2, Check, X, Plus, Trash2 } from 'lucide-react';
import { LimitList } from '../components/LimitList';
import { NudgeSettings } from '../components/NudgeSettings';

const Settings = () => {
  const { settings, loading, error, updateSettings } = useSettings();
  const [idleMinutes, setIdleMinutes] = useState(Math.round(settings.idleThreshold / 60));
  const [newIgnoreDomain, setNewIgnoreDomain] = useState('');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');

  useEffect(() => {
    const minutes = Math.round(settings.idleThreshold / 60);
    console.log('Settings changed - idleThreshold:', settings.idleThreshold, 'seconds =', minutes, 'minutes');
    setIdleMinutes(minutes);
  }, [settings.idleThreshold]);

  const handleSaveIdleThreshold = async () => {
    setSaveStatus('saving');
    const idleSeconds = idleMinutes * 60;
    console.log('Saving idle threshold:', idleMinutes, 'minutes =', idleSeconds, 'seconds');
    const success = await updateSettings({ idleThreshold: idleSeconds });
    console.log('Save success:', success);
    setSaveStatus(success ? 'success' : 'error');
    setTimeout(() => setSaveStatus('idle'), 2000);
  };

  const handleAddIgnoreDomain = async () => {
    if (!newIgnoreDomain.trim()) return;

    const currentList = settings.ignoreList || [];
    const updatedList = [...currentList, newIgnoreDomain.trim()];
    const success = await updateSettings({ ignoreList: updatedList });

    if (success) {
      setNewIgnoreDomain('');
      setSaveStatus('success');
      setTimeout(() => setSaveStatus('idle'), 2000);
    } else {
      setSaveStatus('error');
      setTimeout(() => setSaveStatus('idle'), 2000);
    }
  };

  const handleRemoveIgnoreDomain = async (domain: string) => {
    const currentList = settings.ignoreList || [];
    const updatedList = currentList.filter((d) => d !== domain);
    await updateSettings({ ignoreList: updatedList });
  };

  // Safe access to ignoreList
  const ignoreList = settings.ignoreList || [];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="text-muted">Loading settings...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-96">
        <Card className="max-w-md">
          <CardContent className="pt-6">
            <p className="text-red-500 text-center">Error loading settings: {error}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold text-dark flex items-center gap-3">
          <SettingsIcon className="w-9 h-9 text-primary" />
          Settings
        </h1>
        <p className="text-muted mt-2 text-lg">Configure your FocusLog preferences</p>
      </div>

      {/* Save Status Alert */}
      {saveStatus === 'success' && (
        <Card className="border-2 border-green-500 bg-green-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-green-700">
              <Check className="w-5 h-5" />
              <span className="font-semibold">Settings saved successfully!</span>
            </div>
          </CardContent>
        </Card>
      )}

      {saveStatus === 'error' && (
        <Card className="border-2 border-red-500 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-red-700">
              <X className="w-5 h-5" />
              <span className="font-semibold">Failed to save settings. Please try again.</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Idle Detection and Ignored Domains - Side by Side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Idle Detection Settings */}
        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" />
              <CardTitle>Idle Detection</CardTitle>
            </div>
            <CardDescription>
              Set how long you need to be inactive before FocusLog stops tracking time
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3">
                <Input
                  type="number"
                  min="1"
                  max="60"
                  value={idleMinutes}
                  onChange={(e) => setIdleMinutes(Number(e.target.value))}
                  className="w-20 text-center text-lg font-semibold"
                />
                <span className="text-dark font-medium">minutes</span>
              </div>
              <Button
                onClick={handleSaveIdleThreshold}
                disabled={saveStatus === 'saving'}
                className="ml-auto"
              >
                {saveStatus === 'saving' ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    Save Changes
                  </>
                )}
              </Button>
            </div>
            <p className="text-sm text-muted mt-4 p-3 bg-gray-50 rounded-lg border border-border">
              💡 Tip: Setting this to a lower value means more accurate tracking, but you'll need to move your mouse/keyboard more frequently to stay "active"
            </p>
          </CardContent>
        </Card>

        {/* Ignored Domains */}
        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader>
            <div className="flex items-center gap-2">
              <EyeOff className="w-5 h-5 text-primary" />
              <CardTitle>Ignored Domains</CardTitle>
            </div>
            <CardDescription>
              Sites that should not be tracked. Enter a domain or keyword to exclude from tracking
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Add Domain Form */}
            <div className="flex gap-2 mb-6">
              <Input
                type="text"
                placeholder="e.g., localhost or internal.company.com"
                value={newIgnoreDomain}
                onChange={(e) => setNewIgnoreDomain(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddIgnoreDomain()}
                className="flex-1"
              />
              <Button onClick={handleAddIgnoreDomain} variant="secondary">
                <Plus className="w-4 h-4 mr-2" />
                Add
              </Button>
            </div>

            {/* Ignored Domains List */}
            <div className="space-y-2">
              {ignoreList.length === 0 ? (
                <div className="text-center py-8 text-muted bg-gray-50 rounded-lg border border-dashed border-border">
                  <EyeOff className="w-12 h-12 mx-auto mb-2 opacity-30" />
                  <p>No ignored domains yet</p>
                  <p className="text-sm mt-1">Add domains above to exclude them from tracking</p>
                </div>
              ) : (
                ignoreList.map((domain) => (
                  <div
                    key={domain}
                    className="flex items-center justify-between p-4 bg-gradient-to-r from-white to-gray-50 border border-border rounded-lg hover:border-primary/50 transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-primary"></div>
                      <span className="font-semibold text-dark">{domain}</span>
                    </div>
                    <Button
                      onClick={() => handleRemoveIgnoreDomain(domain)}
                      variant="ghost"
                      size="sm"
                      className="text-red-500 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4 mr-1" />
                      Remove
                    </Button>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Focus Nudge Section */}
      <NudgeSettings />

      {/* Time Limits Section */}
      <LimitList />

      {/* About Section */}
      <Card className="border-2 border-primary/20 bg-gradient-to-r from-primary/5 to-secondary/5">
        <CardHeader>
          <CardTitle className="text-base">About FocusLog</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm text-muted">
            <p><strong className="text-dark">Version:</strong> 1.0.0</p>
            <p><strong className="text-dark">Privacy:</strong> All data is stored locally on your device</p>
            <p><strong className="text-dark">Tech Stack:</strong> React, TypeScript, Tailwind CSS</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Settings;
