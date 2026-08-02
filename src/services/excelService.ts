import * as XLSX from 'xlsx';
import type { DatasetRow, ParsedDataset } from '../types';
import { recognizeColumns } from '../utils/dataRecognition';
import { cleanDataset } from '../utils/dataCleaning';

export interface RawSheetPreview {
  sheetName: string;
  headers: string[];
  previewRows: DatasetRow[];
}

/** Reads the workbook and returns a lightweight preview (first sheet, first 8 rows) for the upload screen. */
export async function previewExcelFile(file: File): Promise<RawSheetPreview> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: null });
  const headers = json.length > 0 ? Object.keys(json[0]) : (XLSX.utils.sheet_to_json(sheet, { header: 1 })[0] as string[] || []);
  const previewRows = json.slice(0, 8) as DatasetRow[];
  return { sheetName, headers, previewRows };
}

/** Full parse: reads workbook, recognizes column semantics, and runs the AI cleaning pipeline. */
export async function parseExcelFile(file: File): Promise<ParsedDataset> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: null, raw: true });

  if (json.length === 0) {
    throw new Error('File Excel tidak memiliki data pada baris manapun.');
  }

  const headers = Object.keys(json[0]);
  const rawRows = json as DatasetRow[];

  const columns = recognizeColumns(headers, rawRows);
  const { rows, report } = cleanDataset(rawRows, columns);

  return {
    fileName: file.name,
    sheetName,
    uploadedAt: new Date(),
    columns,
    rows,
    rawRowCount: rawRows.length,
    cleaning: report,
  };
}
