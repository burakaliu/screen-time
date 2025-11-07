import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { formatTime } from '../lib/formatTime';

interface DoughnutChartProps {
  data: Array<{ name: string; value: number; color: string }>;
}

const DoughnutChart = ({ data }: DoughnutChartProps) => {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted">
        No data to display
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={400}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={90}
          outerRadius={150}
          fill="#8884d8"
          paddingAngle={3}
          dataKey="value"
        >
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip
          formatter={(value: number) => formatTime(value)}
          contentStyle={{
            backgroundColor: '#fff',
            border: '1px solid #CBD5E0',
            borderRadius: '8px',
            padding: '8px',
          }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
};

export default DoughnutChart;
