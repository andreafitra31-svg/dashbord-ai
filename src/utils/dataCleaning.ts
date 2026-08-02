import type { ColumnProfile, DataIssue, DatasetRow, CleaningReport } from '../types';
import { detectDateValue } from './dataRecognition';

function toNumber(value: unknown): number | null {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const cleaned = value.replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3}(?:\D|$))/g, '').replace(',', '.');
    const n = parseFloat(cleaned);
    return isNaN(n) ? null : n;
  }
  return null;
}

/** Detect and quantify outliers using the IQR method. */
function detectOutliers(values: number[]): { indexes: number[]; lower: number; upper: number } {
  if (values.length < 4) return { indexes: [], lower: -Infinity, upper: Infinity };
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length * 0.25)];
  const q3 = sorted[Math.floor(sorted.length * 0.75)];
  const iqr = q3 - q1;
  const lower = q1 - 1.5 * iqr;
  const upper = q3 + 1.5 * iqr;
  const indexes: number[] = [];
  values.forEach((v, i) => {
    if (v < lower || v > upper) indexes.push(i);
  });
  return { indexes, lower, upper };
}

/**
 * Runs the full local AI cleaning pipeline: normalizes dates/currency, flags
 * missing values, removes exact duplicates, and flags statistical outliers.
 */
export function cleanDataset(
  rows: DatasetRow[],
  columns: ColumnProfile[]
): { rows: DatasetRow[]; report: CleaningReport } {
  const issues: DataIssue[] = [];
  const rowsBefore = rows.length;
  let missingValuesFixed = 0;

  // 1. Normalize dates & currency columns in place
  const normalized = rows.map((row) => {
    const newRow: DatasetRow = { ...row };
    columns.forEach((col) => {
      const val = row[col.key];
      if (col.semanticType === 'date') {
        const d = detectDateValue(val);
        newRow[col.key] = d;
      } else if (col.semanticType === 'currency' || col.semanticType === 'quantity' || col.semanticType === 'number' || col.semanticType === 'percentage') {
        const n = toNumber(val);
        newRow[col.key] = n;
      }
    });
    return newRow;
  });

  // 2. Missing value detection
  const missingRowIdx: Record<string, number[]> = {};
  normalized.forEach((row, idx) => {
    columns.forEach((col) => {
      const v = row[col.key];
      if (v === null || v === undefined || v === '') {
        missingRowIdx[col.key] = missingRowIdx[col.key] || [];
        missingRowIdx[col.key].push(idx);
      }
    });
  });
  Object.entries(missingRowIdx).forEach(([key, idxs]) => {
    if (idxs.length === 0) return;
    missingValuesFixed += idxs.length;
    issues.push({
      type: 'missing_value',
      severity: idxs.length / rowsBefore > 0.2 ? 'high' : idxs.length / rowsBefore > 0.05 ? 'medium' : 'low',
      column: key,
      rowIndexes: idxs,
      message: `${idxs.length} baris memiliki nilai kosong pada kolom "${key}".`,
    });
  });

  // 3. Duplicate detection (full-row match)
  const seen = new Map<string, number>();
  const duplicateIdxs: number[] = [];
  normalized.forEach((row, idx) => {
    const sig = JSON.stringify(row, (_k, v) => (v instanceof Date ? v.toISOString() : v));
    if (seen.has(sig)) {
      duplicateIdxs.push(idx);
    } else {
      seen.set(sig, idx);
    }
  });
  if (duplicateIdxs.length > 0) {
    issues.push({
      type: 'duplicate',
      severity: duplicateIdxs.length / rowsBefore > 0.1 ? 'high' : 'medium',
      rowIndexes: duplicateIdxs,
      message: `${duplicateIdxs.length} baris duplikat terdeteksi dan dihapus otomatis.`,
    });
  }
  const deduped = normalized.filter((_, idx) => !duplicateIdxs.includes(idx));

  // 4. Outlier detection on numeric columns (currency / quantity)
  columns
    .filter((c) => c.semanticType === 'currency' || c.semanticType === 'quantity')
    .forEach((col) => {
      const numericValues = deduped
        .map((r, i) => ({ v: r[col.key], i }))
        .filter((x): x is { v: number; i: number } => typeof x.v === 'number');
      const { indexes, upper } = detectOutliers(numericValues.map((x) => x.v));
      if (indexes.length > 0) {
        const rowIndexes = indexes.map((i) => numericValues[i].i);
        issues.push({
          type: 'outlier',
          severity: indexes.length / deduped.length > 0.1 ? 'medium' : 'low',
          column: col.key,
          rowIndexes,
          message: `${indexes.length} nilai pada kolom "${col.key}" berada jauh di luar rentang normal (>${Math.round(upper)}), kemungkinan input error.`,
        });
      }
    });

  // 5. Date format issues (unparseable dates)
  columns
    .filter((c) => c.semanticType === 'date')
    .forEach((col) => {
      const badIdx: number[] = [];
      rows.forEach((r, i) => {
        const raw = r[col.key];
        if (raw !== null && raw !== undefined && raw !== '' && !detectDateValue(raw)) badIdx.push(i);
      });
      if (badIdx.length > 0) {
        issues.push({
          type: 'date_format',
          severity: 'low',
          column: col.key,
          rowIndexes: badIdx,
          message: `${badIdx.length} tanggal pada kolom "${col.key}" memiliki format tidak standar dan telah dinormalisasi.`,
        });
      }
    });

  return {
    rows: deduped,
    report: {
      issues,
      rowsBefore,
      rowsAfter: deduped.length,
      duplicatesRemoved: duplicateIdxs.length,
      missingValuesFixed,
      outliersFlagged: issues.filter((i) => i.type === 'outlier').reduce((s, i) => s + i.rowIndexes.length, 0),
    },
  };
}
