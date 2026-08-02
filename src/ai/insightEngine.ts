import type { AIInsight, DatasetRow, KpiSummary } from '../types';
import type { ResolvedColumns } from '../utils/statistics';
import { topEntities, trendSeries } from '../utils/statistics';
import { formatCompactCurrency, formatCompactNumber, formatPercentage, formatMonth } from '../utils/formatters';

let idCounter = 0;
function nextId() {
  idCounter += 1;
  return `insight-${idCounter}`;
}

/**
 * Generates the automatic AI insight feed: usage leaders, top vendor, spend peaks,
 * usage trend, month-over-month change, and rarely-used items — all derived
 * purely from the locally computed statistics (no external calls).
 */
export function generateInsights(rows: DatasetRow[], cols: ResolvedColumns, kpi: KpiSummary): AIInsight[] {
  const insights: AIInsight[] = [];

  // 1. Most used item
  if (cols.itemName) {
    const top = topEntities(rows, cols.itemName, cols.quantity, 1)[0];
    if (top) {
      insights.push({
        id: nextId(),
        category: 'summary',
        title: 'Barang paling banyak digunakan',
        detail: `"${top.name}" adalah barang dengan penggunaan tertinggi, tercatat pada ${formatCompactNumber(top.secondaryValue ?? 0)} transaksi dengan total ${formatCompactNumber(top.value)} unit.`,
        severity: 'info',
        relatedChart: 'topItems',
      });
    }
  }

  // 2. Largest vendor
  if (cols.vendor) {
    const top = topEntities(rows, cols.vendor, cols.cost, 1)[0];
    if (top) {
      insights.push({
        id: nextId(),
        category: 'summary',
        title: 'Vendor terbesar',
        detail: `"${top.name}" merupakan vendor dengan kontribusi biaya tertinggi, sekitar ${formatCompactCurrency(top.value)} dari total pengeluaran.`,
        severity: 'info',
        relatedChart: 'topVendors',
      });
    }
  }

  // 3. Highest spend month
  const trend = trendSeries(rows, cols);
  if (trend.length > 0) {
    const peak = [...trend].sort((a, b) => b.cost - a.cost)[0];
    insights.push({
      id: nextId(),
      category: 'trend',
      title: 'Pengeluaran tertinggi',
      detail: `Bulan ${formatMonth(peak.date)} mencatat pengeluaran tertinggi sepanjang periode data, yaitu ${formatCompactCurrency(peak.cost)}.`,
      severity: 'warning',
      relatedChart: 'cost',
    });
  }

  // 4. Usage trend direction
  if (trend.length >= 2) {
    const first = trend[0].value;
    const last = trend[trend.length - 1].value;
    const change = first > 0 ? ((last - first) / first) * 100 : 0;
    insights.push({
      id: nextId(),
      category: 'trend',
      title: 'Tren penggunaan',
      detail:
        change >= 0
          ? `Penggunaan menunjukkan tren naik sebesar ${formatPercentage(change)} dari ${formatMonth(trend[0].date)} ke ${formatMonth(trend[trend.length - 1].date)}.`
          : `Penggunaan menunjukkan tren turun sebesar ${formatPercentage(Math.abs(change))} dari ${formatMonth(trend[0].date)} ke ${formatMonth(trend[trend.length - 1].date)}.`,
      severity: change >= 0 ? 'info' : 'positive',
      relatedChart: 'trend',
    });
  }

  // 5. Month-over-month change (using KPI delta already computed)
  if (kpi.costDeltaVsPrevPeriod !== null) {
    insights.push({
      id: nextId(),
      category: 'trend',
      title: 'Perubahan dibanding bulan sebelumnya',
      detail: `Total biaya bulan terakhir ${kpi.costDeltaVsPrevPeriod >= 0 ? 'naik' : 'turun'} ${formatPercentage(
        Math.abs(kpi.costDeltaVsPrevPeriod)
      )} dibandingkan bulan sebelumnya.`,
      severity: kpi.costDeltaVsPrevPeriod > 15 ? 'warning' : 'info',
      relatedChart: 'cost',
    });
  }

  // 6. Rarely used items
  if (cols.itemName) {
    const allItems = topEntities(rows, cols.itemName, cols.quantity, 1000);
    const rare = allItems.filter((i) => (i.secondaryValue ?? 0) <= 2).slice(0, 5);
    if (rare.length > 0) {
      insights.push({
        id: nextId(),
        category: 'anomaly',
        title: 'Barang yang jarang digunakan',
        detail: `${rare.length} barang hanya tercatat digunakan 1-2 kali sepanjang periode data, di antaranya: ${rare
          .map((r) => r.name)
          .join(', ')}.`,
        severity: 'info',
        relatedChart: 'topItems',
      });
    }
  }

  return insights;
}
