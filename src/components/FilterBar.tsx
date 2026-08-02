import { X } from 'lucide-react';
import type { DashboardFilters } from '../types';

const LABELS: Record<keyof DashboardFilters, string> = {
  dateRange: 'Periode',
  category: 'Kategori',
  vendor: 'Vendor',
  room: 'Ruangan',
  itemName: 'Barang',
};

export function FilterBar({ filters, onClear, onClearAll }: { filters: DashboardFilters; onClear: (key: keyof DashboardFilters) => void; onClearAll: () => void }) {
  const active = (Object.keys(filters) as (keyof DashboardFilters)[]).filter((k) => {
    const v = filters[k];
    return k !== 'dateRange' && v !== null;
  });

  if (active.length === 0) return null;

  return (
    <div className="flex items-center gap-2 flex-wrap animate-fade-up">
      <span className="text-xs font-mono text-clinical-500 dark:text-clinical-400 uppercase tracking-wide">Filter aktif:</span>
      {active.map((key) => (
        <button
          key={key}
          onClick={() => onClear(key)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-vital-500/10 text-vital-700 dark:text-vital-400 text-xs font-medium hover:bg-vital-500/20 transition-colors"
        >
          {LABELS[key]}: {String(filters[key])}
          <X size={12} />
        </button>
      ))}
      <button onClick={onClearAll} className="text-xs text-clinical-400 hover:text-clinical-600 dark:hover:text-clinical-200 underline">
        Hapus semua
      </button>
    </div>
  );
}
