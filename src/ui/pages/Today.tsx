import { useMemo, useEffect, useState } from 'react';
import { useTimeData } from '../hooks/useTimeData';
import { useProductivityStats } from '../hooks/useProductivityStats';
import { getCurrentDateKey } from '../lib/dateUtils';
import { formatTime } from '../lib/formatTime';
import { calculateTotalTime, getTopDomains, getOtherTime } from '../lib/domainUtils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Clock, Globe, Trophy, Loader2, TrendingUp, Search, Calendar } from 'lucide-react';
import DoughnutChart from '../components/DoughnutChart';
import SiteList from '../components/SiteList';
import { ProductivityCard } from '../components/ProductivityCard';
import { getStreakData, type StreakData } from '../../background/storage';

const CHART_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#718096'];

const Today = () => {
  const dateKey = getCurrentDateKey();
  const { data, loading, error } = useTimeData(dateKey);
  const { stats: productivityStats, loading: productivityLoading } = useProductivityStats(data);
  const [streak, setStreak] = useState<StreakData | null>(null);

  useEffect(() => {
    const loadStreak = async () => {
      const streakData = await getStreakData();
      setStreak(streakData);
    };
    loadStreak();
  }, []);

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

    const colorMap: { [domain: string]: string } = {};
    chartData.forEach((item) => {
      colorMap[item.name] = item.color;
    });

    return {
      totalTime,
      siteCount: Object.keys(data).length,
      topSite: topDomains[0]?.[0] || 'None',
      topSiteTime: topDomains[0]?.[1] || 0,
      chartData,
      colorMap,
    };
  }, [data]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="text-muted">Loading your data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-96">
        <Card className="max-w-md">
          <CardContent className="pt-6">
            <p className="text-red-500 text-center">Error loading data: {error}</p>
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
          <Calendar className="w-9 h-9 text-primary" />
          Today
        </h1>
        <p className="text-muted mt-2 text-lg">Track your browsing habits for {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
      </div>

      {/* Productivity Card */}
      {!productivityLoading && (
        <ProductivityCard stats={productivityStats} streak={streak?.currentStreak} />
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted">Total Time</CardTitle>
            <Clock className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-primary">
              {stats.totalTime > 0 ? formatTime(stats.totalTime) : '0s'}
            </div>
            <p className="text-xs text-muted mt-1">
              {stats.totalTime > 0 ? 'Time spent browsing today' : 'No browsing time tracked yet'}
            </p>
          </CardContent>
        </Card>

        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted">Sites Visited</CardTitle>
            <Globe className="h-4 w-4 text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-dark">{stats.siteCount}</div>
            <p className="text-xs text-muted mt-1">Different domains tracked</p>
          </CardContent>
        </Card>

        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted">Top Site</CardTitle>
            <Trophy className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold text-dark truncate">{stats.topSite}</div>
            <p className="text-xs text-muted mt-1">{formatTime(stats.topSiteTime)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Chart Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            <CardTitle>Time Distribution</CardTitle>
          </div>
          <CardDescription>Visual breakdown of your browsing time by website</CardDescription>
        </CardHeader>
        <CardContent>
          {stats.chartData.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Chart on the left */}
              <div className="flex justify-center items-center">
                <div className="w-full max-w-sm">
                  <DoughnutChart data={stats.chartData} />
                </div>
              </div>

              {/* Custom Legend on the right */}
              <div className="space-y-3">
                <h3 className="font-semibold text-dark text-sm mb-4">Top Websites</h3>
                {stats.chartData.map((item, index) => (
                  <div key={item.name} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <div
                          className="w-4 h-4 rounded-full flex-shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-muted font-medium text-xs w-4">{index + 1}</span>
                      </div>
                      <span className="font-medium text-dark truncate">{item.name}</span>
                    </div>
                    <div className="flex flex-col items-end ml-4 flex-shrink-0">
                      <span className="font-bold text-primary">{formatTime(item.value)}</span>
                      <span className="text-xs text-muted">
                        {((item.value / stats.totalTime) * 100).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-muted">
              <p>No data to display yet. Start browsing to see your stats!</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Sites List */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Search className="w-5 h-5 text-primary" />
            <CardTitle>All Sites</CardTitle>
          </div>
          <CardDescription>Complete list of tracked websites with search</CardDescription>
        </CardHeader>
        <CardContent>
          <SiteList data={data} showSearch={true} colorMap={stats.colorMap} />
        </CardContent>
      </Card>
    </div>
  );
};

export default Today;
