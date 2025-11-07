import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { TrendingUp, CheckCircle2, MinusCircle, AlertCircle, Flame } from 'lucide-react';
import { formatTime } from '../lib/formatTime';
import { Progress } from './ui/progress';
import type { ProductivityStats } from '../hooks/useProductivityStats';

interface ProductivityCardProps {
  stats: ProductivityStats;
  streak?: number;
}

export const ProductivityCard: React.FC<ProductivityCardProps> = ({ stats, streak }) => {
  const getProductivityMessage = (percentage: number) => {
    if (percentage >= 70) return 'Excellent! Keep up the great work!';
    if (percentage >= 50) return 'Good job! Stay focused!';
    if (percentage >= 30) return 'You can do better!';
    return 'Time to refocus!';
  };

  return (
    <Card className="border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-secondary/5">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            <CardTitle>Productivity Score</CardTitle>
          </div>
          {streak !== undefined && streak > 0 && (
            <div className="flex items-center gap-1 bg-orange-100 text-orange-700 px-3 py-1 rounded-full">
              <Flame className="w-4 h-4" />
              <span className="font-bold text-sm">{streak} Day Streak</span>
            </div>
          )}
        </div>
        <CardDescription>
          {getProductivityMessage(stats.productivePercentage)}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Score Circle */}
        <div className="flex items-center justify-center">
          <div className="relative w-40 h-40">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="80"
                cy="80"
                r="70"
                stroke="currentColor"
                strokeWidth="12"
                fill="none"
                className="text-gray-300"
              />
              <circle
                cx="80"
                cy="80"
                r="70"
                stroke="currentColor"
                strokeWidth="12"
                fill="none"
                strokeDasharray={`${2 * Math.PI * 70}`}
                strokeDashoffset={`${2 * Math.PI * 70 * (1 - stats.productivePercentage / 100)}`}
                className="text-primary transition-all duration-1000"
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="text-5xl font-bold text-primary">{stats.productivePercentage}%</div>
              <div className="text-sm text-muted">Productive</div>
            </div>
          </div>
        </div>

        {/* Breakdown */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-green-500" />
              <span className="text-sm font-medium text-gray-700">Productive</span>
            </div>
            <span className="text-sm font-bold text-green-600">
              {formatTime(stats.productive)}
            </span>
          </div>
          <Progress value={stats.total > 0 ? (stats.productive / stats.total) * 100 : 0} className="h-2 bg-gray-200" indicatorClassName="bg-green-500" />

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MinusCircle className="w-4 h-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">Neutral</span>
            </div>
            <span className="text-sm font-bold text-gray-600">
              {formatTime(stats.neutral)}
            </span>
          </div>
          <Progress value={stats.total > 0 ? (stats.neutral / stats.total) * 100 : 0} className="h-2 bg-gray-200" indicatorClassName="bg-gray-500" />

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-500" />
              <span className="text-sm font-medium text-gray-700">Distracting</span>
            </div>
            <span className="text-sm font-bold text-red-600">
              {formatTime(stats.distracting)}
            </span>
          </div>
          <Progress value={stats.total > 0 ? (stats.distracting / stats.total) * 100 : 0} className="h-2 bg-gray-200" indicatorClassName="bg-red-500" />
        </div>

        {/* Info */}
        <div className="p-3 bg-blue-50 rounded-lg border border-blue-200 space-y-1">
          <p className="text-xs text-blue-800">
            💡 Tip: Click on any site in your list to tag it as Productive, Neutral, or Distracting!
          </p>
          <p className="text-xs text-blue-700 italic">
            Your score is based on productive vs. distracting time. Neutral sites don't affect your score.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
