import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { TrendPoint } from '../types';
import { ChartCard } from './ChartCard';
import { formatCompactNumber, formatMonth } from '../utils/formatters';

export function TrendChart({ data }: { data: TrendPoint[] }) {
  const chartData = data.map((d) => ({ label: formatMonth(d.date), value: d.value }));
  return (
    <ChartCard title="Tren Penggunaan" subtitle="Volume transaksi per bulan" exportId="chart-trend">
      {chartData.length === 0 ? (
        <p className="text-sm text-clinical-400 py-10 text-center">Tidak ada data tanggal untuk membentuk tren.</p>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={chartData} margin={{ left: -12, right: 12, top: 8, bottom: 0 }}>
            <defs>
              <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2BD9B9" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#2BD9B9" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-clinical-200 dark:text-clinical-700" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="currentColor" className="text-clinical-400" />
            <YAxis tickFormatter={formatCompactNumber} tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono' }} stroke="currentColor" className="text-clinical-400" />
            <Tooltip
              formatter={(v: any) => formatCompactNumber(Number(v))}
              contentStyle={{ background: '#0C1D26', border: 'none', borderRadius: 10, fontSize: 12, color: '#F7F9F9' }}
            />
            <Area type="monotone" dataKey="value" stroke="#17B79B" strokeWidth={2.5} fill="url(#trendGradient)" />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}
