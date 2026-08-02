import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { TopEntity } from '../types';
import { ChartCard } from './ChartCard';
import { formatCompactNumber } from '../utils/formatters';

const COLORS = ['#2BD9B9', '#17B79B', '#5EE6C9', '#245166', '#2F6B84', '#F0A93E', '#F0704A', '#E85C7B', '#1A3D4D', '#0C1D26'];

export function TopItemsChart({
  data,
  activeItem,
  onSelect,
}: {
  data: TopEntity[];
  activeItem: string | null;
  onSelect: (name: string) => void;
}) {
  return (
    <ChartCard title="Top 10 Barang" subtitle="Klik batang untuk memfilter dashboard" exportId="chart-top-items">
      {data.length === 0 ? (
        <p className="text-sm text-clinical-400 py-10 text-center">Tidak ada data barang.</p>
      ) : (
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16, top: 4, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-clinical-200 dark:text-clinical-700" horizontal={false} />
            <XAxis type="number" tickFormatter={formatCompactNumber} tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono' }} stroke="currentColor" className="text-clinical-400" />
            <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11 }} stroke="currentColor" className="text-clinical-500" />
            <Tooltip
              formatter={(v: any) => formatCompactNumber(Number(v))}
              contentStyle={{ background: '#0C1D26', border: 'none', borderRadius: 10, fontSize: 12, color: '#F7F9F9' }}
            />
            <Bar dataKey="value" radius={[0, 6, 6, 0]} cursor="pointer" onClick={(d: any) => onSelect(d.name)}>
              {data.map((entry, i) => (
                <Cell key={entry.name} fill={COLORS[i % COLORS.length]} opacity={activeItem && activeItem !== entry.name ? 0.35 : 1} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}
