import { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Boxes,
  Building2,
  Package,
  Receipt,
  TrendingUp,
} from 'lucide-react';
import type { ChartRef, ParsedDataset } from '../types';
import { useDashboardData } from '../hooks/useDashboardData';
import { StatCard } from '../components/StatCard';
import { FilterBar } from '../components/FilterBar';
import { ExportMenu, type ExportFormat } from '../components/ExportMenu';
import { CopilotPanel } from '../components/CopilotPanel';
import { TopItemsChart } from '../dashboard/TopItemsChart';
import { TopVendorsChart } from '../dashboard/TopVendorsChart';
import { TrendChart } from '../dashboard/TrendChart';
import { CostChart } from '../dashboard/CostChart';
import { DistributionDonut } from '../dashboard/DistributionDonut';
import { UsageStatsCard } from '../dashboard/UsageStatsCard';
import { InsightPanel } from '../dashboard/InsightPanel';
import { formatCompactCurrency, formatCompactNumber, formatNumber } from '../utils/formatters';
import { exportElementAsImage } from '../export/imageExport';
import { exportDashboardAsPDF } from '../export/pdfExport';
import { exportDashboardAsExcel } from '../export/excelExport';
import { exportDashboardAsPPTX } from '../export/pptxExport';

const CHART_ID_MAP: Record<ChartRef, string> = {
  topItems: 'chart-top-items',
  topVendors: 'chart-top-vendors',
  trend: 'chart-trend',
  cost: 'chart-cost',
  category: 'chart-category',
  room: 'chart-room',
  usageStats: 'chart-usage-stats',
};

export function DashboardPage({ dataset, onBack, isDark }: { dataset: ParsedDataset; onBack: () => void; isDark: boolean }) {
  const { cols, filteredRows, filters, setChartFilter, resetFilters, kpi, charts, insights, recommendations, forecast } =
    useDashboardData(dataset);
  const [exporting, setExporting] = useState<ExportFormat | null>(null);
  const dashboardRef = useRef<HTMLDivElement>(null);

  function scrollToChart(ref: ChartRef) {
    const el = document.getElementById(CHART_ID_MAP[ref]);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el?.classList.add('ring-2', 'ring-vital-500');
    setTimeout(() => el?.classList.remove('ring-2', 'ring-vital-500'), 1600);
  }

  const reportTitle = useMemo(() => `Dashboard: ${dataset.fileName}`, [dataset.fileName]);

  async function handleExport(format: ExportFormat) {
    if (!dashboardRef.current || !kpi) return;
    setExporting(format);
    try {
      const stamp = new Date().toISOString().slice(0, 10);
      if (format === 'png' || format === 'jpg') {
        await exportElementAsImage(dashboardRef.current, `medinsight-dashboard-${stamp}.${format}`, format, isDark);
      } else if (format === 'pdf') {
        await exportDashboardAsPDF({
          dashboardElement: dashboardRef.current,
          fileName: `medinsight-report-${stamp}.pdf`,
          reportTitle,
          kpi,
          insights: [...insights, ...recommendations],
          isDark,
        });
      } else if (format === 'excel') {
        exportDashboardAsExcel({
          fileName: `medinsight-data-${stamp}.xlsx`,
          rows: filteredRows,
          kpi,
          topItems: charts?.topItems ?? [],
          topVendors: charts?.topVendors ?? [],
          insights: [...insights, ...recommendations],
        });
      } else if (format === 'pptx') {
        const chartElements = (Object.entries(CHART_ID_MAP) as [ChartRef, string][])
          .map(([, id]) => ({ id, title: id.replace('chart-', '').replace('-', ' '), el: document.getElementById(id) }))
          .filter((c): c is { id: string; title: string; el: HTMLElement } => !!c.el);
        await exportDashboardAsPPTX({
          fileName: `medinsight-presentation-${stamp}.pptx`,
          reportTitle,
          kpi,
          insights: [...insights, ...recommendations],
          chartElements,
          isDark,
        });
      }
    } catch (e) {
      console.error('Export failed', e);
    } finally {
      setExporting(null);
    }
  }

  if (!cols || !kpi || !charts) return null;

  return (
    <div className="max-w-[1600px] mx-auto px-4 md:px-6 py-6 grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-5">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={onBack} className="btn-secondary !px-2.5 !py-2.5" aria-label="Kembali">
              <ArrowLeft size={16} />
            </button>
            <div className="min-w-0">
              <p className="font-display font-semibold text-base truncate">{dataset.fileName}</p>
              <p className="text-xs text-clinical-500 dark:text-clinical-400">
                {formatNumber(dataset.cleaning.rowsAfter)} baris bersih · {dataset.cleaning.duplicatesRemoved} duplikat dihapus ·{' '}
                {dataset.cleaning.missingValuesFixed} nilai kosong terdeteksi
              </p>
            </div>
          </div>
          <ExportMenu onExport={handleExport} isExporting={exporting} />
        </div>

        <div className="mb-4">
          <FilterBar filters={filters} onClear={(key) => setChartFilter(key, null)} onClearAll={resetFilters} />
        </div>

        <div ref={dashboardRef} className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
            <StatCard label="Total Transaksi" value={formatNumber(kpi.totalTransactions)} icon={Receipt} accent="vital" />
            <StatCard
              label="Total Biaya"
              value={formatCompactCurrency(kpi.totalCost)}
              icon={Boxes}
              accent="amber"
              delta={kpi.costDeltaVsPrevPeriod}
            />
            <StatCard label="Total Item" value={formatCompactNumber(kpi.totalItems)} icon={Package} accent="vital" />
            <StatCard label="Total Vendor" value={formatNumber(kpi.totalVendors)} icon={Building2} accent="coral" />
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <TopItemsChart data={charts.topItems} activeItem={filters.itemName} onSelect={(name) => setChartFilter('itemName', name)} />
            <TopVendorsChart data={charts.topVendors} activeVendor={filters.vendor} onSelect={(name) => setChartFilter('vendor', name)} />
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <TrendChart data={charts.trend} />
            <CostChart data={charts.trend} />
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <DistributionDonut
              title="Distribusi Kategori"
              data={charts.category}
              exportId="chart-category"
              activeSlice={filters.category}
              onSelect={(name) => setChartFilter('category', name)}
            />
            <DistributionDonut
              title="Distribusi Ruangan"
              data={charts.room}
              exportId="chart-room"
              activeSlice={filters.room}
              onSelect={(name) => setChartFilter('room', name)}
            />
          </div>

          <UsageStatsCard stats={charts.usage} />

          <InsightPanel insights={insights} title="AI Insight" />
          <InsightPanel insights={recommendations} title="AI Recommendation & Forecast" />

          {forecast && (
            <div className="glass-panel rounded-2xl p-4 md:p-5">
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp size={16} className="text-vital-500" />
                <h3 className="font-display font-semibold text-sm">Forecast Bulan Depan</h3>
              </div>
              <p className="text-sm text-clinical-600 dark:text-clinical-300 leading-relaxed mb-3">{forecast.narrative}</p>
              {forecast.itemsLikelyToRunOut.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {forecast.itemsLikelyToRunOut.map((i) => (
                    <span key={i.name} className="text-xs px-2.5 py-1 rounded-full bg-signal-amber/10 text-signal-amber font-medium">
                      {i.name} · ~{i.estDaysLeft} hari lagi
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="xl:sticky xl:top-[5.5rem] h-[600px] xl:h-[calc(100vh-6.5rem)]">
        <CopilotPanel rows={filteredRows} cols={cols} onJumpToChart={scrollToChart} />
      </div>
    </div>
  );
}
