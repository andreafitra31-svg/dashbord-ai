import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { TrendPoint } from '../types';
import { ChartCard } from './ChartCard';
import { formatCompactCurrency, formatMonth } from '../utils/formatters';

export function CostChart({ data }: { data: TrendPoint[] }) {
  const chartData = data.map((d) => ({ label: formatMonth(d.date), cost: d.cost }));
  return (
    <ChartCard title="Grafik Biaya" subtitle="Total biaya per bulan" exportId="chart-cost">
      {chartData.length === 0 ? (
        <p className="text-sm text-clinical-400 py-10 text-center">Tidak ada data biaya per bulan.</p>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={chartData} margin={{ left: -12, right: 12, top: 8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-clinical-200 dark:text-clinical-700" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="currentColor" className="text-clinical-400" />
            <YAxis tickFormatter={formatCompactCurrency} tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono' }} stroke="currentColor" className="text-clinical-400" />
            <Tooltip
              formatter={(v: any) => formatCompactCurrency(Number(v))}
              contentStyle={{ background: '#0C1D26', border: 'none', borderRadius: 10, fontSize: 12, color: '#F7F9F9' }}
            />
            <Bar dataKey="cost" radius={[6, 6, 0, 0]} fill="#F0A93E" />
          </BarChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}
