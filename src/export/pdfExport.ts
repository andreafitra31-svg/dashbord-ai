import jsPDF from 'jspdf';
import { captureElementCanvas } from './imageExport';
import type { AIInsight, KpiSummary } from '../types';
import { formatCurrency, formatDate, formatNumber } from '../utils/formatters';

export async function exportDashboardAsPDF(opts: {
  dashboardElement: HTMLElement;
  fileName: string;
  reportTitle: string;
  kpi: KpiSummary;
  insights: AIInsight[];
  isDark: boolean;
}) {
  const { dashboardElement, fileName, reportTitle, kpi, insights, isDark } = opts;
  const pdf = new jsPDF({ orientation: 'p', unit: 'pt', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 40;

  // --- Cover / header ---
  pdf.setFillColor(12, 29, 38);
  pdf.rect(0, 0, pageWidth, 110, 'F');
  pdf.setTextColor(43, 217, 185);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(20);
  pdf.text('MedInsight AI', margin, 45);
  pdf.setTextColor(247, 249, 249);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(11);
  pdf.text(reportTitle, margin, 65);
  pdf.setFontSize(9);
  pdf.setTextColor(150, 200, 195);
  pdf.text(`Dibuat pada ${formatDate(new Date())}`, margin, 82);

  let y = 135;
  pdf.setTextColor(20, 20, 20);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(13);
  pdf.text('Ringkasan Utama', margin, y);
  y += 20;

  const kpiRows: [string, string][] = [
    ['Total Transaksi', formatNumber(kpi.totalTransactions)],
    ['Total Biaya', formatCurrency(kpi.totalCost)],
    ['Total Item', formatNumber(kpi.totalItems)],
    ['Total Vendor', formatNumber(kpi.totalVendors)],
  ];
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10);
  kpiRows.forEach(([label, value], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = margin + col * 260;
    const yy = y + row * 22;
    pdf.setTextColor(100, 100, 100);
    pdf.text(label, x, yy);
    pdf.setTextColor(20, 20, 20);
    pdf.setFont('helvetica', 'bold');
    pdf.text(value, x, yy + 14);
    pdf.setFont('helvetica', 'normal');
  });
  y += 70;

  // --- Captured dashboard charts ---
  const canvas = await captureElementCanvas(dashboardElement, isDark ? '#0C1D26' : '#F7F9F9');
  const imgData = canvas.toDataURL('image/png');
  const imgWidth = pageWidth - margin * 2;
  const imgHeight = (canvas.height * imgWidth) / canvas.width;

  if (y + 20 > pageHeight - margin) {
    pdf.addPage();
    y = margin;
  }
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(13);
  pdf.setTextColor(20, 20, 20);
  pdf.text('Dashboard', margin, y);
  y += 15;

  let remainingHeight = imgHeight;
  let sourceY = 0;
  const pageContentHeight = pageHeight - margin - y;

  if (imgHeight <= pageContentHeight) {
    pdf.addImage(imgData, 'PNG', margin, y, imgWidth, imgHeight);
  } else {
    // Paginate tall dashboard image across multiple pages
    const scale = canvas.width / imgWidth;
    let firstPage = true;
    while (remainingHeight > 0) {
      const sliceHeightPdf = firstPage ? pageContentHeight : pageHeight - margin * 2;
      const sliceHeightPx = sliceHeightPdf * scale;
      const tmpCanvas = document.createElement('canvas');
      tmpCanvas.width = canvas.width;
      tmpCanvas.height = Math.min(sliceHeightPx, canvas.height - sourceY);
      const ctx = tmpCanvas.getContext('2d')!;
      ctx.drawImage(canvas, 0, sourceY, canvas.width, tmpCanvas.height, 0, 0, canvas.width, tmpCanvas.height);
      const sliceData = tmpCanvas.toDataURL('image/png');
      const sliceHeightPdfActual = (tmpCanvas.height * imgWidth) / canvas.width;
      if (!firstPage) {
        pdf.addPage();
        y = margin;
      }
      pdf.addImage(sliceData, 'PNG', margin, y, imgWidth, sliceHeightPdfActual);
      sourceY += tmpCanvas.height;
      remainingHeight -= sliceHeightPdfActual;
      firstPage = false;
    }
  }

  // --- AI Insights page ---
  pdf.addPage();
  y = margin;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(13);
  pdf.setTextColor(20, 20, 20);
  pdf.text('AI Insight', margin, y);
  y += 22;

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10);
  insights.forEach((insight) => {
    if (y > pageHeight - margin - 40) {
      pdf.addPage();
      y = margin;
    }
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(20, 20, 20);
    pdf.text(`• ${insight.title}`, margin, y);
    y += 14;
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(90, 90, 90);
    const lines = pdf.splitTextToSize(insight.detail, pageWidth - margin * 2 - 10);
    pdf.text(lines, margin + 10, y);
    y += lines.length * 13 + 10;
  });

  pdf.save(fileName);
}
