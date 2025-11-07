import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Flame, TrendingUp, Clock } from 'lucide-react';
import { useTimeData } from './ui/hooks/useTimeData';
import { getStreakData, getSiteTags, type StreakData, type SiteTags } from './background/storage';
import './index.css';

const NewTabPage: React.FC = () => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [streak, setStreak] = useState<StreakData | null>(null);
  const [siteTags, setSiteTags] = useState<SiteTags>({});
  const today = new Date();
  const dateKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const { data } = useTimeData(dateKey);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const loadData = async () => {
      const streakData = await getStreakData();
      const tags = await getSiteTags();
      setStreak(streakData);
      setSiteTags(tags);
    };
    loadData();
  }, []);

  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const calculateProductiveTime = () => {
    let productive = 0;
    let distracting = 0;
    let neutral = 0;

    Object.entries(data).forEach(([domain, seconds]) => {
      const tag = siteTags[domain];
      if (tag === 'productive') {
        productive += seconds;
      } else if (tag === 'distracting') {
        distracting += seconds;
      } else {
        neutral += seconds;
      }
    });

    return { productive, distracting, neutral, total: productive + distracting + neutral };
  };

  const { productive, distracting, neutral, total } = calculateProductiveTime();
  // Calculate productivity percentage based only on productive + distracting time
  // Neutral sites don't impact the score
  const scorableTime = productive + distracting;
  const productivePercentage = scorableTime > 0 ? Math.round((productive / scorableTime) * 100) : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-light via-white to-light flex flex-col items-center justify-center p-8">
      <div className="max-w-4xl w-full space-y-8">
        {/* Time Display */}
        <div className="text-center">
          <h1 className="text-8xl font-bold mb-2 text-dark">
            {currentTime.toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </h1>
          <p className="text-2xl text-muted">
            {currentTime.toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </p>
        </div>

        {/* Today's Focus */}
        <div className="bg-white rounded-2xl p-8 shadow-lg border border-border">
          <h2 className="text-3xl font-bold mb-6 flex items-center gap-2 text-dark">
            <TrendingUp className="w-8 h-8 text-primary" />
            Today's Focus
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Productive Time */}
            <div className="bg-green-50 rounded-xl p-6 border border-green-200">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <p className="text-sm text-gray-700 font-medium">Productive</p>
              </div>
              <p className="text-4xl font-bold text-green-600">{formatTime(productive)}</p>
            </div>

            {/* Distracting Time */}
            <div className="bg-red-50 rounded-xl p-6 border border-red-200">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                <p className="text-sm text-gray-700 font-medium">Distracting</p>
              </div>
              <p className="text-4xl font-bold text-red-600">{formatTime(distracting)}</p>
            </div>

            {/* Productivity Score */}
            <div className="bg-blue-50 rounded-xl p-6 border border-blue-200">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="w-4 h-4 text-primary" />
                <p className="text-sm text-gray-700 font-medium">Score</p>
              </div>
              <p className="text-4xl font-bold text-primary">{productivePercentage}%</p>
            </div>
          </div>

          {/* Streak */}
          {streak && streak.currentStreak > 0 && (
            <div className="mt-6 bg-orange-50 rounded-xl p-6 border border-orange-200">
              <div className="flex items-center gap-3">
                <Flame className="w-8 h-8 text-orange-500" />
                <div>
                  <p className="text-2xl font-bold text-orange-700">{streak.currentStreak} Day Streak!</p>
                  <p className="text-sm text-gray-600">
                    Keep going! Best: {streak.longestStreak} days
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="flex gap-4 justify-center">
          <button
            onClick={() => chrome.runtime.openOptionsPage()}
            className="px-6 py-3 bg-primary text-white rounded-lg font-semibold hover:bg-primary/90 transition-all shadow-md"
          >
            View Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(<NewTabPage />);
}
