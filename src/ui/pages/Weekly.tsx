import { useMemo } from 'react';
import { useMultipleDaysData } from '../hooks/useTimeData';
import { getLastNDaysKeys, formatDateForDisplay } from '../lib/dateUtils';
import { formatTime } from '../lib/formatTime';
import { calculateTotalTime, sortDomainsByTime } from '../lib/domainUtils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { BarChart3, Calendar, Clock, Trophy, Loader2, TrendingUp } from 'lucide-react';
import BarChart from '../components/BarChart';

const Weekly = () => {
  const dateKeys = useMemo(() => getLastNDaysKeys(7), []);
  const { data, loading, error } = useMultipleDaysData(dateKeys);

  const stats = useMemo(() => {
    let weekTotal = 0;
    const dailyTotals: Array<{ date: string; time: number }> = [];
    const domainTotals: { [domain: string]: number } = {};

    dateKeys.forEach((dateKey) => {
      const dayData = data[dateKey] || {};
      const dayTotal = calculateTotalTime(dayData);
      weekTotal += dayTotal;

      dailyTotals.push({
        date: formatDateForDisplay(dateKey).split(',')[0],
        time: dayTotal,
      });

      Object.entries(dayData).forEach(([domain, time]) => {
        domainTotals[domain] = (domainTotals[domain] || 0) + time;
      });
    });

    const sortedDomains = sortDomainsByTime(domainTotals);
    const topDomain = sortedDomains[0]?.[0] || 'None';
    const topDomainTime = sortedDomains[0]?.[1] || 0;
    const avgDaily = weekTotal / 7;

    return {
      weekTotal,
      avgDaily,
      topDomain,
      topDomainTime,
      dailyTotals,
      domainTotals: sortedDomains,
    };
  }, [data, dateKeys]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="text-muted">Loading weekly data...</p>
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
          Weekly
        </h1>
        <p className="text-muted mt-2 text-lg">Your browsing patterns over the past 7 days</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted">Total Time</CardTitle>
            <Clock className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-primary">
              {stats.weekTotal > 0 ? formatTime(stats.weekTotal) : '0s'}
            </div>
            <p className="text-xs text-muted mt-1">
              {stats.weekTotal > 0 ? 'Past 7 days combined' : 'No browsing time tracked yet'}
            </p>
          </CardContent>
        </Card>

        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted">Daily Average</CardTitle>
            <TrendingUp className="h-4 w-4 text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-dark">{formatTime(Math.round(stats.avgDaily))}</div>
            <p className="text-xs text-muted mt-1">Average per day</p>
          </CardContent>
        </Card>

        <Card className="border-2 hover:border-primary/50 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted">Top Site</CardTitle>
            <Trophy className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold text-dark truncate">{stats.topDomain}</div>
            <p className="text-xs text-muted mt-1">{formatTime(stats.topDomainTime)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Chart Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-primary" />
            <CardTitle>Daily Breakdown</CardTitle>
          </div>
          <CardDescription>Your browsing time for each day of the week</CardDescription>
        </CardHeader>
        <CardContent>
          <BarChart data={stats.dailyTotals} />
        </CardContent>
      </Card>

      {/* Top Sites */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-primary" />
            <CardTitle>Top Sites This Week</CardTitle>
          </div>
          <CardDescription>Most visited websites over the past 7 days</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {stats.domainTotals.length === 0 ? (
              <div className="text-center py-8 text-muted">No data yet. Start browsing to see your stats!</div>
            ) : (
              stats.domainTotals.slice(0, 10).map(([domain, time], index) => (
                <div
                  key={domain}
                  className="flex items-center justify-between p-4 bg-gradient-to-r from-white to-gray-50 border border-border rounded-lg hover:border-primary/50 transition-all group"
                >
                  <div className="flex items-center gap-4">
                    <div className={`flex items-center justify-center w-8 h-8 rounded-full font-bold text-sm ${
                      index === 0 ? 'bg-yellow-100 text-yellow-700' :
                      index === 1 ? 'bg-gray-100 text-gray-700' :
                      index === 2 ? 'bg-orange-100 text-orange-700' :
                      'bg-primary/10 text-primary'
                    }`}>
                      {index + 1}
                    </div>
                    <span className="font-semibold text-dark text-lg">{domain}</span>
                  </div>
                  <Badge variant="secondary" className="text-base px-4 py-1">
                    {formatTime(time)}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Weekly;
