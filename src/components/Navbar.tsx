import { Activity } from 'lucide-react';
import type { ThemeMode } from '../types';
import { ThemeToggle } from './ThemeToggle';

export function Navbar({
  theme,
  onToggleTheme,
  right,
}: {
  theme: ThemeMode;
  onToggleTheme: () => void;
  right?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-40 glass-panel border-x-0 border-t-0">
      <div className="max-w-[1400px] mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-clinical-950 dark:bg-vital-500 flex items-center justify-center">
            <Activity size={18} className="text-vital-400 dark:text-clinical-950" strokeWidth={2.5} />
          </div>
          <div className="leading-tight">
            <p className="font-display font-semibold text-[15px]">MedInsight AI</p>
            <p className="text-[10px] font-mono uppercase tracking-wider text-clinical-500 dark:text-clinical-400 -mt-0.5">
              Dashboard Analitik Otomatis
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {right}
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </div>
    </header>
  );
}
