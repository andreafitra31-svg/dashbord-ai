import type { ChatMessage, DatasetRow } from '../types';
import type { ResolvedColumns } from '../utils/statistics';
import { topEntities, trendSeries } from '../utils/statistics';
import { formatCompactCurrency, formatCompactNumber, formatCurrency, formatMonth } from '../utils/formatters';

const MONTHS_ID: Record<string, number> = {
  januari: 0, jan: 0, februari: 1, feb: 1, maret: 2, mar: 2, april: 3, apr: 3,
  mei: 4, juni: 5, jun: 5, juli: 6, jul: 6, agustus: 7, agu: 7, aug: 7,
  september: 8, sep: 8, oktober: 9, okt: 9, oct: 9, november: 10, nov: 10,
  desember: 11, des: 11, dec: 11,
};

function findMonthsMentioned(text: string): number[] {
  const lower = text.toLowerCase();
  const found: number[] = [];
  Object.entries(MONTHS_ID).forEach(([name, idx]) => {
    if (new RegExp(`\\b${name}\\b`, 'i').test(lower) && !found.includes(idx)) found.push(idx);
  });
  return found;
}

function findYearMentioned(text: string): number | null {
  const m = text.match(/\b(20\d{2})\b/);
  return m ? parseInt(m[1], 10) : null;
}

function rowsInMonth(rows: DatasetRow[], cols: ResolvedColumns, monthIdx: number, year: number | null): DatasetRow[] {
  if (!cols.date) return [];
  return rows.filter((r) => {
    const d = r[cols.date!.key] as Date | null;
    if (!d) return false;
    return d.getMonth() === monthIdx && (year === null || d.getFullYear() === year);
  });
}

function mentionsItem(text: string, rows: DatasetRow[], cols: ResolvedColumns): string | null {
  if (!cols.itemName) return null;
  const lower = text.toLowerCase();
  const names = new Set(rows.map((r) => String(r[cols.itemName!.key] ?? '').trim()).filter(Boolean));
  let bestMatch: string | null = null;
  names.forEach((name) => {
    const nl = name.toLowerCase();
    if (nl.length > 2 && lower.includes(nl)) {
      if (!bestMatch || nl.length > bestMatch.length) bestMatch = name;
    }
  });
  return bestMatch;
}

export interface CopilotResponse {
  content: string;
  table?: ChatMessage['table'];
  chart?: ChatMessage['chart'];
}

/**
 * Local rule-based NLU: interprets the question against the currently loaded
 * dataset only, and never fabricates figures that aren't derivable from it.
 */
export function answerQuestion(question: string, rows: DatasetRow[], cols: ResolvedColumns): CopilotResponse {
  const q = question.toLowerCase().trim();
  const months = findMonthsMentioned(q);
  const year = findYearMentioned(q);
  const item = mentionsItem(q, rows, cols);

  // --- Compare two months ---
  if (months.length >= 2 && /(bandingkan|compare|vs\.?|dibanding)/i.test(q)) {
    const [mA, mB] = months;
    const rowsA = rowsInMonth(rows, cols, mA, year);
    const rowsB = rowsInMonth(rows, cols, mB, year);
    const costA = cols.cost ? sumField(rowsA, cols.cost.key) : rowsA.length;
    const costB = cols.cost ? sumField(rowsB, cols.cost.key) : rowsB.length;
    const qtyA = cols.quantity ? sumField(rowsA, cols.quantity.key) : rowsA.length;
    const qtyB = cols.quantity ? sumField(rowsB, cols.quantity.key) : rowsB.length;
    const monthNameA = monthLabel(mA);
    const monthNameB = monthLabel(mB);
    const deltaPct = costA > 0 ? (((costB - costA) / costA) * 100).toFixed(1) : 'N/A';
    return {
      content: `Perbandingan ${monthNameA} vs ${monthNameB}: biaya ${formatCompactCurrency(costA)} → ${formatCompactCurrency(
        costB
      )} (${Number(deltaPct) >= 0 ? '+' : ''}${deltaPct}%), volume ${formatCompactNumber(qtyA)} → ${formatCompactNumber(qtyB)} unit.`,
      table: {
        headers: ['Metrik', monthNameA, monthNameB],
        rows: [
          ['Total Biaya', formatCurrency(costA), formatCurrency(costB)],
          ['Total Volume', formatCompactNumber(qtyA), formatCompactNumber(qtyB)],
          ['Jumlah Transaksi', String(rowsA.length), String(rowsB.length)],
        ],
      },
      chart: { type: 'bar', ref: 'trend', data: [] },
    };
  }

  // --- Total cost in a specific month ---
  if (/(total\s*biaya|berapa\s*biaya|total\s*pengeluaran|berapa\s*pengeluaran)/i.test(q) && months.length >= 1) {
    const rowsM = rowsInMonth(rows, cols, months[0], year);
    const cost = cols.cost ? sumField(rowsM, cols.cost.key) : 0;
    return {
      content: `Total biaya bulan ${monthLabel(months[0])}${year ? ' ' + year : ''} adalah ${formatCurrency(cost)}, dari ${rowsM.length} transaksi.`,
    };
  }

  // --- Total cost overall ---
  if (/(total\s*biaya|total\s*pengeluaran)/i.test(q)) {
    const cost = cols.cost ? sumField(rows, cols.cost.key) : 0;
    return { content: `Total biaya keseluruhan pada data yang sedang dibuka adalah ${formatCurrency(cost)}.` };
  }

  // --- Most used item ---
  if (/(paling\s*(sering|banyak)|most\s*used|barang\s*apa)/i.test(q) && cols.itemName) {
    const top = topEntities(rows, cols.itemName, cols.quantity, 5);
    if (top.length === 0) return { content: 'Data barang tidak ditemukan pada dataset ini.' };
    return {
      content: `Barang yang paling sering digunakan adalah "${top[0].name}" dengan total ${formatCompactNumber(top[0].value)} unit dari ${top[0].secondaryValue} transaksi.`,
      table: { headers: ['Barang', 'Total Unit', 'Transaksi'], rows: top.map((t) => [t.name, formatCompactNumber(t.value), String(t.secondaryValue)]) },
      chart: { type: 'bar', ref: 'topItems', data: top },
    };
  }

  // --- Most expensive / largest vendor ---
  if (/(vendor\s*mana|vendor\s*apa).*(mahal|terbesar|termahal)/i.test(q) && cols.vendor) {
    const top = topEntities(rows, cols.vendor, cols.cost, 5);
    if (top.length === 0) return { content: 'Data vendor tidak ditemukan pada dataset ini.' };
    return {
      content: `Vendor dengan total biaya tertinggi adalah "${top[0].name}" sebesar ${formatCurrency(top[0].value)}.`,
      table: { headers: ['Vendor', 'Total Biaya', 'Transaksi'], rows: top.map((t) => [t.name, formatCurrency(t.value), String(t.secondaryValue)]) },
      chart: { type: 'bar', ref: 'topVendors', data: top },
    };
  }

  // --- Item with rising usage trend ---
  if (/(kenaikan|meningkat|naik).*(penggunaan|pemakaian)/i.test(q) && cols.itemName && cols.date) {
    const rising = findRisingItems(rows, cols);
    if (rising.length === 0) return { content: 'Tidak ditemukan barang dengan kenaikan penggunaan yang signifikan pada periode data ini.' };
    return {
      content: `Barang dengan kenaikan penggunaan tertinggi: ${rising
        .slice(0, 3)
        .map((r) => `"${r.name}" (+${r.changePct.toFixed(0)}%)`)
        .join(', ')}.`,
      table: { headers: ['Barang', 'Bulan Awal', 'Bulan Akhir', 'Perubahan'], rows: rising.slice(0, 5).map((r) => [r.name, formatCompactNumber(r.first), formatCompactNumber(r.last), `+${r.changePct.toFixed(0)}%`]) },
    };
  }

  // --- Which chart shows usage of a specific item ---
  if (/(grafik\s*mana|chart\s*mana)/i.test(q) && item) {
    return {
      content: `Penggunaan "${item}" dapat dilihat pada grafik "Top 10 Barang" dan "Tren Penggunaan". Saya telah menyorotnya untuk Anda di bawah.`,
      chart: { type: 'bar', ref: 'topItems', data: topEntities(applyItemFilter(rows, cols, item), cols.itemName, cols.quantity, 10) },
    };
  }

  // --- Average calculation ---
  if (/(rata-rata|average)/i.test(q) && cols.cost) {
    const avg = rows.length ? sumField(rows, cols.cost.key) / rows.length : 0;
    return { content: `Rata-rata biaya per transaksi pada data ini adalah ${formatCurrency(avg)}.` };
  }

  // --- Percentage of a category/vendor ---
  if (/(persen|persentase|percentage)/i.test(q) && item && cols.itemName) {
    const total = rows.length;
    const itemRows = applyItemFilter(rows, cols, item);
    const pct = total ? (itemRows.length / total) * 100 : 0;
    return { content: `"${item}" mencakup ${pct.toFixed(1)}% dari seluruh transaksi pada dataset ini.` };
  }

  // --- Fallback: general summary ---
  const trend = trendSeries(rows, cols);
  return {
    content:
      `Maaf, saya belum sepenuhnya memahami pertanyaan itu secara spesifik. Berikut ringkasan singkat data yang sedang dibuka: ${rows.length} transaksi` +
      (cols.cost ? `, total biaya ${formatCompactCurrency(sumField(rows, cols.cost.key))}` : '') +
      (trend.length ? `, mencakup periode ${formatMonth(trend[0].date)} sampai ${formatMonth(trend[trend.length - 1].date)}` : '') +
      '. Coba tanyakan hal spesifik seperti "barang apa yang paling sering digunakan?" atau "berapa total biaya bulan Juli?".',
  };
}

function sumField(rows: DatasetRow[], key: string): number {
  return rows.reduce((acc, r) => acc + (Number(r[key]) || 0), 0);
}

function monthLabel(idx: number): string {
  return ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'][idx];
}

function applyItemFilter(rows: DatasetRow[], cols: ResolvedColumns, item: string): DatasetRow[] {
  if (!cols.itemName) return rows;
  return rows.filter((r) => String(r[cols.itemName!.key]) === item);
}

function findRisingItems(rows: DatasetRow[], cols: ResolvedColumns) {
  if (!cols.itemName || !cols.date) return [];
  const itemNames = new Set(rows.map((r) => String(r[cols.itemName!.key] ?? '')).filter(Boolean));
  const results: { name: string; first: number; last: number; changePct: number }[] = [];
  itemNames.forEach((name) => {
    const itemRows = rows.filter((r) => String(r[cols.itemName!.key]) === name);
    const series = trendSeries(itemRows, cols);
    if (series.length >= 2) {
      const first = series[0].value;
      const last = series[series.length - 1].value;
      if (first > 0) {
        const changePct = ((last - first) / first) * 100;
        if (changePct > 10) results.push({ name, first, last, changePct });
      }
    }
  });
  return results.sort((a, b) => b.changePct - a.changePct);
}
