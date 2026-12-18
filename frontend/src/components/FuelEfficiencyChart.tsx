import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { AnalyticsSummary } from '../types/backend';

const FUEL_DATA = [
  { driver: 'Rohan', actual: 8.4, goal: 8.2 },
  { driver: 'Ananya', actual: 9.1, goal: 8.2 },
  { driver: 'Kavya', actual: 7.8, goal: 8.2 },
  { driver: 'Dev', actual: 8.7, goal: 8.2 },
];

interface FuelEfficiencyChartProps {
  dailyFuelSeries?: AnalyticsSummary['dailyFuelSeries'];
}

export default function FuelEfficiencyChart({ dailyFuelSeries }: FuelEfficiencyChartProps) {
  const data = dailyFuelSeries
    ? dailyFuelSeries.map((point) => ({
        driver: point.date.slice(5),
        actual: point.optimizedFuelL,
        goal: point.unoptimizedFuelL,
      }))
    : FUEL_DATA;

  return (
    <div className="fuel-chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 12, right: 4, left: -18, bottom: 0 }} barGap={5}>
          <CartesianGrid vertical={false} stroke="#eee8dd" strokeDasharray="3 5" />
          <XAxis
            dataKey="driver"
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#8b867b', fontSize: 11, fontFamily: 'Inter, sans-serif' }}
            dy={8}
          />
          <YAxis
            domain={[0, 'auto']}
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#aaa396', fontSize: 10, fontFamily: 'Inter, sans-serif' }}
            tickFormatter={(value: number) => `${value}L`}
          />
          <Tooltip
            cursor={{ fill: '#f5f0e7' }}
            contentStyle={{
              border: '1px solid #e8e1d5',
              borderRadius: '12px',
              background: '#fffdf9',
              color: '#064e3b',
              fontSize: '12px',
            }}
            formatter={(value, name) => [
              `${value ?? 0} L`,
              name === 'actual' ? 'Optimized fuel' : 'Unoptimized fuel',
            ]}
          />
          <Bar dataKey="actual" fill="#08785a" radius={[5, 5, 0, 0]} maxBarSize={22} />
          <Bar dataKey="goal" fill="#f3c878" radius={[5, 5, 0, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
