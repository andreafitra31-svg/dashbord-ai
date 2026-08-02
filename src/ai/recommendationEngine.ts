import type { DatasetRow, AIInsight } from '../types';
import type { ResolvedColumns } from '../utils/statistics';
import { topEntities } from '../utils/statistics';
import { runForecast } from '../utils/forecasting';
import { formatCompactCurrency } from '../utils/formatters';

let idCounter = 0;
function nextId() {
  idCounter += 1;
  return `rec-${idCounter}`;
}

export function generateRecommendations(rows: DatasetRow[], cols: ResolvedColumns): AIInsight[] {
  const recs: AIInsight[] = [];
  const forecast = runForecast(rows, cols);

  // Items to reorder soon (from forecast depletion heuristic)
  forecast.itemsLikelyToRunOut.forEach((item) => {
    if (item.estDaysLeft <= 14) {
      recs.push({
        id: nextId(),
        category: 'recommendation',
        title: `Segera order: ${item.name}`,
        detail: `Berdasarkan tren pemakaian, stok "${item.name}" diperkirakan cukup untuk ~${item.estDaysLeft} hari lagi. Pertimbangkan untuk melakukan pemesanan ulang.`,
        severity: item.estDaysLeft <= 7 ? 'critical' : 'warning',
        relatedChart: 'topItems',
      });
    }
  });

  // Most efficient vendor: lowest average cost per transaction among top vendors
  if (cols.vendor && cols.cost) {
    const vendors = topEntities(rows, cols.vendor, cols.cost, 20).filter((v) => (v.secondaryValue ?? 0) >= 3);
    if (vendors.length > 0) {
      const withAvg = vendors.map((v) => ({ ...v, avg: v.value / (v.secondaryValue || 1) }));
      const mostEfficient = [...withAvg].sort((a, b) => a.avg - b.avg)[0];
      recs.push({
        id: nextId(),
        category: 'recommendation',
        title: 'Vendor paling efisien',
        detail: `"${mostEfficient.name}" memiliki rata-rata biaya per transaksi terendah (${formatCompactCurrency(mostEfficient.avg)}) di antara vendor dengan volume transaksi signifikan.`,
        severity: 'positive',
        relatedChart: 'topVendors',
      });
    }
  }

  // Forecast narrative as a recommendation card
  recs.push({
    id: nextId(),
    category: 'forecast',
    title: 'Prediksi bulan depan',
    detail: forecast.narrative,
    severity: 'info',
    relatedChart: 'trend',
  });

  return recs;
}
