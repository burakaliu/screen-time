import { useMemo, useEffect, useState } from 'react';
import { useTimeData } from './hooks/useTimeData';
import { getCurrentDateKey } from './lib/dateUtils';
import { formatTime } from './lib/formatTime';
import { calculateTotalTime, getTopDomains, getOtherTime } from './lib/domainUtils';
import { Card, CardContent, CardHeader, CardTitle } from './components/ui/card';
import { Button } from './components/ui/button';
import { Badge } from './components/ui/badge';
import { Separator } from './components/ui/separator';
import { Clock, TrendingUp, Globe, ChevronRight, Loader2 } from 'lucide-react';
import DoughnutChart from './components/DoughnutChart';
import { getSiteTags, type SiteTags } from '../background/storage';

const CHART_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#718096'];

const Popup = () => {
  const dateKey = getCurrentDateKey();
  const { data, loading } = useTimeData(dateKey);

  const stats = useMemo(() => {
    const totalTime = calculateTotalTime(data);
    const topDomains = getTopDomains(data, 5);
    const otherTime = getOtherTime(data, 5);

    const chartData = topDomains.map(([domain, time], index) => ({
      name: domain,
      value: time,
      color: CHART_COLORS[index % CHART_COLORS.length],
    }));

    if (otherTime > 0) {
      chartData.push({
        name: 'Other',
        value: otherTime,
        color: CHART_COLORS[5],
      });
    }

    return { totalTime, chartData, topDomains, siteCount: Object.keys(data).length };
  }, [data]);

  const [siteTags, setSiteTags] = useState<SiteTags>({});

  useEffect(() => {
    const loadTags = async () => {
      const tags = await getSiteTags();
      setSiteTags(tags);
    };
    void loadTags();
  }, []);

  const productivePercent = useMemo(() => {
    if (stats.totalTime <= 0) return 0;

    let productive = 0;
    let distracting = 0;
    Object.entries(data).forEach(([domain, seconds]) => {
      const tag = siteTags[domain];
      if (tag === 'productive') {
        productive += seconds;
      } else if (tag === 'distracting') {
        distracting += seconds;
      }
      // Neutral sites don't affect the score
    });

    // Calculate productivity percentage based only on productive + distracting time
    const scorableTime = productive + distracting;
    return scorableTime > 0 ? Math.round((productive / scorableTime) * 100) : 0;
  }, [data, siteTags, stats.totalTime]);

  const openDashboard = () => {
    chrome.runtime.openOptionsPage();
  };

  return (
    <div className="w-[420px] bg-gradient-to-br from-light via-white to-light">
      {/* Header */}
      <div className="bg-white border-b border-border p-6">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
            <Clock className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-xl font-bold text-dark">FocusLog</h1>
        </div>
        <p className="text-xs text-muted">Browser Screen Time</p>
      </div>

      <div className="p-4 space-y-4">
        {loading ? (
          <Card>
            <CardContent className="flex items-center justify-center h-32 pt-6">
              <div className="flex items-center gap-2 text-muted">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Loading your stats...</span>
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Main Stats Card */}
            <Card className="border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-secondary/5">
              <CardContent className="pt-6">
                <div className="text-center space-y-4">
                  <div>
                    <div className="flex items-center justify-center gap-2 mb-2">
                      <TrendingUp className="w-4 h-4 text-primary" />
                      <p className="text-sm font-medium text-muted">Total Time Today</p>
                    </div>
                    <p className="text-5xl font-bold text-primary">
                      {stats.totalTime > 0 ? formatTime(stats.totalTime) : '0s'}
                    </p>
                  </div>

                  <div className="flex items-center justify-center gap-4 pt-2">
                    <div className="flex items-center gap-2">
                      <Globe className="w-4 h-4 text-muted" />
                      <span className="text-sm text-muted font-medium">
                        {stats.siteCount} {stats.siteCount === 1 ? 'site' : 'sites'}
                      </span>
                    </div>
                    {productivePercent > 0 && (
                      <>
                        <Separator orientation="vertical" className="h-4" />
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-green-500"></div>
                          <span className="text-sm font-semibold text-green-600">
                            {productivePercent}% productive
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Chart Card */}
            {stats.chartData.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Time Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <DoughnutChart data={stats.chartData} />
                </CardContent>
              </Card>
            )}

            {/* Top Sites List */}
            {stats.topDomains.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Top Sites</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {stats.topDomains.slice(0, 5).map(([domain, time], index) => (
                      <div key={domain} className="flex items-center justify-between py-2 group">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                            {index + 1}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-dark truncate">{domain}</p>
                          </div>
                        </div>
                        <Badge variant="secondary" className="ml-2 shrink-0">
                          {formatTime(time)}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            <Separator />

            {/* Dashboard Button (use native button to avoid style overrides) */}
            <button
              onClick={openDashboard}
              className="w-full h-11 text-base font-semibold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2"
              style={{ backgroundColor: '#2563EB', color: '#ffffff', borderRadius: 8 }}
            >
              <span>View Full Dashboard</span>
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default Popup;
