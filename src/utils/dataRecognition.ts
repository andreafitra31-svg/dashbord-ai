import type { ColumnProfile, FieldSemanticType, DatasetRow } from '../types';

// Keyword dictionaries (Indonesian + English) used to score header names.
const HEADER_HINTS: Record<FieldSemanticType, RegExp> = {
  date: /(tanggal|tgl|date|periode|waktu|bulan|tahun)/i,
  currency: /(harga|biaya|cost|price|total\s*rp|nilai|amount|nominal|rupiah|rp\b)/i,
  percentage: /(persen|percentage|%|rate|persentase)/i,
  quantity: /(jumlah|qty|quantity|jml|banyak|stok|stock|unit)/i,
  vendor: /(vendor|supplier|pemasok|distributor|rekanan)/i,
  item_name: /(barang|item|produk|product|nama\s*obat|alat|material|stent|part)/i,
  category: /(kategori|category|jenis|tipe|type|kelas|klasifikasi)/i,
  location: /(lokasi|location|cabang|branch|gudang|site|kota)/i,
  operator: /(operator|petugas|user|staff|pegawai|dokter|perawat|nama\s*staf)/i,
  room: /(ruangan|ruang|room|departemen|department|poli|unit\s*kerja|ward)/i,
  number: /(no\b|nomor|number|id\b|kode|code)/i,
  text: /.*/,
  unknown: /.*/,
};

const CURRENCY_SYMBOL = /rp\s?\d|idr|[$€]/i;
const PERCENT_SYMBOL = /%$/;
const DATE_LIKE = /^\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}$/;

function scoreByHeader(header: string): { type: FieldSemanticType; score: number }[] {
  const scores: { type: FieldSemanticType; score: number }[] = [];
  (Object.keys(HEADER_HINTS) as FieldSemanticType[]).forEach((type) => {
    if (type === 'text' || type === 'unknown') return;
    if (HEADER_HINTS[type].test(header)) {
      scores.push({ type, score: 0.55 });
    }
  });
  return scores;
}

function parseExcelDate(value: unknown): Date | null {
  if (value instanceof Date && !isNaN(value.getTime())) return value;
  if (typeof value === 'number' && value > 20000 && value < 60000) {
    // Excel serial date
    const utcDays = value - 25569;
    const utcMs = utcDays * 86400 * 1000;
    return new Date(utcMs);
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (DATE_LIKE.test(trimmed)) {
      const parts = trimmed.split(/[-/.]/).map((p) => parseInt(p, 10));
      // Try DD-MM-YYYY and YYYY-MM-DD
      if (parts[0] > 31) {
        const d = new Date(parts[0], parts[1] - 1, parts[2]);
        if (!isNaN(d.getTime())) return d;
      } else {
        const d = new Date(parts[2] < 100 ? 2000 + parts[2] : parts[2], parts[1] - 1, parts[0]);
        if (!isNaN(d.getTime())) return d;
      }
    }
    const generic = new Date(trimmed);
    if (!isNaN(generic.getTime()) && trimmed.length >= 6) return generic;
  }
  return null;
}

export function detectDateValue(v: unknown): Date | null {
  return parseExcelDate(v);
}

function analyzeSampleValues(values: unknown[]): { type: FieldSemanticType; score: number }[] {
  const nonNull = values.filter((v) => v !== null && v !== undefined && v !== '');
  if (nonNull.length === 0) return [];

  let dateHits = 0;
  let currencyHits = 0;
  let percentHits = 0;
  let numberHits = 0;
  let textHits = 0;

  for (const v of nonNull) {
    if (parseExcelDate(v)) dateHits++;
    else if (typeof v === 'string' && CURRENCY_SYMBOL.test(v)) currencyHits++;
    else if (typeof v === 'string' && PERCENT_SYMBOL.test(v.trim())) percentHits++;
    else if (typeof v === 'number') numberHits++;
    else if (typeof v === 'string' && !isNaN(Number(v.replace(/[.,]/g, '')))) numberHits++;
    else textHits++;
  }

  const n = nonNull.length;
  const scores: { type: FieldSemanticType; score: number }[] = [];
  if (dateHits / n > 0.6) scores.push({ type: 'date', score: 0.6 * (dateHits / n) });
  if (currencyHits / n > 0.3) scores.push({ type: 'currency', score: 0.5 * (currencyHits / n) });
  if (percentHits / n > 0.3) scores.push({ type: 'percentage', score: 0.5 * (percentHits / n) });
  if (numberHits / n > 0.6) scores.push({ type: 'number', score: 0.35 * (numberHits / n) });
  if (textHits / n > 0.6) {
    const uniqueRatio = new Set(nonNull.map(String)).size / n;
    // Low cardinality text -> category-ish; high cardinality -> name/text
    if (uniqueRatio < 0.35) scores.push({ type: 'category', score: 0.3 });
    else scores.push({ type: 'text', score: 0.2 });
  }
  return scores;
}

/**
 * Auto-recognize the semantic type of every column using header keywords + value
 * shape analysis. No fixed template required — works on arbitrary spreadsheets.
 */
export function recognizeColumns(headers: string[], rows: DatasetRow[]): ColumnProfile[] {
  return headers.map((header) => {
    const key = header;
    const values = rows.map((r) => r[key]);
    const nonNull = values.filter((v) => v !== null && v !== undefined && v !== '');
    const headerScores = scoreByHeader(header);
    const valueScores = analyzeSampleValues(values);

    const combined = new Map<FieldSemanticType, number>();
    headerScores.forEach(({ type, score }) => combined.set(type, (combined.get(type) ?? 0) + score));
    valueScores.forEach(({ type, score }) => combined.set(type, (combined.get(type) ?? 0) + score));

    let bestType: FieldSemanticType = 'text';
    let bestScore = 0;
    combined.forEach((score, type) => {
      if (score > bestScore) {
        bestScore = score;
        bestType = type;
      }
    });

    if (combined.size === 0) bestType = 'unknown';

    return {
      key,
      originalHeader: header,
      semanticType: bestType,
      confidence: Math.min(1, bestScore || 0.2),
      sampleValues: nonNull.slice(0, 5),
      nullCount: values.length - nonNull.length,
      uniqueCount: new Set(nonNull.map(String)).size,
    };
  });
}

export function findColumnByType(columns: ColumnProfile[], type: FieldSemanticType): ColumnProfile | undefined {
  return columns
    .filter((c) => c.semanticType === type)
    .sort((a, b) => b.confidence - a.confidence)[0];
}
