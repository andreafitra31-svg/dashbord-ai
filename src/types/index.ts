// ============================================================
// MedInsight AI — Core Types
// ============================================================

export type FieldSemanticType =
  | 'date'
  | 'currency'
  | 'percentage'
  | 'number'
  | 'category'
  | 'vendor'
  | 'item_name'
  | 'quantity'
  | 'location'
  | 'operator'
  | 'room'
  | 'text'
  | 'unknown';

export interface ColumnProfile {
  key: string;
  originalHeader: string;
  semanticType: FieldSemanticType;
  confidence: number; // 0-1
  sampleValues: unknown[];
  nullCount: number;
  uniqueCount: number;
}

export interface DataIssue {
  type: 'missing_value' | 'duplicate' | 'outlier' | 'date_format' | 'currency_format' | 'error';
  severity: 'low' | 'medium' | 'high';
  column?: string;
  rowIndexes: number[];
  message: string;
}

export interface CleaningReport {
  issues: DataIssue[];
  rowsBefore: number;
  rowsAfter: number;
  duplicatesRemoved: number;
  missingValuesFixed: number;
  outliersFlagged: number;
}

export interface DatasetRow {
  [key: string]: string | number | Date | null;
}

export interface ParsedDataset {
  fileName: string;
  sheetName: string;
  uploadedAt: Date;
  columns: ColumnProfile[];
  rows: DatasetRow[];
  rawRowCount: number;
  cleaning: CleaningReport;
}

export interface KpiSummary {
  totalTransactions: number;
  totalCost: number;
  totalItems: number;
  totalVendors: number;
  periodStart: Date | null;
  periodEnd: Date | null;
  costDeltaVsPrevPeriod: number | null; // percentage
}

export interface TopEntity {
  name: string;
  value: number;
  secondaryValue?: number;
}

export interface TrendPoint {
  label: string; // e.g. month
  date: Date;
  value: number;
  cost: number;
}

export interface DistributionSlice {
  name: string;
  value: number;
  percentage: number;
}

export interface AIInsight {
  id: string;
  category: 'summary' | 'trend' | 'anomaly' | 'recommendation' | 'forecast';
  title: string;
  detail: string;
  severity: 'info' | 'positive' | 'warning' | 'critical';
  relatedChart?: ChartRef;
}

export type ChartRef =
  | 'topItems'
  | 'topVendors'
  | 'trend'
  | 'cost'
  | 'category'
  | 'room'
  | 'usageStats';

export interface ForecastPoint {
  label: string;
  actual?: number;
  forecast?: number;
}

export interface ForecastResult {
  usageForecast: ForecastPoint[];
  costForecast: ForecastPoint[];
  itemsLikelyToRunOut: { name: string; estDaysLeft: number }[];
  narrative: string;
}

export interface DashboardFilters {
  dateRange: [Date | null, Date | null];
  category: string | null;
  vendor: string | null;
  room: string | null;
  itemName: string | null;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  table?: { headers: string[]; rows: (string | number)[][] };
  chart?: { type: 'bar' | 'line' | 'pie'; ref: ChartRef | 'custom'; data: unknown[] };
}

export interface DashboardSnapshot {
  id: string;
  fileName: string;
  createdAt: Date;
  kpi: KpiSummary;
}

export type ThemeMode = 'light' | 'dark';
