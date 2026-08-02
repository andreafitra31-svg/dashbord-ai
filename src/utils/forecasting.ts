import type { DatasetRow, ForecastResult, ForecastPoint } from '../types';
import type { ResolvedColumns } from './statistics';
import { trendSeries, topEntities } from './statistics';
import { formatMonth } from './formatters';

/** Simple linear regression y = a + bx, returns predicted next value. */
function linearForecastNext(values: number[]): number {
  const n = values.length;
  if (n === 0) return 0;
  if (n === 1) return values[0];
  const xs = values.map((_, i) => i);
  const xMean = xs.reduce((a, b) => a + b, 0) / n;
  const yMean = values.reduce((a, b) => a + b, 0) / n;
  const num = xs.reduce((acc, x, i) => acc + (x - xMean) * (values[i] - yMean), 0);
  const den = xs.reduce((acc, x) => acc + (x - xMean) ** 2, 0);
  const b = den === 0 ? 0 : num / den;
  const a = yMean - b * xMean;
  const predicted = a + b * n;
  return Math.max(0, predicted);
}

export function runForecast(rows: DatasetRow[], cols: ResolvedColumns): ForecastResult {
  const trend = trendSeries(rows, cols);
  const usageValues = trend.map((t) => t.value);
  const costValues = trend.map((t) => t.cost);

  const nextUsage = linearForecastNext(usageValues);
  const nextCost = linearForecastNext(costValues);

  const usageForecast: ForecastPoint[] = trend.map((t) => ({ label: formatMonth(t.date), actual: t.value }));
  const costForecast: ForecastPoint[] = trend.map((t) => ({ label: formatMonth(t.date), actual: t.cost }));

  if (trend.length > 0) {
    const lastDate = trend[trend.length - 1].date;
    const nextDate = new Date(lastDate.getFullYear(), lastDate.getMonth() + 1, 1);
    const nextLabel = formatMonth(nextDate) + ' (prediksi)';
    usageForecast.push({ label: nextLabel, forecast: Math.round(nextUsage) });
    costForecast.push({ label: nextLabel, forecast: Math.round(nextCost) });
  }

  // Items likely to run out: items whose recent monthly usage trend is rising
  // fastest, ranked as a simple depletion-risk proxy (no real stock-on-hand data available).
  const itemsLikelyToRunOut: { name: string; estDaysLeft: number }[] = [];
  if (cols.itemName) {
    const top = topEntities(rows, cols.itemName, cols.quantity, 15);
    const avgDaily = top.map((item) => ({ name: item.name, daily: item.value / Math.max(1, trend.length * 30) }));
    avgDaily
      .filter((i) => i.daily > 0)
      .sort((a, b) => b.daily - a.daily)
      .slice(0, 5)
      .forEach((i) => {
        // Heuristic: assume current buffer ~ 30 days average supply, scaled by usage intensity
        const estDaysLeft = Math.max(3, Math.round(30 / (1 + i.daily / 10)));
        itemsLikelyToRunOut.push({ name: i.name, estDaysLeft });
      });
  }

  const trendDirection = nextUsage > (usageValues[usageValues.length - 1] ?? 0) ? 'naik' : 'turun atau stabil';
  const narrative =
    trend.length >= 2
      ? `Berdasarkan tren ${trend.length} bulan terakhir, penggunaan diproyeksikan ${trendDirection} bulan depan menjadi sekitar ${Math.round(
          nextUsage
        )} unit dengan estimasi biaya. Proyeksi ini bersifat indikatif menggunakan regresi linear sederhana atas data historis.`
      : 'Data historis belum cukup (minimal 2 bulan) untuk membuat proyeksi tren yang andal.';

  return { usageForecast, costForecast, itemsLikelyToRunOut, narrative };
}
