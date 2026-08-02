import type { LucideIcon } from 'lucide-react';
import { Loader2 } from 'lucide-react';

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6">
      <div className="w-14 h-14 rounded-2xl bg-clinical-100 dark:bg-clinical-800 flex items-center justify-center mb-4">
        <Icon size={24} className="text-clinical-400 dark:text-clinical-500" />
      </div>
      <h3 className="font-display font-semibold text-base mb-1">{title}</h3>
      <p className="text-sm text-clinical-500 dark:text-clinical-400 max-w-sm mb-4">{description}</p>
      {action}
    </div>
  );
}

export function LoadingState({ label = 'Memproses data…' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <div className="relative">
        <div className="w-12 h-12 rounded-full border-2 border-vital-500/20" />
        <Loader2 size={48} className="absolute inset-0 animate-spin text-vital-500" strokeWidth={2} />
      </div>
      <p className="text-sm font-mono text-clinical-500 dark:text-clinical-400">{label}</p>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6">
      <div className="w-14 h-14 rounded-2xl bg-signal-coral/10 flex items-center justify-center mb-4">
        <span className="text-2xl">⚠</span>
      </div>
      <h3 className="font-display font-semibold text-base mb-1 text-signal-coral">Terjadi kesalahan</h3>
      <p className="text-sm text-clinical-500 dark:text-clinical-400 max-w-sm mb-4">{message}</p>
      {onRetry && (
        <button className="btn-secondary" onClick={onRetry}>
          Coba lagi
        </button>
      )}
    </div>
  );
}
