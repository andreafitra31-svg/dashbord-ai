import { useCallback, useState } from 'react';
import { Navbar } from './components/Navbar';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { LoadingState } from './components/EmptyState';
import { useTheme } from './hooks/useTheme';
import { parseExcelFile } from './services/excelService';
import { computeKpi, resolveColumns } from './utils/statistics';
import type { DashboardSnapshot, ParsedDataset } from './types';

let snapshotId = 0;

function App() {
  const { theme, toggleTheme } = useTheme();
  const [dataset, setDataset] = useState<ParsedDataset | null>(null);
  const [history, setHistory] = useState<{ id: string; snapshot: DashboardSnapshot; dataset: ParsedDataset }[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = useCallback(async (file: File) => {
    setIsLoading(true);
    setError(null);
    try {
      const parsed = await parseExcelFile(file);
      const cols = resolveColumns(parsed.columns);
      const kpi = computeKpi(parsed.rows, cols, parsed.rows);
      snapshotId += 1;
      const id = `snap-${snapshotId}`;
      const snapshot: DashboardSnapshot = { id, fileName: parsed.fileName, createdAt: new Date(), kpi };
      setHistory((prev) => [{ id, snapshot, dataset: parsed }, ...prev].slice(0, 6));
      setDataset(parsed);
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : 'Gagal memproses file.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleLoadHistory = useCallback(
    (id: string) => {
      const found = history.find((h) => h.id === id);
      if (found) setDataset(found.dataset);
    },
    [history]
  );

  return (
    <div className="min-h-screen">
      <Navbar theme={theme} onToggleTheme={toggleTheme} />
      {isLoading ? (
        <LoadingState label="AI sedang mengenali kolom & membersihkan data…" />
      ) : dataset ? (
        <DashboardPage dataset={dataset} onBack={() => setDataset(null)} isDark={theme === 'dark'} />
      ) : (
        <LandingPage
          onConfirm={handleConfirm}
          history={history.map((h) => h.snapshot)}
          onLoadHistory={handleLoadHistory}
        />
      )}
      {error && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-signal-coral text-white text-sm px-4 py-2.5 rounded-xl shadow-lg z-50">
          {error}
        </div>
      )}
    </div>
  );
}

export default App;
