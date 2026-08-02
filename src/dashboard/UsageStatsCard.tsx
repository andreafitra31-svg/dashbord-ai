import { ChartCard } from './ChartCard';
import type { UsageStat } from '../utils/statistics';

export function UsageStatsCard({ stats }: { stats: UsageStat[] }) {
  return (
    <ChartCard title="Statistik Penggunaan" exportId="chart-usage-stats">
      {stats.length === 0 ? (
        <p className="text-sm text-clinical-400 py-6 text-center">Belum ada statistik tersedia.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {stats.map((s) => (
            <div key={s.label} className="rounded-xl bg-clinical-50 dark:bg-clinical-800/60 p-3">
              <p className="text-[10px] font-mono uppercase tracking-wide text-clinical-500 dark:text-clinical-400 mb-1">{s.label}</p>
              <p className="font-mono font-semibold text-lg">{s.value}</p>
            </div>
          ))}
        </div>
      )}
    </ChartCard>
  );
}
