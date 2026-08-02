import PptxGenJS from 'pptxgenjs';
import { captureElementCanvas } from './imageExport';
import type { AIInsight, KpiSummary } from '../types';
import { formatCurrency, formatDate, formatNumber } from '../utils/formatters';

const BRAND_DARK = '0C1D26';
const BRAND_ACCENT = '2BD9B9';

export async function exportDashboardAsPPTX(opts: {
  fileName: string;
  reportTitle: string;
  kpi: KpiSummary;
  insights: AIInsight[];
  chartElements: { id: string; title: string; el: HTMLElement }[];
  isDark: boolean;
}) {
  const { fileName, reportTitle, kpi, insights, chartElements, isDark } = opts;
  const pptx = new PptxGenJS();
  pptx.defineLayout({ name: 'MEDINSIGHT', width: 10, height: 5.63 });
  pptx.layout = 'MEDINSIGHT';

  // --- Title slide ---
  const title = pptx.addSlide();
  title.background = { color: BRAND_DARK };
  title.addShape('roundRect', { x: 0.5, y: 0.5, w: 0.5, h: 0.5, fill: { color: BRAND_ACCENT }, rectRadius: 0.1, line: { color: BRAND_ACCENT } });
  title.addText('MedInsight AI', { x: 1.2, y: 0.45, fontSize: 22, bold: true, color: BRAND_ACCENT, fontFace: 'Arial' });
  title.addText(reportTitle, { x: 0.6, y: 2.2, w: 8.8, fontSize: 30, bold: true, color: 'FFFFFF', fontFace: 'Arial' });
  title.addText(`Dibuat otomatis pada ${formatDate(new Date())}`, { x: 0.6, y: 2.95, fontSize: 13, color: 'A9C9C4' });

  // --- KPI slide ---
  const kpiSlide = pptx.addSlide();
  kpiSlide.background = { color: 'F7F9F9' };
  kpiSlide.addText('Ringkasan Utama', { x: 0.5, y: 0.35, fontSize: 20, bold: true, color: BRAND_DARK });
  const kpiItems: [string, string][] = [
    ['Total Transaksi', formatNumber(kpi.totalTransactions)],
    ['Total Biaya', formatCurrency(kpi.totalCost)],
    ['Total Item', formatNumber(kpi.totalItems)],
    ['Total Vendor', formatNumber(kpi.totalVendors)],
  ];
  kpiItems.forEach(([label, value], i) => {
    const x = 0.5 + (i % 2) * 4.6;
    const y = 1.1 + Math.floor(i / 2) * 1.5;
    kpiSlide.addShape('roundRect', { x, y, w: 4.2, h: 1.2, fill: { color: 'FFFFFF' }, line: { color: 'E2E8E9' }, rectRadius: 0.08 });
    kpiSlide.addText(label, { x: x + 0.25, y: y + 0.12, fontSize: 11, color: '5A6B72' });
    kpiSlide.addText(value, { x: x + 0.25, y: y + 0.45, fontSize: 22, bold: true, color: BRAND_DARK });
  });

  // --- Chart slides (captured as images) ---
  for (const chart of chartElements) {
    try {
      const canvas = await captureElementCanvas(chart.el, isDark ? '#0C1D26' : '#FFFFFF');
      const imgData = canvas.toDataURL('image/png');
      const slide = pptx.addSlide();
      slide.background = { color: 'F7F9F9' };
      slide.addText(chart.title, { x: 0.5, y: 0.3, fontSize: 18, bold: true, color: BRAND_DARK });
      const ratio = canvas.height / canvas.width;
      const w = 9;
      const h = Math.min(4.6, w * ratio);
      slide.addImage({ data: imgData, x: 0.5, y: 0.9, w, h });
    } catch {
      // Skip chart if capture fails; continue building the rest of the deck.
    }
  }

  // --- Insight slide(s) ---
  const chunks: AIInsight[][] = [];
  for (let i = 0; i < insights.length; i += 4) chunks.push(insights.slice(i, i + 4));
  chunks.forEach((chunk) => {
    const slide = pptx.addSlide();
    slide.background = { color: BRAND_DARK };
    slide.addText('AI Insight', { x: 0.5, y: 0.35, fontSize: 20, bold: true, color: BRAND_ACCENT });
    chunk.forEach((insight, i) => {
      const y = 1.15 + i * 1.05;
      slide.addText(insight.title, { x: 0.5, y, fontSize: 14, bold: true, color: 'FFFFFF' });
      slide.addText(insight.detail, { x: 0.5, y: y + 0.32, w: 9, fontSize: 11, color: 'C9DAD6' });
    });
  });

  await pptx.writeFile({ fileName });
}
