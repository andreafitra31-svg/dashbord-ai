import { useMemo, useState, useCallback } from 'react';
import type { DashboardFilters, ParsedDataset } from '../types';
import { resolveColumns, applyFilters, computeKpi, topEntities, trendSeries, distribution, usageStatistics } from '../utils/statistics';
import { generateInsights } from '../ai/insightEngine';
import { generateRecommendations } from '../ai/recommendationEngine';
import { runForecast } from '../utils/forecasting';

const emptyFilters: DashboardFilters = {
  dateRange: [null, null],
  category: null,
  vendor: null,
  room: null,
  itemName: null,
};

export function useDashboardData(dataset: ParsedDataset | null) {
  const [filters, setFilters] = useState<DashboardFilters>(emptyFilters);

  const cols = useMemo(() => (dataset ? resolveColumns(dataset.columns) : null), [dataset]);

  const filteredRows = useMemo(() => {
    if (!dataset || !cols) return [];
    return applyFilters(dataset.rows, cols, filters);
  }, [dataset, cols, filters]);

  const kpi = useMemo(() => {
    if (!dataset || !cols) return null;
    return computeKpi(filteredRows, cols, dataset.rows);
  }, [dataset, cols, filteredRows]);

  const charts = useMemo(() => {
    if (!dataset || !cols) return null;
    return {
      topItems: topEntities(filteredRows, cols.itemName, cols.quantity, 10),
      topVendors: topEntities(filteredRows, cols.vendor, cols.cost, 10),
      trend: trendSeries(filteredRows, cols),
      category: distribution(filteredRows, cols.category),
      room: distribution(filteredRows, cols.room),
      usage: usageStatistics(filteredRows, cols),
    };
  }, [dataset, cols, filteredRows]);

  const insights = useMemo(() => {
    if (!dataset || !cols || !kpi) return [];
    return generateInsights(filteredRows, cols, kpi);
  }, [dataset, cols, filteredRows, kpi]);

  const recommendations = useMemo(() => {
    if (!dataset || !cols) return [];
    return generateRecommendations(filteredRows, cols);
  }, [dataset, cols, filteredRows]);

  const forecast = useMemo(() => {
    if (!dataset || !cols) return null;
    return runForecast(filteredRows, cols);
  }, [dataset, cols, filteredRows]);

  const setChartFilter = useCallback((key: keyof DashboardFilters, value: string | null) => {
    setFilters((prev) => ({ ...prev, [key]: prev[key] === value ? null : value }));
  }, []);

  const resetFilters = useCallback(() => setFilters(emptyFilters), []);

  return { cols, filteredRows, filters, setFilters, setChartFilter, resetFilters, kpi, charts, insights, recommendations, forecast };
}
