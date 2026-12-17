import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const FUEL_DATA = [
  { driver: 'Rohan', actual: 8.4, goal: 8.2 },
  { driver: 'Ananya', actual: 9.1, goal: 8.2 },
  { driver: 'Kavya', actual: 7.8, goal: 8.2 },
  { driver: 'Dev', actual: 8.7, goal: 8.2 },
];

export default function FuelEfficiencyChart() {
  return (
    <div className="fuel-chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={FUEL_DATA} margin={{ top: 12, right: 4, left: -18, bottom: 0 }} barGap={5}>
          <CartesianGrid vertical={false} stroke="#eee8dd" strokeDasharray="3 5" />
          <XAxis
            dataKey="driver"
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#8b867b', fontSize: 11, fontFamily: 'Inter, sans-serif' }}
            dy={8}
          />
          <YAxis
            domain={[0, 12]}
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#aaa396', fontSize: 10, fontFamily: 'Inter, sans-serif' }}
            tickFormatter={(value: number) => `${value}`}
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
              `${value ?? 0} km/L`,
              name === 'actual' ? 'This week' : 'Fleet goal',
            ]}
          />
          <Bar dataKey="actual" fill="#08785a" radius={[5, 5, 0, 0]} maxBarSize={22} />
          <Bar dataKey="goal" fill="#f3c878" radius={[5, 5, 0, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
