import type { LucideIcon } from 'lucide-react';
import { TrendingDown, TrendingUp } from 'lucide-react';

export function StatCard({
  label,
  value,
  icon: Icon,
  delta,
  accent = 'vital',
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  delta?: number | null;
  accent?: 'vital' | 'amber' | 'coral';
}) {
  const accentClasses = {
    vital: 'text-vital-500 bg-vital-500/10',
    amber: 'text-signal-amber bg-signal-amber/10',
    coral: 'text-signal-coral bg-signal-coral/10',
  }[accent];

  return (
    <div className="glass-panel rounded-2xl p-4 md:p-5 animate-fade-up">
      <div className="flex items-start justify-between mb-3">
        <span className="section-label">{label}</span>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${accentClasses}`}>
          <Icon size={16} />
        </div>
      </div>
      <p className="stat-value">{value}</p>
      {delta !== null && delta !== undefined && (
        <div className={`mt-2 inline-flex items-center gap-1 text-xs font-medium ${delta >= 0 ? 'text-signal-coral' : 'text-vital-600 dark:text-vital-400'}`}>
          {delta >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
          {Math.abs(delta).toFixed(1)}% vs bulan lalu
        </div>
      )}
    </div>
  );
}
