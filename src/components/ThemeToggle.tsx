import { Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '../types';

export function ThemeToggle({ theme, onToggle }: { theme: ThemeMode; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      aria-label="Ganti tema"
      className="relative w-16 h-8 rounded-full bg-clinical-200/60 dark:bg-clinical-800 border border-black/5 dark:border-white/10 flex items-center px-1 transition-colors"
    >
      <span
        className={`absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white dark:bg-vital-500 shadow-md flex items-center justify-center transition-transform duration-300 ${
          theme === 'dark' ? 'translate-x-8' : 'translate-x-0'
        }`}
      >
        {theme === 'dark' ? <Moon size={13} className="text-clinical-950" /> : <Sun size={13} className="text-signal-amber" />}
      </span>
    </button>
  );
}
