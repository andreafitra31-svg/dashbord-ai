import * as XLSX from 'xlsx';
import type { AIInsight, DatasetRow, KpiSummary, TopEntity } from '../types';
import { formatDate } from '../utils/formatters';

export function exportDashboardAsExcel(opts: {
  fileName: string;
  rows: DatasetRow[];
  kpi: KpiSummary;
  topItems: TopEntity[];
  topVendors: TopEntity[];
  insights: AIInsight[];
}) {
  const { fileName, rows, kpi, topItems, topVendors, insights } = opts;
  const wb = XLSX.utils.book_new();

  // Sheet 1: Summary
  const summaryData = [
    ['MedInsight AI — Ringkasan Dashboard'],
    [`Dibuat pada ${formatDate(new Date())}`],
    [],
    ['Metrik', 'Nilai'],
    ['Total Transaksi', kpi.totalTransactions],
    ['Total Biaya', kpi.totalCost],
    ['Total Item', kpi.totalItems],
    ['Total Vendor', kpi.totalVendors],
  ];
  const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
  summarySheet['!cols'] = [{ wch: 28 }, { wch: 20 }];
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Ringkasan');

  // Sheet 2: Top Items
  const topItemsSheet = XLSX.utils.aoa_to_sheet([
    ['Barang', 'Total Unit', 'Jumlah Transaksi'],
    ...topItems.map((t) => [t.name, t.value, t.secondaryValue ?? '']),
  ]);
  XLSX.utils.book_append_sheet(wb, topItemsSheet, 'Top Barang');

  // Sheet 3: Top Vendors
  const topVendorsSheet = XLSX.utils.aoa_to_sheet([
    ['Vendor', 'Total Biaya', 'Jumlah Transaksi'],
    ...topVendors.map((t) => [t.name, t.value, t.secondaryValue ?? '']),
  ]);
  XLSX.utils.book_append_sheet(wb, topVendorsSheet, 'Top Vendor');

  // Sheet 4: AI Insights
  const insightsSheet = XLSX.utils.aoa_to_sheet([
    ['Kategori', 'Judul', 'Detail'],
    ...insights.map((i) => [i.category, i.title, i.detail]),
  ]);
  insightsSheet['!cols'] = [{ wch: 14 }, { wch: 30 }, { wch: 80 }];
  XLSX.utils.book_append_sheet(wb, insightsSheet, 'AI Insight');

  // Sheet 5: Cleaned raw data
  const dataForExport = rows.map((r) => {
    const out: Record<string, unknown> = {};
    Object.entries(r).forEach(([k, v]) => {
      out[k] = v instanceof Date ? formatDate(v) : v;
    });
    return out;
  });
  const dataSheet = XLSX.utils.json_to_sheet(dataForExport);
  XLSX.utils.book_append_sheet(wb, dataSheet, 'Data Bersih');

  XLSX.writeFile(wb, fileName);
}
