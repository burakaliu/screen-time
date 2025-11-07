import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { formatTime } from '../lib/formatTime';

interface BarChartProps {
  data: Array<{ date: string; time: number }>;
}

const BarChart = ({ data }: BarChartProps) => {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted">
        No data to display
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <RechartsBarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E0" />
        <XAxis
          dataKey="date"
          tick={{ fill: '#718096', fontSize: 12 }}
          axisLine={{ stroke: '#CBD5E0' }}
        />
        <YAxis
          tickFormatter={(value) => formatTime(value)}
          tick={{ fill: '#718096', fontSize: 12 }}
          axisLine={{ stroke: '#CBD5E0' }}
        />
        <Tooltip
          formatter={(value: number) => formatTime(value)}
          contentStyle={{
            backgroundColor: '#fff',
            border: '1px solid #CBD5E0',
            borderRadius: '8px',
            padding: '8px',
          }}
          labelStyle={{ color: '#1A202C', fontWeight: 600 }}
        />
        <Bar dataKey="time" fill="#3B82F6" radius={[8, 8, 0, 0]} />
      </RechartsBarChart>
    </ResponsiveContainer>
  );
};

export default BarChart;
