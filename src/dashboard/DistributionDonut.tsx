import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { DistributionSlice } from '../types';
import { ChartCard } from './ChartCard';
import { formatCompactNumber, formatPercentage } from '../utils/formatters';

const COLORS = ['#2BD9B9', '#F0A93E', '#E85C7B', '#245166', '#5EE6C9', '#F0704A', '#17B79B', '#2F6B84', '#1A3D4D'];

export function DistributionDonut({
  title,
  subtitle,
  data,
  exportId,
  activeSlice,
  onSelect,
}: {
  title: string;
  subtitle?: string;
  data: DistributionSlice[];
  exportId: string;
  activeSlice: string | null;
  onSelect: (name: string) => void;
}) {
  return (
    <ChartCard title={title} subtitle={subtitle} exportId={exportId}>
      {data.length === 0 ? (
        <p className="text-sm text-clinical-400 py-10 text-center">Tidak ada data kategori.</p>
      ) : (
        <div className="flex items-center gap-4">
          <ResponsiveContainer width="55%" height={220}>
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={2}
                cursor="pointer"
                onClick={(d: any) => onSelect(d.name)}
              >
                {data.map((entry, i) => (
                  <Cell key={entry.name} fill={COLORS[i % COLORS.length]} opacity={activeSlice && activeSlice !== entry.name ? 0.3 : 1} />
                ))}
              </Pie>
              <Tooltip
                formatter={(v: any) => formatCompactNumber(Number(v))}
                contentStyle={{ background: '#0C1D26', border: 'none', borderRadius: 10, fontSize: 12, color: '#F7F9F9' }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex-1 space-y-1.5 max-h-[220px] overflow-y-auto scrollbar-thin pr-1">
            {data.map((d, i) => (
              <button
                key={d.name}
                onClick={() => onSelect(d.name)}
                className={`w-full flex items-center gap-2 text-left px-2 py-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-colors ${
                  activeSlice === d.name ? 'bg-vital-500/10' : ''
                }`}
              >
                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                <span className="text-xs truncate flex-1">{d.name}</span>
                <span className="text-[11px] font-mono text-clinical-500">{formatPercentage(d.percentage)}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </ChartCard>
  );
}
