import type {
  ColumnProfile,
  DatasetRow,
  KpiSummary,
  TopEntity,
  TrendPoint,
  DistributionSlice,
  DashboardFilters,
} from '../types';
import { findColumnByType } from './dataRecognition';
import { monthKey } from './formatters';

export interface ResolvedColumns {
  date?: ColumnProfile;
  cost?: ColumnProfile;
  quantity?: ColumnProfile;
  itemName?: ColumnProfile;
  vendor?: ColumnProfile;
  category?: ColumnProfile;
  room?: ColumnProfile;
  operator?: ColumnProfile;
  location?: ColumnProfile;
}

export function resolveColumns(columns: ColumnProfile[]): ResolvedColumns {
  return {
    date: findColumnByType(columns, 'date'),
    cost: findColumnByType(columns, 'currency'),
    quantity: findColumnByType(columns, 'quantity'),
    itemName: findColumnByType(columns, 'item_name'),
    vendor: findColumnByType(columns, 'vendor'),
    category: findColumnByType(columns, 'category'),
    room: findColumnByType(columns, 'room'),
    operator: findColumnByType(columns, 'operator'),
    location: findColumnByType(columns, 'location'),
  };
}

export function applyFilters(rows: DatasetRow[], cols: ResolvedColumns, filters: DashboardFilters): DatasetRow[] {
  return rows.filter((row) => {
    if (filters.dateRange[0] && cols.date) {
      const d = row[cols.date.key] as Date | null;
      if (!d || d < filters.dateRange[0]) return false;
    }
    if (filters.dateRange[1] && cols.date) {
      const d = row[cols.date.key] as Date | null;
      if (!d || d > filters.dateRange[1]) return false;
    }
    if (filters.category && cols.category && String(row[cols.category.key]) !== filters.category) return false;
    if (filters.vendor && cols.vendor && String(row[cols.vendor.key]) !== filters.vendor) return false;
    if (filters.room && cols.room && String(row[cols.room.key]) !== filters.room) return false;
    if (filters.itemName && cols.itemName && String(row[cols.itemName.key]) !== filters.itemName) return false;
    return true;
  });
}

export function computeKpi(rows: DatasetRow[], cols: ResolvedColumns, allRows: DatasetRow[]): KpiSummary {
  const totalTransactions = rows.length;
  const totalCost = cols.cost ? sum(rows.map((r) => Number(r[cols.cost!.key]) || 0)) : 0;
  const totalItems = cols.quantity
    ? sum(rows.map((r) => Number(r[cols.quantity!.key]) || 0))
    : cols.itemName
    ? new Set(rows.map((r) => r[cols.itemName!.key])).size
    : rows.length;
  const totalVendors = cols.vendor ? new Set(rows.map((r) => r[cols.vendor!.key]).filter(Boolean)).size : 0;

  let periodStart: Date | null = null;
  let periodEnd: Date | null = null;
  if (cols.date) {
    const dates = rows.map((r) => r[cols.date!.key] as Date | null).filter((d): d is Date => !!d && !isNaN(d.getTime()));
    if (dates.length) {
      periodStart = new Date(Math.min(...dates.map((d) => d.getTime())));
      periodEnd = new Date(Math.max(...dates.map((d) => d.getTime())));
    }
  }

  // Compare to previous equivalent period (by month) using the full unfiltered dataset
  let costDeltaVsPrevPeriod: number | null = null;
  if (cols.date && cols.cost && periodEnd) {
    const currentMonthKey = monthKey(periodEnd);
    const prevMonthDate = new Date(periodEnd.getFullYear(), periodEnd.getMonth() - 1, 1);
    const prevMonthKey = monthKey(prevMonthDate);
    const currentTotal = sum(
      allRows
        .filter((r) => {
          const d = r[cols.date!.key] as Date | null;
          return d && monthKey(d) === currentMonthKey;
        })
        .map((r) => Number(r[cols.cost!.key]) || 0)
    );
    const prevTotal = sum(
      allRows
        .filter((r) => {
          const d = r[cols.date!.key] as Date | null;
          return d && monthKey(d) === prevMonthKey;
        })
        .map((r) => Number(r[cols.cost!.key]) || 0)
    );
    if (prevTotal > 0) costDeltaVsPrevPeriod = ((currentTotal - prevTotal) / prevTotal) * 100;
  }

  return { totalTransactions, totalCost, totalItems, totalVendors, periodStart, periodEnd, costDeltaVsPrevPeriod };
}

function sum(arr: number[]): number {
  return arr.reduce((a, b) => a + b, 0);
}

export function topEntities(
  rows: DatasetRow[],
  keyCol: ColumnProfile | undefined,
  valueCol: ColumnProfile | undefined,
  limit = 10
): TopEntity[] {
  if (!keyCol) return [];
  const map = new Map<string, { value: number; count: number }>();
  rows.forEach((row) => {
    const name = String(row[keyCol.key] ?? 'Tidak diketahui').trim();
    if (!name) return;
    const val = valueCol ? Number(row[valueCol.key]) || 0 : 1;
    const cur = map.get(name) ?? { value: 0, count: 0 };
    cur.value += val;
    cur.count += 1;
    map.set(name, cur);
  });
  return Array.from(map.entries())
    .map(([name, { value, count }]) => ({ name, value, secondaryValue: count }))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
}

export function trendSeries(rows: DatasetRow[], cols: ResolvedColumns): TrendPoint[] {
  if (!cols.date) return [];
  const map = new Map<string, { date: Date; value: number; cost: number }>();
  rows.forEach((row) => {
    const d = row[cols.date!.key] as Date | null;
    if (!d || isNaN(d.getTime())) return;
    const key = monthKey(d);
    const bucketDate = new Date(d.getFullYear(), d.getMonth(), 1);
    const cur = map.get(key) ?? { date: bucketDate, value: 0, cost: 0 };
    cur.value += cols.quantity ? Number(row[cols.quantity.key]) || 0 : 1;
    cur.cost += cols.cost ? Number(row[cols.cost.key]) || 0 : 0;
    map.set(key, cur);
  });
  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([key, v]) => ({ label: key, date: v.date, value: v.value, cost: v.cost }));
}

export function distribution(rows: DatasetRow[], col: ColumnProfile | undefined, limit = 8): DistributionSlice[] {
  if (!col) return [];
  const map = new Map<string, number>();
  rows.forEach((row) => {
    const name = String(row[col.key] ?? 'Lainnya').trim() || 'Lainnya';
    map.set(name, (map.get(name) ?? 0) + 1);
  });
  const total = rows.length || 1;
  const sorted = Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, limit);
  const rest = sorted.slice(limit);
  const result: DistributionSlice[] = top.map(([name, value]) => ({ name, value, percentage: (value / total) * 100 }));
  if (rest.length > 0) {
    const restValue = rest.reduce((a, [, v]) => a + v, 0);
    result.push({ name: 'Lainnya', value: restValue, percentage: (restValue / total) * 100 });
  }
  return result;
}

export interface UsageStat {
  label: string;
  value: string;
}

export function usageStatistics(rows: DatasetRow[], cols: ResolvedColumns): UsageStat[] {
  const stats: UsageStat[] = [];
  stats.push({ label: 'Rata-rata transaksi/hari', value: averagePerDay(rows, cols).toFixed(1) });
  if (cols.cost) {
    const costs = rows.map((r) => Number(r[cols.cost!.key]) || 0);
    stats.push({ label: 'Rata-rata biaya/transaksi', value: (sum(costs) / (rows.length || 1)).toFixed(0) });
  }
  if (cols.itemName) {
    stats.push({ label: 'Jumlah jenis barang unik', value: String(new Set(rows.map((r) => r[cols.itemName!.key])).size) });
  }
  if (cols.room) {
    stats.push({ label: 'Jumlah ruangan aktif', value: String(new Set(rows.map((r) => r[cols.room!.key])).size) });
  }
  return stats;
}

function averagePerDay(rows: DatasetRow[], cols: ResolvedColumns): number {
  if (!cols.date) return rows.length;
  const dates = rows.map((r) => r[cols.date!.key] as Date | null).filter((d): d is Date => !!d);
  if (dates.length === 0) return rows.length;
  const days = new Set(dates.map((d) => d.toDateString())).size || 1;
  return rows.length / days;
}
